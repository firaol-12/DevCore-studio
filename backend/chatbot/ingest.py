"""Turn website content and admin PDFs into embedded chunks (LangChain splitter + pgvector)."""
import hashlib
import io
import logging
from dataclasses import dataclass

from django.conf import settings
from django.db import connection, transaction

from content.selectors import published_sections
from profiles.models import MemberProfile
from profiles.views.public import public_team_profiles
from projects.views.public import public_projects

from . import embeddings
from .models import KnowledgeChunk, KnowledgeDocument

logger = logging.getLogger(__name__)

# Arbitrary constant that identifies the site-sync advisory lock in PostgreSQL.
_SYNC_LOCK_ID = 7_340_211


class IngestError(Exception):
    """A PDF that cannot be indexed; the message is safe to show to the admin."""


@dataclass
class SiteDoc:
    key: str
    title: str
    url: str
    text: str


def _splitter():
    # Imported lazily: LangChain is heavy and only needed when indexing.
    from langchain_text_splitters import RecursiveCharacterTextSplitter

    return RecursiveCharacterTextSplitter(
        chunk_size=settings.RAG_CHUNK_SIZE,
        chunk_overlap=settings.RAG_CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
    )


def _sha256(data: bytes | str) -> str:
    if isinstance(data, str):
        data = data.encode("utf-8")
    return hashlib.sha256(data).hexdigest()


def _write_chunks(document: KnowledgeDocument, pages: list[tuple[int | None, str]]) -> int:
    """Split, embed and store the text of ``document``; replaces its old chunks."""
    splitter = _splitter()
    pieces: list[tuple[int | None, str]] = []
    for page, text in pages:
        for chunk in splitter.split_text(text):
            chunk = chunk.strip()
            if chunk:
                pieces.append((page, chunk))
    # The title is embedded with every chunk so short chunks keep their topic.
    vectors = embeddings.embed_documents([f"{document.title}\n{text}" for _, text in pieces])
    document.chunks.all().delete()
    KnowledgeChunk.objects.bulk_create(
        KnowledgeChunk(document=document, index=i, page=page, content=text, embedding=vector)
        for i, ((page, text), vector) in enumerate(zip(pieces, vectors))
    )
    return len(pieces)


# ---------------------------------------------------------------------------
# Website content (published data only)
# ---------------------------------------------------------------------------


def _lines(*pairs) -> str:
    return "\n".join(f"{label}: {value}" for label, value in pairs if value)


def build_site_documents() -> list[SiteDoc]:
    """Public website content as plain-text documents. Never reads drafts or private rows."""
    docs: list[SiteDoc] = []
    sections = published_sections()

    site = sections.get("site_settings") or {}
    company = site.get("team_name") or "the company"
    if site:
        socials = ", ".join(f"{s['platform']}: {s['url']}" for s in site.get("social_links") or [])
        docs.append(SiteDoc("section:site", f"Contact details of {company}", "/contact", _lines(
            ("Company name", site.get("team_name")),
            ("Contact email", site.get("contact_email")),
            ("Phone", site.get("phone")),
            ("Social links", socials),
            ("About", site.get("footer_text")),
            ("Contact page", "Visitors can send a message or request a quote at /contact"),
        )))

    hero = sections.get("hero")
    if hero:
        docs.append(SiteDoc("section:hero", f"{company} home page", "/", _lines(
            ("Headline", hero.get("headline")),
            ("Summary", hero.get("subheadline")),
        )))

    about = sections.get("about")
    if about:
        values = "\n".join(
            f"- {v['title']}: {v.get('description', '')}".rstrip(": ") for v in about.get("values") or []
        )
        docs.append(SiteDoc("section:about", f"About {company}", "/about", _lines(
            ("About us", about.get("intro")),
            ("Mission", about.get("mission")),
            ("Vision", about.get("vision")),
            ("Values", values and f"\n{values}"),
        )))

    team_intro = sections.get("team_section")
    if team_intro:
        docs.append(SiteDoc("section:team", f"{company} team overview", "/team", _lines(
            ("Heading", team_intro.get("heading")),
            ("Introduction", team_intro.get("intro")),
        )))

    for service in sections.get("services") or []:
        docs.append(SiteDoc(f"service:{service['id']}", f"Service: {service['title']}", "/services", _lines(
            ("Service", service["title"]),
            ("Description", service["description"]),
            ("Technologies", ", ".join(service["technologies"])),
        )))

    visible_members = MemberProfile.objects.filter(is_public=True, user__is_active=True)
    projects = public_projects().prefetch_related("technologies").order_by("id")
    for project in projects:
        contributors = visible_members.filter(projects=project).order_by("full_name")
        docs.append(SiteDoc(f"project:{project.pk}", f"{project.get_type_display()}: {project.title}",
                            f"/projects/{project.slug}", _lines(
            ("Name", project.title),
            ("Type", project.get_type_display()),
            ("Status", project.get_status_display()),
            ("Featured", "yes" if project.is_featured else ""),
            ("Summary", project.short_description),
            ("Details", project.description),
            ("Technologies", ", ".join(t.name for t in project.technologies.all())),
            ("Team members", ", ".join(f"{m.full_name} (/team/{m.slug})" for m in contributors)),
            ("Live demo", project.demo_url),
            ("Source code", project.repo_url),
        )))

    for member in public_team_profiles().order_by("id"):
        member_projects = public_projects().filter(contributors=member).order_by("title")
        docs.append(SiteDoc(f"member:{member.pk}", f"Team member: {member.full_name}",
                            f"/team/{member.slug}", _lines(
            ("Name", member.full_name),
            ("Role", member.title),
            ("Bio", member.bio),
            ("Skills", ", ".join(s.name for s in member.skills.all())),
            ("Projects", ", ".join(f"{p.title} (/projects/{p.slug})" for p in member_projects)),
            ("Links", ", ".join(f"{l.get_platform_display()}: {l.url}" for l in member.social_links.all())),
        )))

    return [d for d in docs if d.text.strip()]


def _try_sync_lock() -> bool:
    if connection.vendor != "postgresql":
        return True
    with connection.cursor() as cursor:
        cursor.execute("SELECT pg_try_advisory_xact_lock(%s)", [_SYNC_LOCK_ID])
        return bool(cursor.fetchone()[0])


def sync_site_content() -> dict:
    """Bring website documents in line with the published content.

    Only new or changed documents are re-embedded. Returns counts, or
    ``{"skipped": True}`` when another process is already syncing.
    """
    docs = build_site_documents()
    with transaction.atomic():
        if not _try_sync_lock():
            return {"skipped": True}
        existing = {d.site_key: d for d in KnowledgeDocument.objects.filter(source=KnowledgeDocument.Source.SITE)}
        created = updated = 0
        for doc in docs:
            digest = _sha256(f"{doc.title}\n{doc.url}\n{doc.text}")
            row = existing.pop(doc.key, None)
            if row is not None and row.content_hash == digest:
                continue
            if row is None:
                row = KnowledgeDocument(source=KnowledgeDocument.Source.SITE, site_key=doc.key)
                created += 1
            else:
                updated += 1
            row.title, row.url, row.content_hash = doc.title[:255], doc.url, digest
            row.save()
            row.chunk_count = _write_chunks(row, [(None, doc.text)])
            row.save(update_fields=["chunk_count", "updated_at"])
        removed = len(existing)
        if existing:
            KnowledgeDocument.objects.filter(pk__in=[r.pk for r in existing.values()]).delete()
    return {"created": created, "updated": updated, "removed": removed, "total": len(docs)}


# ---------------------------------------------------------------------------
# Uploaded documents (PDF, Word .docx, plain text, Markdown)
# ---------------------------------------------------------------------------


def _extract_text_file(data: bytes) -> list[tuple[int | None, str]]:
    if b"\x00" in data[:8192]:
        raise IngestError("The file looks binary, not plain text.")
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise IngestError("Text files must be UTF-8 encoded.") from exc
    text = text.replace("\r\n", "\n").strip()
    return [(None, text)] if text else []


def _extract_docx(data: bytes) -> list[tuple[int | None, str]]:
    from docx import Document
    from docx.opc.exceptions import PackageNotFoundError

    try:
        doc = Document(io.BytesIO(data))
    except (PackageNotFoundError, KeyError, ValueError) as exc:
        logger.info("Unreadable DOCX upload: %s", exc)
        raise IngestError("The file could not be read as a Word (.docx) document.") from exc
    except Exception as exc:  # noqa: BLE001 - zip/xml errors vary; all mean "not a valid docx"
        logger.info("Unreadable DOCX upload: %s", exc)
        raise IngestError("The file could not be read as a Word (.docx) document.") from exc
    parts = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(" | ".join(dict.fromkeys(cells)))  # merged cells repeat their text
    text = "\n\n".join(parts)
    return [(None, text)] if text else []


def extract_pages(data: bytes, extension: str) -> list[tuple[int | None, str]]:
    """Text of an uploaded file as (page number or None, text) pairs."""
    if extension == "pdf":
        return _extract_pdf_pages(data)
    if extension == "docx":
        return _extract_docx(data)
    if extension in ("txt", "md"):
        return _extract_text_file(data)
    raise IngestError("Unsupported file type.")


def _extract_pdf_pages(data: bytes) -> list[tuple[int, str]]:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted and not reader.decrypt(""):
            raise IngestError("The PDF is password protected.")
        if len(reader.pages) > settings.RAG_PDF_MAX_PAGES:
            raise IngestError(f"The PDF has more than {settings.RAG_PDF_MAX_PAGES} pages.")
        pages = []
        for number, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").replace("\x00", "").strip()
            if text:
                pages.append((number, text))
        return pages
    except IngestError:
        raise
    except (PdfReadError, ValueError, KeyError, TypeError, OSError) as exc:
        logger.info("Unreadable PDF upload: %s", exc)
        raise IngestError("The file could not be read as a PDF.") from exc


def ingest_document(uploaded_file, title: str, user, replace: KnowledgeDocument | None = None) -> KnowledgeDocument:
    """Index an uploaded file. With ``replace``, the old version is removed once the new one is stored."""
    original = (getattr(uploaded_file, "name", "") or "document")[:255]
    extension = original.rsplit(".", 1)[-1].lower() if "." in original else ""
    data = uploaded_file.read()
    digest = _sha256(data)
    duplicate = KnowledgeDocument.objects.filter(source=KnowledgeDocument.Source.PDF, content_hash=digest)
    if replace is not None:
        duplicate = duplicate.exclude(pk=replace.pk)
    if duplicate.exists():
        raise IngestError("This file is already in the knowledge base.")
    if replace is not None and replace.content_hash == digest:
        raise IngestError("This file is identical to the current version.")
    pages = extract_pages(data, extension)
    if not pages:
        if extension == "pdf":
            raise IngestError(
                "No text could be extracted. Scanned (image-only) PDFs are not supported; "
                "use a PDF with selectable text."
            )
        raise IngestError("The file contains no text.")
    uploaded_file.seek(0)
    old_file = replace.file.name if replace is not None and replace.file else ""
    document = replace or KnowledgeDocument(source=KnowledgeDocument.Source.PDF, uploaded_by=user)
    default_title = original.rsplit(".", 1)[0]
    document.title = (title.strip() or (replace.title if replace else default_title))[:255]
    document.original_filename = original
    document.file_size = len(data)
    document.content_hash = digest
    # PDFs report real pages; other formats count as one page.
    document.page_count = len(pages) if extension == "pdf" else 1
    if replace is not None:
        document.uploaded_by = user
    document.file = uploaded_file
    try:
        with transaction.atomic():
            document.save()
            document.chunk_count = _write_chunks(document, pages)
            document.save(update_fields=["chunk_count", "updated_at"])
    except Exception:
        # The new file reached storage before the rollback; remove it.
        if document.file and document.file.name and document.file.name != old_file:
            document.file.storage.delete(document.file.name)
        raise
    if old_file and old_file != document.file.name:
        _delete_stored_file(document.file.storage, old_file)
    return document


def _delete_stored_file(storage, name: str) -> None:
    try:
        storage.delete(name)
    except Exception:  # noqa: BLE001 - the row is already updated; a leftover file is harmless
        logger.exception("Could not delete knowledge file %s", name)


def delete_document(document: KnowledgeDocument) -> None:
    file = document.file
    document.delete()
    if file and file.name:
        _delete_stored_file(file.storage, file.name)
