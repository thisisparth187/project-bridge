"""Async jobs: Redis + RQ when REDIS_URL is set, inline fallback otherwise.

Same idempotent job functions run in both modes; a JobRecord ledger keyed by
idempotency key makes re-runs safe.
"""
from .models import Document, JobRecord
from .services import process_document


def _run_process_document(session_factory, settings, document_id: int) -> dict:
    session = session_factory()
    try:
        document = session.get(Document, document_id)
        if not document:
            return {"error": "document not found"}
        return process_document(session, settings, document)
    finally:
        session.close()


def enqueue_document_processing(session, session_factory, settings, document: Document) -> dict:
    key = f"process-document:{document.id}:{document.content_hash}"
    record = session.query(JobRecord).filter_by(idempotency_key=key).first()
    if record and record.status == "done":
        return {"job_id": record.id, "status": "done", "mode": "already-done", "result": record.result}
    if record is None:
        record = JobRecord(idempotency_key=key, kind="process_document",
                           payload={"document_id": document.id})
        session.add(record)
        session.commit()
        session.refresh(record)

    if settings.redis_url:
        try:
            from redis import Redis
            from rq import Queue

            queue = Queue("project-bridge", connection=Redis.from_url(settings.redis_url))
            queue.enqueue(
                "app.worker.process_document_job", document.id,
                job_id=f"pb-{record.id}", result_ttl=86400,
            )
            record.status = "pending"
            record.attempts += 1
            session.commit()
            return {"job_id": record.id, "status": "queued", "mode": "redis-rq"}
        except Exception:
            pass  # fall through to inline execution, same job code path

    record.status = "running"
    record.attempts += 1
    session.commit()
    try:
        result = _run_process_document(session_factory, settings, document.id)
        record.status = "done"
        record.result = result
        session.commit()
        return {"job_id": record.id, "status": "done", "mode": "inline", "result": result}
    except Exception as exc:
        record.status = "failed"
        record.result = {"error": str(exc)}
        session.commit()
        raise
