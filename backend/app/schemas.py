"""Pydantic request/response schemas."""
from pydantic import BaseModel, EmailStr, Field, model_validator

from .taxonomy import normalize_skill

ROLES = ("student", "company", "faculty", "industry")


class RegisterIn(BaseModel):
    name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=6)
    role: str
    organisation: str = ""


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ExtractIn(BaseModel):
    text: str = Field(min_length=10)
    title: str = ""


class ProfileIn(BaseModel):
    headline: str = ""
    availability_hours_per_week: int | None = Field(default=None, ge=0, le=80)
    consent_external_ingestion: bool = False


class RequirementIn(BaseModel):
    skill: str  # canonical ID, name or alias — normalized server-side
    required_proficiency: int = Field(ge=1, le=100)
    weight: float = Field(gt=0, le=100)
    criticality: str = "Must-have"

    @property
    def skill_id(self) -> str | None:
        return normalize_skill(self.skill)


class ProjectIn(BaseModel):
    title: str = Field(min_length=4, max_length=160)
    description: str = Field(default="", max_length=5000)
    duration_weeks: int | None = Field(default=None, ge=1, le=52)
    team_size_min: int | None = Field(default=None, ge=1, le=20)
    team_size_max: int | None = Field(default=None, ge=1, le=20)
    min_availability_hours_per_week: int | None = Field(default=None, ge=0, le=80)
    requirements: list[RequirementIn] = Field(min_length=1)

    @model_validator(mode="after")
    def _validate(self):
        if (
            self.team_size_min is not None
            and self.team_size_max is not None
            and self.team_size_min > self.team_size_max
        ):
            raise ValueError("team_size_min must be <= team_size_max")
        ids = [r.skill_id for r in self.requirements]
        if any(sid is None for sid in ids):
            bad = [r.skill for r, sid in zip(self.requirements, ids) if sid is None]
            raise ValueError(f"Unknown skill(s), not in canonical taxonomy: {bad}")
        if len(set(ids)) != len(ids):
            raise ValueError("Duplicate skill in requirements")
        total = sum(r.weight for r in self.requirements)
        if abs(total - 100) > 0.01:
            raise ValueError(f"Requirement weights must sum to 100 (got {total})")
        for r in self.requirements:
            if r.criticality not in ("Must-have", "Nice-to-have"):
                raise ValueError("criticality must be Must-have or Nice-to-have")
        return self
