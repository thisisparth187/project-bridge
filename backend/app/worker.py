"""RQ worker entrypoint: `python -m app.worker` (needs REDIS_URL)."""
from .config import Settings
from .db import make_engine, make_session_factory
from .models import Document
from .services import process_document


def process_document_job(document_id: int) -> dict:
    settings = Settings.from_env()
    session = make_session_factory(make_engine(settings.database_url))()
    try:
        document = session.get(Document, document_id)
        if not document:
            return {"error": "document not found"}
        return process_document(session, settings, document)
    finally:
        session.close()


if __name__ == "__main__":
    from redis import Redis
    from rq import Queue, Worker

    settings = Settings.from_env()
    if not settings.redis_url:
        raise SystemExit("REDIS_URL is not set; jobs run inline without a worker.")
    connection = Redis.from_url(settings.redis_url)
    Worker([Queue("project-bridge", connection=connection)], connection=connection).work()
