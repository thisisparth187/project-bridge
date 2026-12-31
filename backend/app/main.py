"""Project Bridge API — modular monolith (Milestone 1: CV -> matching).

Run: uvicorn app.main:app --reload --port 8000  (from backend/)
Docs: http://localhost:8000/docs
Demo frontend works without this service; API keys live in backend/.env only.
"""
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from passlib.context import CryptContext

from .config import Settings
from .db import Base, make_engine, make_session_factory
from .external import ConsentRequiredError, ExternalIngestionRequest, require_consent
from .jobs import enqueue_document_processing
from .models import (
    Document, Evidence, MatchRun, Project, ProjectRequirement, Skill,
    SkillRelationship, StudentSkill, User, UserProfile,
)
from .providers import KeywordExtractionProvider
from .schemas import ROLES, ExtractIn, LoginIn, ProfileIn, ProjectIn, RegisterIn
from .services import ingest_cv, latest_embedding, rank_students
from .taxonomy import ID_TO_NAME, SKILL_SEED, seed_taxonomy

pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
MAX_CV_BYTES = 5 * 1024 * 1024


def create_app(database_url: str | None = None) -> FastAPI:
    settings = Settings.from_env(database_url)
    engine = make_engine(settings.database_url)
    SessionLocal = make_session_factory(engine)

    @asynccontextmanager
    async def lifespan(_app):
        Base.metadata.create_all(engine)
        session = SessionLocal()
        try:
            seed_taxonomy(session)
        finally:
            session.close()
        yield

    app = FastAPI(title="Project Bridge API", version="0.2.0", lifespan=lifespan)
    app.state.settings = settings
    app.state.session_factory = SessionLocal
    app.add_middleware(
        CORSMiddleware, allow_origins=list(settings.cors_origins),
        allow_methods=["*"], allow_headers=["*"],
    )

    def db():
        session = SessionLocal()
        try:
            yield session
        finally:
            session.close()

    def make_token(user: User) -> str:
        return jwt.encode(
            {"sub": str(user.id), "email": user.email, "role": user.role,
             "exp": datetime.now(timezone.utc) + timedelta(days=7)},
            settings.jwt_secret, algorithm="HS256",
        )

    def public_user(user: User) -> dict:
        return {"id": user.id, "name": user.name, "email": user.email,
                "role": user.role, "organisation": user.organisation}

    def require_user(authorization: str = Header(default=""), session=Depends(db)) -> User:
        if not authorization.startswith("Bearer "):
            raise HTTPException(401, "Missing bearer token")
        try:
            payload = jwt.decode(authorization[7:], settings.jwt_secret, algorithms=["HS256"])
        except jwt.PyJWTError:
            raise HTTPException(401, "Invalid or expired token")
        user = session.get(User, int(payload["sub"]))
        if not user:
            raise HTTPException(401, "User not found")
        return user

    def require_role(role: str):
        def dependency(user: User = Depends(require_user)) -> User:
            if user.role != role:
                raise HTTPException(403, f"This endpoint requires the {role} role")
            return user
        return dependency

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "project-bridge-api", "version": "0.2.0"}

    @app.post("/auth/register", status_code=201)
    def register(body: RegisterIn, session=Depends(db)):
        if body.role not in ROLES:
            raise HTTPException(422, f"role must be one of {ROLES}")
        if session.query(User).filter_by(email=body.email.lower()).first():
            raise HTTPException(409, "Email already registered")
        user = User(name=body.name.strip(), email=body.email.lower(),
                    password_hash=pwd.hash(body.password), role=body.role,
                    organisation=body.organisation.strip())
        session.add(user)
        session.flush()
        session.add(UserProfile(user_id=user.id))
        session.commit()
        session.refresh(user)
        return {"token": make_token(user), "user": public_user(user)}

    @app.post("/auth/login")
    def login(body: LoginIn, session=Depends(db)):
        user = session.query(User).filter_by(email=body.email.lower()).first()
        if not user or not pwd.verify(body.password, user.password_hash):
            raise HTTPException(401, "Invalid email or password")
        return {"token": make_token(user), "user": public_user(user)}

    @app.get("/auth/me")
    def me(user: User = Depends(require_user)):
        return public_user(user)

    @app.put("/profiles/me")
    def update_profile(body: ProfileIn, user: User = Depends(require_user), session=Depends(db)):
        profile = session.get(UserProfile, user.id)
        if profile is None:
            profile = UserProfile(user_id=user.id)
            session.add(profile)
        profile.headline = body.headline
        profile.availability_hours_per_week = body.availability_hours_per_week
        profile.consent_external_ingestion = body.consent_external_ingestion
        session.commit()
        return {"user_id": user.id, "headline": profile.headline,
                "availability_hours_per_week": profile.availability_hours_per_week,
                "consent_external_ingestion": profile.consent_external_ingestion}

    @app.get("/skills")
    def list_skills():
        return {"skills": [name for _id, name, _c, _a in SKILL_SEED]}

    @app.get("/taxonomy/skills")
    def taxonomy_skills(session=Depends(db)):
        skills = session.query(Skill).order_by(Skill.name).all()
        relationships = session.query(SkillRelationship).all()
        return {
            "skills": [{"id": s.id, "name": s.name, "category": s.category,
                        "aliases": s.aliases} for s in skills],
            "relationships": [
                {"from_skill_id": r.from_skill_id, "to_skill_id": r.to_skill_id,
                 "relation_type": r.relation_type, "strength": r.strength,
                 "rationale": r.rationale} for r in relationships
            ],
        }

    def _legacy_extract(text: str) -> dict:
        items = KeywordExtractionProvider().extract(text)
        by_skill: dict[str, int] = {}
        for item in items:
            by_skill[item.skill_id] = by_skill.get(item.skill_id, 0) + 1
        skills = [{
            "skillId": skill_id, "skillName": ID_TO_NAME[skill_id],
            "requiredProficiency": 75, "weight": 10 * count,
            "criticality": "Must-have", "source": "keyword",
        } for skill_id, count in by_skill.items()]
        if skills:
            total = sum(s["weight"] for s in skills)
            for s in skills:
                s["weight"] = max(5, round(s["weight"] * 100 / total))
            skills[0]["weight"] += 100 - sum(s["weight"] for s in skills)
        return {"skills": skills, "method": "keyword"}

    @app.post("/extract/project-skills")
    def extract_project_skills(body: ExtractIn, user: User = Depends(require_user)):
        return _legacy_extract(f"{body.title}\n{body.text}".strip())

    @app.post("/extract/student-skills")
    def extract_student_skills(body: ExtractIn, user: User = Depends(require_user)):
        result = _legacy_extract(body.text)
        for s in result["skills"]:
            s["proficiency"] = s.pop("requiredProficiency")
        return result

    def _student_skills_payload(session, user_id: int) -> list[dict]:
        rows = session.query(StudentSkill).filter_by(user_id=user_id).all()
        payload = []
        for row in rows:
            evidence = session.query(Evidence).filter_by(
                user_id=user_id, skill_id=row.skill_id).all()
            payload.append({
                "skill_id": row.skill_id,
                "skill_name": ID_TO_NAME.get(row.skill_id, row.skill_id),
                "proficiency": row.proficiency, "confidence": row.confidence,
                "basis": row.basis, "evidence_count": row.evidence_count,
                "evidence": [
                    {"id": e.id, "kind": e.evidence_kind, "snippet": e.snippet,
                     "span_start": e.span_start, "span_end": e.span_end,
                     "method": e.extraction_method, "source_type": e.source_type,
                     "document_id": e.document_id}
                    for e in evidence
                ],
            })
        return sorted(payload, key=lambda s: -s["proficiency"])

    @app.post("/students/me/cv", status_code=201)
    async def upload_cv(
        file: UploadFile = File(...),
        user: User = Depends(require_role("student")),
        session=Depends(db),
    ):
        content = await file.read()
        if len(content) > MAX_CV_BYTES:
            raise HTTPException(413, "CV file too large (max 5 MB)")
        if not content:
            raise HTTPException(422, "Empty file")
        try:
            document, deduplicated = ingest_cv(
                session, settings, user, file.filename or "cv.txt",
                file.content_type or "", content,
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc))
        job = enqueue_document_processing(session, SessionLocal, settings, document)
        session.refresh(document)
        return {
            "document_id": document.id, "filename": document.filename,
            "status": document.status, "deduplicated": deduplicated, "job": job,
            "skills": _student_skills_payload(session, user.id),
        }

    @app.get("/students/me/skills")
    def my_skills(user: User = Depends(require_role("student")), session=Depends(db)):
        embedding = latest_embedding(session, "student", str(user.id))
        return {
            "skills": _student_skills_payload(session, user.id),
            "embedding": (
                {"model": embedding.model, "dimensions": embedding.dimensions}
                if embedding else None
            ),
        }

    @app.get("/students/me/documents")
    def my_documents(user: User = Depends(require_role("student")), session=Depends(db)):
        docs = session.query(Document).filter_by(user_id=user.id).all()
        return {"documents": [
            {"id": d.id, "filename": d.filename, "status": d.status,
             "content_hash": d.content_hash} for d in docs
        ]}

    def _project_payload(project: Project) -> dict:
        return {
            "id": project.id, "company_id": project.company_id,
            "title": project.title, "description": project.description,
            "status": project.status, "duration_weeks": project.duration_weeks,
            "team_size_min": project.team_size_min, "team_size_max": project.team_size_max,
            "min_availability_hours_per_week": project.min_availability_hours_per_week,
            "requirements": [
                {"skill_id": r.skill_id,
                 "skill_name": ID_TO_NAME.get(r.skill_id, r.skill_id),
                 "required_proficiency": r.required_proficiency,
                 "weight": r.weight, "criticality": r.criticality}
                for r in project.requirements
            ],
        }

    @app.post("/projects", status_code=201)
    def create_project(
        body: ProjectIn, user: User = Depends(require_role("company")), session=Depends(db)
    ):
        project = Project(
            company_id=user.id, title=body.title.strip(), description=body.description,
            duration_weeks=body.duration_weeks, team_size_min=body.team_size_min,
            team_size_max=body.team_size_max,
            min_availability_hours_per_week=body.min_availability_hours_per_week,
        )
        session.add(project)
        session.flush()
        for req in body.requirements:
            session.add(ProjectRequirement(
                project_id=project.id, skill_id=req.skill_id,
                required_proficiency=req.required_proficiency,
                weight=req.weight, criticality=req.criticality,
            ))
        session.commit()
        session.refresh(project)
        return _project_payload(project)

    @app.get("/projects/mine")
    def my_projects(user: User = Depends(require_role("company")), session=Depends(db)):
        projects = session.query(Project).filter_by(company_id=user.id).all()
        return {"projects": [_project_payload(p) for p in projects]}

    def _owned_project(session, project_id: int, company: User) -> Project:
        project = session.get(Project, project_id)
        if project is None or project.company_id != company.id:
            raise HTTPException(404, "Project not found")
        return project

    @app.get("/projects/{project_id}")
    def get_project(project_id: int, user: User = Depends(require_user), session=Depends(db)):
        project = session.get(Project, project_id)
        if project is None:
            raise HTTPException(404, "Project not found")
        if user.role == "company" and project.company_id != user.id:
            raise HTTPException(404, "Project not found")
        return _project_payload(project)

    def _run_payload(run: MatchRun) -> dict:
        return {
            "match_run_id": run.id, "project_id": run.project_id,
            "engine_version": run.engine_version, "inputs_hash": run.inputs_hash,
            "ineligible": getattr(run, "_ineligible", []),
            "recommendations": [
                {"rank": r.rank, "student_id": r.student_id,
                 "final_score": r.final_score,
                 "retrieval_similarity": r.retrieval_similarity,
                 "explanation": r.explanation}
                for r in sorted(run.recommendations, key=lambda r: r.rank)
            ],
        }

    @app.post("/projects/{project_id}/match")
    def match_project(
        project_id: int, user: User = Depends(require_role("company")), session=Depends(db)
    ):
        project = _owned_project(session, project_id, user)
        return _run_payload(rank_students(session, settings, project, user.id))

    @app.get("/projects/{project_id}/recommendations")
    def project_recommendations(
        project_id: int, user: User = Depends(require_role("company")), session=Depends(db)
    ):
        project = _owned_project(session, project_id, user)
        run = (
            session.query(MatchRun).filter_by(project_id=project.id)
            .order_by(MatchRun.id.desc()).first()
        )
        if run is None:
            return {"match_run_id": None, "recommendations": []}
        return _run_payload(run)

    @app.post("/external/{source}/import")
    def external_import(source: str, user: User = Depends(require_user), session=Depends(db)):
        if source not in ("github", "linkedin_export"):
            raise HTTPException(404, "Unknown external source")
        profile = session.get(UserProfile, user.id)
        consent = bool(profile and profile.consent_external_ingestion)
        try:
            require_consent(ExternalIngestionRequest(user.id, source, consent))
        except ConsentRequiredError as exc:
            raise HTTPException(403, str(exc))
        raise HTTPException(
            501, f"{source} ingestion is scheduled after Milestone 1; consent recorded."
        )

    return app


app = create_app()
