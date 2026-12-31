"""Pipeline services: ingestion, embeddings, retrieval, ranking.

All steps idempotent: documents dedupe by content hash, evidence/skills are
rebuilt deterministically per document, embeddings dedupe by content hash,
match runs are audit rows keyed by inputs hash.
"""
import hashlib
import json
from datetime import datetime, timezone

from .evidence import assess_proficiency, parse_document
from .matching import ENGINE_VERSION, Requirement, StudentSkillInput, score_student
from .models import (
    Document, EmbeddingRecord, Evidence, MatchRun, Project, Recommendation,
    Skill, SkillRelationship, StudentSkill, User, UserProfile,
)
from .providers import cosine_similarity, get_embedding_provider, get_extraction_provider
from .taxonomy import ID_TO_NAME


def content_hash(data: bytes | str) -> str:
    if isinstance(data, str):
        data = data.encode()
    return hashlib.sha256(data).hexdigest()


def process_document(session, settings, document: Document) -> dict:
    """Extract evidence -> normalize -> assess skills -> embed. Idempotent."""
    if document.status == "processed":
        return {"document_id": document.id, "status": "processed", "already_processed": True}
    provider = get_extraction_provider(settings)
    extracted = provider.extract(document.extracted_text)
    # Rebuild this document's evidence deterministically.
    session.query(Evidence).filter_by(document_id=document.id).delete()
    session.flush()
    evidence_rows = []
    for item in extracted:
        row = Evidence(
            user_id=document.user_id, skill_id=item.skill_id, document_id=document.id,
            source_type="cv", evidence_kind=item.evidence_kind, snippet=item.snippet,
            span_start=item.span_start, span_end=item.span_end,
            extraction_method=item.method, confidence=item.confidence,
        )
        session.add(row)
        evidence_rows.append(row)
    session.flush()
    _reassess_student_skills(session, document.user_id)
    embedding = ensure_embedding(
        session, settings, "student", str(document.user_id),
        _student_embedding_text(session, document.user_id),
    )
    document.status = "processed"
    document.processed_at = datetime.now(timezone.utc)
    session.commit()
    return {
        "document_id": document.id, "status": "processed",
        "evidence_count": len(evidence_rows),
        "extraction_method": provider.name,
        "embedding_model": embedding.model,
        "embedding_dimensions": embedding.dimensions,
    }


def _reassess_student_skills(session, user_id: int) -> None:
    by_skill: dict[str, list[Evidence]] = {}
    for ev in session.query(Evidence).filter_by(user_id=user_id).all():
        by_skill.setdefault(ev.skill_id, []).append(ev)
    existing = {s.skill_id: s for s in session.query(StudentSkill).filter_by(user_id=user_id).all()}
    for skill_id, items in by_skill.items():
        proficiency, confidence, basis = assess_proficiency(items)
        row = existing.get(skill_id)
        if row is None:
            row = StudentSkill(user_id=user_id, skill_id=skill_id)
            session.add(row)
        row.proficiency, row.confidence, row.basis = proficiency, confidence, basis
        row.evidence_count = len(items)
    for skill_id, row in existing.items():
        if skill_id not in by_skill:
            session.delete(row)
    session.flush()


def _student_embedding_text(session, user_id: int) -> str:
    skills = session.query(StudentSkill).filter_by(user_id=user_id).all()
    skill_text = ", ".join(
        f"{ID_TO_NAME.get(s.skill_id, s.skill_id)} ({s.proficiency})" for s in skills
    )
    docs = session.query(Document).filter_by(user_id=user_id, status="processed").all()
    cv_text = "\n".join(d.extracted_text[:4000] for d in docs)
    return f"Skills: {skill_text}\n{cv_text}"


def _project_embedding_text(project: Project) -> str:
    reqs = ", ".join(
        f"{ID_TO_NAME.get(r.skill_id, r.skill_id)} weight {r.weight}"
        for r in project.requirements
    )
    return f"{project.title}\n{project.description}\nRequired: {reqs}"


def ensure_embedding(session, settings, entity_type: str, entity_id: str, text: str):
    digest = content_hash(text)
    provider = get_embedding_provider(settings)
    model = getattr(provider, "name", "local-hash-v1")
    if model == "openai":
        model = settings.embedding_model
    existing = (
        session.query(EmbeddingRecord)
        .filter_by(entity_type=entity_type, entity_id=entity_id, model=model, content_hash=digest)
        .first()
    )
    if existing:
        return existing
    result = provider.embed(text)
    row = EmbeddingRecord(
        entity_type=entity_type, entity_id=entity_id, model=result.model,
        dimensions=result.dimensions, content_hash=digest, vector=result.vector,
    )
    session.add(row)
    session.flush()
    return row


def latest_embedding(session, entity_type: str, entity_id: str):
    return (
        session.query(EmbeddingRecord)
        .filter_by(entity_type=entity_type, entity_id=entity_id)
        .order_by(EmbeddingRecord.id.desc())
        .first()
    )


def retrieve_candidates(session, settings, project: Project, limit: int = 50):
    """Semantic retrieval for candidate generation ONLY (never final score).

    Returns [(student_user, retrieval_similarity|None)]. Students without an
    embedding are still included with similarity None so retrieval can never
    silently hide a deterministically-strong candidate in a small pool.
    """
    project_embedding = ensure_embedding(
        session, settings, "project", str(project.id), _project_embedding_text(project)
    )
    session.commit()
    students = session.query(User).filter_by(role="student").all()
    scored = []
    for student in students:
        emb = latest_embedding(session, "student", str(student.id))
        similarity = None
        if emb and emb.dimensions == project_embedding.dimensions and emb.model == project_embedding.model:
            similarity = round(cosine_similarity(project_embedding.vector, emb.vector), 4)
        scored.append((student, similarity))
    scored.sort(key=lambda pair: (pair[1] is not None, pair[1] or 0), reverse=True)
    return scored[:limit]


def rank_students(session, settings, project: Project, company_id: int) -> MatchRun:
    candidates = retrieve_candidates(session, settings, project)
    requirements = [
        Requirement(
            skill_id=r.skill_id, skill_name=ID_TO_NAME.get(r.skill_id, r.skill_id),
            required_proficiency=r.required_proficiency, weight=r.weight,
            criticality=r.criticality,
        )
        for r in project.requirements
    ]
    prerequisite_map: dict[str, list[tuple[str, str, float]]] = {}
    for rel in session.query(SkillRelationship).filter_by(relation_type="prerequisite").all():
        prerequisite_map.setdefault(rel.to_skill_id, []).append(
            (rel.from_skill_id, ID_TO_NAME.get(rel.from_skill_id, rel.from_skill_id), rel.strength)
        )

    inputs_payload = {
        "project_id": project.id,
        "requirements": [
            [r.skill_id, r.required_proficiency, r.weight, r.criticality] for r in requirements
        ],
        "candidates": [s.id for s, _ in candidates],
        "engine": ENGINE_VERSION,
    }
    run = MatchRun(
        project_id=project.id, company_id=company_id, engine_version=ENGINE_VERSION,
        inputs_hash=content_hash(json.dumps(inputs_payload, sort_keys=True)),
    )
    session.add(run)
    session.flush()

    results = []
    ineligible = []
    for student, similarity in candidates:
        profile = session.get(UserProfile, student.id)
        if (
            project.min_availability_hours_per_week
            and profile
            and profile.availability_hours_per_week is not None
            and profile.availability_hours_per_week < project.min_availability_hours_per_week
        ):
            ineligible.append({
                "student_id": student.id,
                "reason": f"Availability {profile.availability_hours_per_week}h/week below project minimum {project.min_availability_hours_per_week}h/week.",
            })
            continue
        skill_rows = session.query(StudentSkill).filter_by(user_id=student.id).all()
        evidence_by_skill: dict[str, list[int]] = {}
        for ev in session.query(Evidence).filter_by(user_id=student.id).all():
            evidence_by_skill.setdefault(ev.skill_id, []).append(ev.id)
        student_skills = {
            row.skill_id: StudentSkillInput(
                skill_id=row.skill_id,
                skill_name=ID_TO_NAME.get(row.skill_id, row.skill_id),
                proficiency=row.proficiency,
                evidence_ids=evidence_by_skill.get(row.skill_id, []),
                basis=row.basis,
            )
            for row in skill_rows
        }
        scored = score_student(requirements, student_skills, prerequisite_map)
        explanation = {
            **scored,
            "student_id": student.id,
            "student_name": student.name,
            "retrieval_similarity": similarity,
            "retrieval_note": "Vector similarity used for candidate retrieval only; final score is deterministic weighted skill satisfaction.",
        }
        results.append((student, similarity, scored["final_score"], explanation))

    results.sort(key=lambda item: item[2], reverse=True)
    for rank, (student, similarity, final_score, explanation) in enumerate(results, start=1):
        session.add(Recommendation(
            match_run_id=run.id, project_id=project.id, student_id=student.id,
            rank=rank, final_score=final_score, retrieval_similarity=similarity,
            explanation=explanation,
        ))
    run._ineligible = ineligible  # transient, for API response
    session.commit()
    session.refresh(run)
    run._ineligible = ineligible
    return run


def ingest_cv(session, settings, user: User, filename: str, content_type: str, content: bytes):
    """Store + parse a CV; dedupe by content hash. Processing via jobs layer."""
    digest = content_hash(content)
    existing = (
        session.query(Document).filter_by(user_id=user.id, content_hash=digest).first()
    )
    if existing:
        return existing, True
    text = parse_document(filename, content)
    if len(text) < 30:
        raise ValueError("Could not extract readable text from this CV.")
    document = Document(
        user_id=user.id, filename=filename, content_type=content_type or "",
        content_hash=digest, extracted_text=text, status="uploaded",
    )
    session.add(document)
    session.commit()
    session.refresh(document)
    return document, False
