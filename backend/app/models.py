"""SQLAlchemy models for the modular monolith (Milestone 1)."""
from datetime import datetime, timezone

from sqlalchemy import (
    JSON, Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .db import Base, VectorType


def _now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)  # student | company | faculty | industry
    organisation = Column(String, default="")
    created_at = Column(DateTime, default=_now)


class UserProfile(Base):
    __tablename__ = "user_profiles"
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    headline = Column(String, default="")
    availability_hours_per_week = Column(Integer, nullable=True)
    # Consent gate for any external profile ingestion (GitHub/LinkedIn).
    consent_external_ingestion = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime, default=_now, onupdate=_now)


class Skill(Base):
    """Canonical skill. `id` (stable slug) is the source of truth everywhere."""
    __tablename__ = "skills"
    id = Column(String, primary_key=True)
    name = Column(String, unique=True, nullable=False)
    category = Column(String, default="")
    aliases = Column(JSON, default=list)  # equivalent names -> this canonical ID


class SkillRelationship(Base):
    """from_skill supports to_skill. Types: prerequisite | related | equivalent."""
    __tablename__ = "skill_relationships"
    __table_args__ = (UniqueConstraint("from_skill_id", "to_skill_id", "relation_type"),)
    id = Column(Integer, primary_key=True)
    from_skill_id = Column(String, ForeignKey("skills.id"), nullable=False, index=True)
    to_skill_id = Column(String, ForeignKey("skills.id"), nullable=False, index=True)
    relation_type = Column(String, nullable=False)
    strength = Column(Float, default=0.3, nullable=False)
    rationale = Column(Text, default="")


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (UniqueConstraint("user_id", "content_hash"),)
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    filename = Column(String, nullable=False)
    content_type = Column(String, default="")
    content_hash = Column(String, nullable=False, index=True)  # sha256, idempotency key
    extracted_text = Column(Text, default="")
    status = Column(String, default="uploaded")  # uploaded | processed | failed
    error = Column(Text, default="")
    created_at = Column(DateTime, default=_now)
    processed_at = Column(DateTime, nullable=True)


class Evidence(Base):
    """One provenance-carrying observation of a skill."""
    __tablename__ = "evidence"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    skill_id = Column(String, ForeignKey("skills.id"), nullable=False, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"), nullable=True)
    source_type = Column(String, default="cv")  # cv | github | linkedin | self_reported
    evidence_kind = Column(String, default="mention")  # mention | project | role | course
    snippet = Column(Text, default="")
    span_start = Column(Integer, nullable=True)
    span_end = Column(Integer, nullable=True)
    extraction_method = Column(String, default="keyword")  # keyword | langchain-llm
    confidence = Column(Float, default=0.5)
    created_at = Column(DateTime, default=_now)


class StudentSkill(Base):
    """Evidence-assessed proficiency. Never claimed from mentions alone."""
    __tablename__ = "student_skills"
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    skill_id = Column(String, ForeignKey("skills.id"), primary_key=True)
    proficiency = Column(Integer, nullable=False)
    confidence = Column(Float, default=0.5)
    basis = Column(Text, default="")
    evidence_count = Column(Integer, default=0)
    updated_at = Column(DateTime, default=_now, onupdate=_now)
    skill = relationship("Skill")


class EmbeddingRecord(Base):
    __tablename__ = "embeddings"
    __table_args__ = (
        UniqueConstraint("entity_type", "entity_id", "model", "content_hash"),
    )
    id = Column(Integer, primary_key=True)
    entity_type = Column(String, nullable=False, index=True)  # student | project
    entity_id = Column(String, nullable=False, index=True)
    model = Column(String, nullable=False)
    dimensions = Column(Integer, nullable=False)
    content_hash = Column(String, nullable=False)
    vector = Column(VectorType(1536), nullable=False)
    created_at = Column(DateTime, default=_now)


class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True)
    company_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    status = Column(String, default="open")
    duration_weeks = Column(Integer, nullable=True)
    team_size_min = Column(Integer, nullable=True)
    team_size_max = Column(Integer, nullable=True)
    min_availability_hours_per_week = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=_now)
    requirements = relationship("ProjectRequirement", cascade="all, delete-orphan")


class ProjectRequirement(Base):
    __tablename__ = "project_requirements"
    project_id = Column(Integer, ForeignKey("projects.id"), primary_key=True)
    skill_id = Column(String, ForeignKey("skills.id"), primary_key=True)
    required_proficiency = Column(Integer, nullable=False)
    weight = Column(Float, nullable=False)
    criticality = Column(String, default="Must-have")
    skill = relationship("Skill")


class MatchRun(Base):
    """Audit row for one deterministic ranking run."""
    __tablename__ = "match_runs"
    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    engine_version = Column(String, nullable=False)
    inputs_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=_now)
    recommendations = relationship("Recommendation", cascade="all, delete-orphan")


class Recommendation(Base):
    __tablename__ = "recommendations"
    id = Column(Integer, primary_key=True)
    match_run_id = Column(Integer, ForeignKey("match_runs.id"), nullable=False, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    rank = Column(Integer, nullable=False)
    final_score = Column(Float, nullable=False)  # deterministic score, never raw similarity
    retrieval_similarity = Column(Float, nullable=True)  # shown separately, retrieval only
    explanation = Column(JSON, default=dict)


class JobRecord(Base):
    """Idempotent background-job ledger (RQ when Redis set, inline otherwise)."""
    __tablename__ = "job_records"
    id = Column(Integer, primary_key=True)
    idempotency_key = Column(String, unique=True, nullable=False, index=True)
    kind = Column(String, nullable=False)
    status = Column(String, default="pending")  # pending | running | done | failed
    payload = Column(JSON, default=dict)
    result = Column(JSON, default=dict)
    attempts = Column(Integer, default=0)
    created_at = Column(DateTime, default=_now)
    updated_at = Column(DateTime, default=_now, onupdate=_now)
