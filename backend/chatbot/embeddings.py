"""Free local embeddings with fastembed (ONNX on CPU, no API key, no cost).

The model (~70 MB) downloads once into RAG_EMBEDDING_CACHE_DIR, then loads
lazily per process on the first call.
"""
import threading

from django.conf import settings

from .models import EMBEDDING_DIMENSIONS

_model = None
_lock = threading.Lock()


def _get_model():
    global _model
    if _model is None:
        with _lock:
            if _model is None:
                from fastembed import TextEmbedding

                _model = TextEmbedding(
                    model_name=settings.RAG_EMBEDDING_MODEL,
                    cache_dir=settings.RAG_EMBEDDING_CACHE_DIR,
                )
    return _model


def _to_list(vector) -> list[float]:
    values = [float(x) for x in vector]
    if len(values) != EMBEDDING_DIMENSIONS:
        raise ValueError(
            f"Embedding model returned {len(values)} dimensions; the database expects "
            f"{EMBEDDING_DIMENSIONS}. Use a {EMBEDDING_DIMENSIONS}-dimension model."
        )
    return values


def embed_documents(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    return [_to_list(v) for v in _get_model().passage_embed(texts, batch_size=32)]


def embed_query(text: str) -> list[float]:
    # query_embed adds the retrieval instruction bge models expect for queries.
    return _to_list(next(iter(_get_model().query_embed(text))))
