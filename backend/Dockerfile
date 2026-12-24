# Shared image for the API and the optional public-research worker.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Install runtime + shared-state dependencies. The optional Redis client is
# required when PUBLIC_RESEARCH_JOB_STORE=redis / RATE_LIMIT_BACKEND=redis.
COPY requirements.txt requirements-redis.txt ./
RUN pip install --no-cache-dir -r requirements-redis.txt

COPY app ./app

RUN useradd --create-home --uid 10001 awork && chown -R awork:awork /app
USER awork

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health/live', timeout=3)"

# Default: API server. Override command in compose for the worker:
#   python -m app.workers.public_research_worker
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--proxy-headers"]
