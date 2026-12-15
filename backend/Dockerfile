FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Bake the free local embedding model into the image so containers start offline.
ENV RAG_EMBEDDING_CACHE_DIR=/opt/fastembed
RUN python -c "from fastembed import TextEmbedding; TextEmbedding('BAAI/bge-small-en-v1.5', cache_dir='/opt/fastembed')"

COPY . .
RUN chmod +x /app/entrypoint.sh

# Dummy values allow collectstatic to run without runtime secrets in the image layer.
RUN SECRET_KEY=build-only-placeholder \
    DATABASE_URL=sqlite:///tmp/build.sqlite3 \
    FRONTEND_BASE_URL=http://localhost:3000 \
    python manage.py collectstatic --noinput

RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser \
    && mkdir -p /app/media /app/staticfiles \
    && chown -R appuser:appgroup /app/media /app/staticfiles /opt/fastembed

USER appuser

EXPOSE 8000

ENTRYPOINT ["/app/entrypoint.sh"]
# Threads keep the site responsive while chat requests wait on the answer model;
# the timeout covers a slow free model plus one fallback.
CMD ["gunicorn", "backend.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--threads", "4", "--timeout", "120"]
