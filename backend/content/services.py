"""Write rules for landing page content: draft updates, publishing and the home cache."""
import copy
import logging

from django.conf import settings
from django.core.cache import cache
from django.core.files.storage import default_storage
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils import timezone

from rest_framework import serializers
from rest_framework.throttling import BaseThrottle

from . import selectors
from .models import Service, SingletonContent, SiteSettings
from .schemas import MAX_SERVICES, validate_publishable, validate_shape

logger = logging.getLogger(__name__)

HOME_CACHE_KEY = "content:home:sections"


class RevisionConflict(Exception):
    """The row changed since the client read it. ``current`` is the stored revision."""

    def __init__(self, current: int):
        super().__init__(f"Revision conflict: current revision is {current}.")
        self.current = current


class PublishBlocked(Exception):
    """publish-all found invalid services. ``errors`` maps service id (str) to field errors."""

    def __init__(self, errors: dict):
        super().__init__("Some services cannot be published.")
        self.errors = errors


def invalidate_home_cache() -> None:
    """Drop the cached public home sections. A cache outage must not fail a publish."""
    try:
        cache.delete(HOME_CACHE_KEY)
    except Exception:
        logger.exception("Could not invalidate the home content cache")


def _lock(model, pk):
    if pk is None and issubclass(model, SingletonContent):
        return model.load(for_update=True)
    return model.objects.select_for_update().get(pk=pk)


@transaction.atomic
def update_draft(model, instance, data, user, *, partial, expected_revision=None):
    """Replace (PUT) or merge into (PATCH) the draft. Never touches published fields."""
    row = _lock(model, instance.pk)
    if expected_revision is not None and row.revision != expected_revision:
        raise RevisionConflict(row.revision)

    candidate = {**row.draft_data, **data} if partial else dict(data)
    validated = validate_shape(model.data_serializer, candidate)  # strict, enforces size cap

    row.draft_data = validated
    row.revision += 1
    row.updated_by = user
    row.save(update_fields=["draft_data", "revision", "updated_by", "updated_at"])
    return row


@transaction.atomic
def publish_section(model, instance_pk, user, *, expected_revision=None):
    """Copy the draft (and, for site settings, the logo reference) to the live copy."""
    row = _lock(model, instance_pk)
    if expected_revision is not None and row.revision != expected_revision:
        raise RevisionConflict(row.revision)

    data = validate_publishable(model.data_serializer, row.draft_data)

    row.published_data = copy.deepcopy(data)
    row.published_at = timezone.now()
    row.published_by = user
    old_logo = None
    if isinstance(row, SiteSettings):
        old_logo = row.published_logo.name or None
        draft_name = row.draft_logo.name or ""
        row.published_logo = draft_name  # copy the reference, not the bytes; "" clears it
    row.save()

    transaction.on_commit(invalidate_home_cache)
    if isinstance(row, SiteSettings):
        new_name = row.published_logo.name or None
        draft_name = row.draft_logo.name or None
        if old_logo and old_logo != new_name and old_logo != draft_name:
            transaction.on_commit(lambda: _delete_file(old_logo))
    return row


def _delete_file(name):
    try:
        default_storage.delete(name)
    except Exception:
        logger.exception("Could not delete replaced logo file %s", name)


def _schedule_old_logo_delete(row, old_name):
    """After commit, delete the replaced draft file unless the published logo uses it."""
    if old_name and old_name != (row.draft_logo.name or None) and old_name != (
        row.published_logo.name or None
    ):
        transaction.on_commit(lambda: _delete_file(old_name))


@transaction.atomic
def set_draft_logo(user, upload):
    """Store ``upload`` under a random name as the draft logo. published_logo is untouched."""
    row = SiteSettings.load(for_update=True)
    old_name = row.draft_logo.name or None
    new_name = None
    try:
        # upload_to (content_logo_path) generates the random file name.
        row.draft_logo.save(upload.name, upload, save=False)
        new_name = row.draft_logo.name
        row.revision += 1
        row.updated_by = user
        row.save(update_fields=["draft_logo", "revision", "updated_by", "updated_at"])
    except Exception:
        if new_name:
            _delete_file(new_name)
        raise
    _schedule_old_logo_delete(row, old_name)
    return row


@transaction.atomic
def clear_draft_logo(user):
    """Remove the draft logo. The old file is kept while the published logo uses it."""
    row = SiteSettings.load(for_update=True)
    old_name = row.draft_logo.name or None
    row.draft_logo = ""
    row.revision += 1
    row.updated_by = user
    row.save(update_fields=["draft_logo", "revision", "updated_by", "updated_at"])
    _schedule_old_logo_delete(row, old_name)
    return row


def service_cap_reached() -> bool:
    """True when MAX_SERVICES Service rows already exist."""
    return Service.objects.count() >= MAX_SERVICES


def ensure_service_capacity() -> None:
    """Raise a DRF ValidationError (400) when no more Services may be created."""
    if service_cap_reached():
        raise serializers.ValidationError(
            {"detail": f"No more than {MAX_SERVICES} services are allowed."}
        )


def service_sort_key(data_or_row):
    """Sort key (order, id) for a Service row or a (data, id) pair."""
    if isinstance(data_or_row, Service):
        data, pk = data_or_row.published_data or {}, data_or_row.pk
    else:
        data, pk = data_or_row
    return (data.get("order", 0), pk)


def sort_published_services(rows):
    """Return rows ordered by published ``order`` then id."""
    return sorted(rows, key=service_sort_key)


@transaction.atomic
def create_service(data, user):
    """Create a Service draft, enforcing the MAX_SERVICES cap under a table-level race guard."""
    # Serialize creators by locking existing rows' count check via a lock on all rows.
    list(Service.objects.select_for_update().values_list("pk", flat=True))
    ensure_service_capacity()
    validated = validate_shape(Service.data_serializer, data)
    return Service.objects.create(draft_data=validated, updated_by=user)


@transaction.atomic
def unpublish_service(pk, user):
    """Clear the live copy of one Service. The draft is left unchanged."""
    row = Service.objects.select_for_update().get(pk=pk)
    row.published_data = None
    row.published_at = None
    row.published_by = None
    row.save(update_fields=["published_data", "published_at", "published_by", "updated_at"])
    transaction.on_commit(invalidate_home_cache)
    return row


@transaction.atomic
def reorder_services(ordered_ids, user):
    """Set each Service's draft ``order`` to its list position. Published data is untouched."""
    ids = list(ordered_ids) if isinstance(ordered_ids, (list, tuple)) else None
    if ids is None or any(isinstance(i, bool) or not isinstance(i, int) for i in ids):
        raise serializers.ValidationError({"ids": ["Must be a list of service ids."]})
    rows = {r.pk: r for r in Service.objects.select_for_update().order_by("id")}
    if len(ids) != len(set(ids)) or set(ids) != set(rows):
        raise serializers.ValidationError(
            {"ids": ["Must list every service id exactly once."]}
        )
    for position, pk in enumerate(ids):
        row = rows[pk]
        if row.draft_data.get("order", 0) == position and "order" in row.draft_data:
            continue
        row.draft_data = {**row.draft_data, "order": position}
        row.revision += 1
        row.updated_by = user
        row.save(update_fields=["draft_data", "revision", "updated_by", "updated_at"])
    return [rows[pk] for pk in ids]


def _error_detail(exc):
    detail = exc.detail
    if isinstance(detail, dict):
        return {k: [str(e) for e in v] if isinstance(v, (list, tuple)) else str(v)
                for k, v in detail.items()}
    return {"non_field_errors": [str(e) for e in detail]}


@transaction.atomic
def publish_all_services(user):
    """Validate every Service, then publish those whose live copy differs (all or nothing)."""
    rows = list(Service.objects.select_for_update().order_by("id"))
    errors, validated = {}, {}
    for row in rows:
        try:
            validated[row.pk] = validate_publishable(Service.data_serializer, row.draft_data)
        except serializers.ValidationError as exc:
            errors[str(row.pk)] = _error_detail(exc)
    if errors:
        raise PublishBlocked(errors)

    now = timezone.now()
    published = []
    for row in rows:
        data = validated[row.pk]
        if row.published_data == data:
            continue
        row.published_data = copy.deepcopy(data)
        row.published_at = now
        row.published_by = user
        row.save(update_fields=["published_data", "published_at", "published_by", "updated_at"])
        published.append(row)
    transaction.on_commit(invalidate_home_cache)
    return published


# --------------------------------------------------------------------------- payloads


def _absolute_logo(sections, request):
    """Return a copy of ``sections`` with site_settings.logo_url made absolute."""
    out = dict(sections)
    ss = out.get("site_settings")
    if ss is not None:
        ss = dict(ss)
        url = ss.get("logo_url")
        if url and request is not None:
            ss["logo_url"] = request.build_absolute_uri(url)
        out["site_settings"] = ss
    return out


def _live_lists(request):
    from profiles.serializers import PublicTeamListSerializer
    from projects.serializers import PublicProjectListSerializer

    ctx = {"request": request}
    return {
        "featured_projects": PublicProjectListSerializer(
            selectors.featured_projects(), many=True, context=ctx
        ).data,
        "team_preview": PublicTeamListSerializer(
            selectors.team_preview(), many=True, context=ctx
        ).data,
    }


def _cached_published_sections():
    ttl = getattr(settings, "CONTENT_HOME_CACHE_SECONDS", 0)
    if ttl and ttl > 0:
        try:
            hit = cache.get(HOME_CACHE_KEY)
        except Exception:
            logger.exception("Could not read the home content cache")
            hit = None
        if hit is not None:
            return copy.deepcopy(hit)
    sections = selectors.published_sections()
    if ttl and ttl > 0:
        try:
            cache.set(HOME_CACHE_KEY, sections, ttl)
        except Exception:
            logger.exception("Could not write the home content cache")
    return copy.deepcopy(sections)


def build_home_payload(request) -> dict:
    """Public home response: cached published sections plus live project/team lists."""
    payload = _absolute_logo(_cached_published_sections(), request)
    payload.update(_live_lists(request))
    return payload


def _meta_for(row, serializer_cls):
    if row is None:
        return {"state": "unpublished", "revision": 0, "updated_at": None,
                "published_at": None, "publishable": False}
    return {
        "state": row.state,
        "revision": row.revision,
        "updated_at": row.updated_at,
        "published_at": row.published_at,
        "publishable": _is_publishable(serializer_cls, row.draft_data),
    }


def _is_publishable(serializer_cls, data) -> bool:
    try:
        validate_publishable(serializer_cls, data)
    except serializers.ValidationError:
        return False
    return True


def build_preview_payload(request) -> dict:
    """Admin preview: drafts as they would look if published. Never touches the cache."""
    payload = _absolute_logo(selectors.draft_sections(), request)
    section_meta = {}
    for key, model, serializer_cls in selectors.SINGLETONS:
        row = model.objects.filter(singleton_key=1).first()
        section_meta[key] = _meta_for(row, serializer_cls)
    service_meta = []
    for row in Service.objects.all():
        service_meta.append({
            "id": row.pk,
            "state": row.state,
            "revision": row.revision,
            "publishable": _is_publishable(Service.data_serializer, row.draft_data),
        })
    service_meta.sort(key=lambda m: next(
        (s["order"], s["id"]) for s in payload["services"] if s["id"] == m["id"]))
    payload.update(_live_lists(request))
    payload["preview"] = True
    payload["meta"] = {"sections": section_meta, "services": service_meta}
    return payload


# --------------------------------------------------------------------------- overview


def build_overview() -> dict:
    """Aggregate counts and recent items for the admin dashboard. No account fields."""
    from django.contrib.auth import get_user_model
    from django.db.models import Count, Q

    from profiles.models import MemberProfile
    from projects.models import Project

    from .models import ContactMessage

    User = get_user_model()
    members = User.objects.aggregate(total=Count("pk"), active=Count("pk", filter=Q(is_active=True)))
    members["public_profiles"] = MemberProfile.objects.filter(is_public=True).count()

    p = Project.objects.aggregate(
        total=Count("pk"),
        published=Count("pk", filter=Q(is_public=True, is_archived=False)),
        draft=Count("pk", filter=Q(is_public=False, is_archived=False)),
        archived=Count("pk", filter=Q(is_archived=True)),
        featured=Count("pk", filter=Q(is_featured=True)),
    )

    states = []
    for _key, model, _ser in selectors.SINGLETONS:
        row = model.objects.filter(singleton_key=1).first()
        states.append(row.state if row is not None else "unpublished")
    states.extend(row.state for row in Service.objects.all())
    content = {
        "published": states.count("published"),
        "modified": states.count("modified"),
        "unpublished": states.count("unpublished"),
        "total": len(states),
    }

    contact = ContactMessage.objects.aggregate(
        total=Count("pk"),
        unread=Count("pk", filter=Q(is_read=False)),
        notification_failed=Count(
            "pk", filter=Q(notification_status=ContactMessage.Notification.FAILED)
        ),
    )

    recent_profiles = list(
        MemberProfile.objects.order_by("-updated_at", "-id")
        .values("id", "full_name", "slug", "is_public", "updated_at")[:5]
    )
    recent_projects = list(
        Project.objects.order_by("-updated_at", "-id").values(
            "id", "title", "slug", "status", "is_public", "is_featured", "is_archived",
            "updated_at",
        )[:5]
    )
    return {
        "members": members,
        "projects": p,
        "content": content,
        "contact_messages": contact,
        "recent_profiles": recent_profiles,
        "recent_projects": recent_projects,
    }


# --------------------------------------------------------------------------- contact
def client_ip(request):
    """Client IP as DRF throttles see it (honours REST_FRAMEWORK NUM_PROXIES)."""
    if request is None:
        return None
    return BaseThrottle().get_ident(request) or None


def _one_line(text: str) -> str:
    return " ".join(str(text).split())


def published_contact_email() -> str:
    """The published site settings contact email, or "" when unpublished or blank."""
    row = SiteSettings.objects.filter(singleton_key=1).first()
    data = (row.published_data if row is not None else None) or {}
    return (data.get("contact_email") or "").strip()


def _render_plain_body(message) -> str:
    lines = [
        f"Name: {message.name}",
        f"Email: {message.email}",
        f"Subject: {message.subject}" if message.subject else None,
        f"Service: {message.service_id}" if message.service_id else None,
        "",
        message.message,
    ]
    return "\n".join(line for line in lines if line is not None)


def send_contact_notification(message) -> bool:
    """Email the site owners about ``message`` and record the outcome. Never raises."""
    from .models import ContactMessage

    status = ContactMessage.Notification
    try:
        recipients = list(getattr(settings, "CONTACT_NOTIFICATION_EMAILS", None) or [])
        if not recipients:
            fallback = published_contact_email()
            recipients = [fallback] if fallback else []
        if not recipients:
            message.notification_status = status.SKIPPED
        else:
            subject = _one_line(
                f"[Contact] {message.subject or 'New inquiry'} from {message.name}"
            )[:200]
            EmailMessage(
                subject=subject,
                body=_render_plain_body(message),
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=recipients,
                reply_to=[message.email],
            ).send(fail_silently=False)
            message.notification_status = status.SENT
            message.notified_at = timezone.now()
            message.notification_error = ""
    except Exception as exc:
        logger.exception("Contact notification failed for message id=%s", message.pk)
        message.notification_status = status.FAILED
        message.notification_error = str(exc)[:255]
    try:
        message.save(
            update_fields=["notification_status", "notification_error", "notified_at"]
        )
    except Exception:
        logger.exception("Could not record contact notification status for id=%s", message.pk)
        return False
    return message.notification_status == status.SENT


def submit_contact(validated, request):
    """Store a contact message, then email it. Honeypot hits are dropped (returns None)."""
    from .models import ContactMessage

    if validated.get("website"):
        logger.info("contact honeypot hit from %s", client_ip(request))
        return None
    meta = getattr(request, "META", {}) or {}
    message = ContactMessage.objects.create(
        name=validated["name"],
        email=validated["email"],
        subject=validated.get("subject", ""),
        message=validated["message"],
        service_id=getattr(validated.get("service"), "pk", validated.get("service")),
        ip_address=client_ip(request),
        user_agent=meta.get("HTTP_USER_AGENT", "")[:255],
    )
    send_contact_notification(message)
    return message
