"""Mentor-project matching: separate engine, separate evaluation (ADR).

Interface only in Milestone 1 (student pipeline first). Scoring will weigh
technical expertise, domain experience, availability and mentorship
capacity deterministically — never raw vector similarity.
"""
from dataclasses import dataclass


@dataclass
class MentorCandidate:
    user_id: int
    expertise_skill_ids: list[str]
    domain_experience: str
    availability_hours_per_week: int | None
    mentorship_capacity: int


@dataclass
class MentorMatchResult:
    user_id: int
    final_score: float
    explanation: dict


class MentorMatchingEngine:
    engine_version = "mentor-deterministic-v0-interface"

    def rank(self, project_requirements, candidates: list[MentorCandidate]):
        raise NotImplementedError(
            "Mentor matching ships after the student CV pipeline milestone."
        )
