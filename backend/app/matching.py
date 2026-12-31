"""Deterministic student-project matching engine (server port of frontend).

Formula preserved from src/utils/skillMatching.ts:
  score = 100 * sum(weight * satisfaction) / sum(weights)
  satisfaction: direct match 1.0, proficiency gap ratio, flat 0.30 when a
  prerequisite (foundational) skill is present at >=50, else 0.
Raw vector similarity is NEVER an input here; it is retrieval-only.
"""
from dataclasses import dataclass, field

ENGINE_VERSION = "deterministic-v1"
PARTIAL_CREDIT = 0.30
MIN_SUPPORTING_PROFICIENCY = 50


@dataclass
class Requirement:
    skill_id: str
    skill_name: str
    required_proficiency: int
    weight: float
    criticality: str = "Must-have"


@dataclass
class StudentSkillInput:
    skill_id: str
    skill_name: str
    proficiency: int
    evidence_ids: list[int] = field(default_factory=list)
    basis: str = ""


def score_student(
    requirements: list[Requirement],
    student_skills: dict[str, StudentSkillInput],
    prerequisite_map: dict[str, list[tuple[str, str, float]]],
) -> dict:
    """prerequisite_map: required skill_id -> [(supporting_id, name, strength)]."""
    total_weight = sum(r.weight for r in requirements) or 1.0
    rows = []
    weighted_sum = 0.0
    critical_missing = []
    counts = {"Direct Match": 0, "Proficiency Gap": 0, "Partially Available": 0, "Missing": 0}

    for req in requirements:
        direct = student_skills.get(req.skill_id)
        supporting = None
        relationship = None
        evidence_ids: list[int] = []
        if direct and direct.proficiency >= req.required_proficiency:
            classification, satisfaction = "Direct Match", 1.0
            evidence_ids = direct.evidence_ids
            explanation = (
                f"Direct match: evidence-assessed {direct.proficiency}/100 meets "
                f"{req.required_proficiency}/100 target; full weight earned."
            )
        elif direct and direct.proficiency > 0:
            classification = "Proficiency Gap"
            satisfaction = direct.proficiency / req.required_proficiency
            evidence_ids = direct.evidence_ids
            explanation = (
                f"Proficiency gap: {direct.proficiency}/100 vs {req.required_proficiency}/100 "
                f"target earns {round(satisfaction * 100)}% of weight."
            )
        else:
            for sup_id, sup_name, strength in prerequisite_map.get(req.skill_id, []):
                sup = student_skills.get(sup_id)
                if sup and sup.proficiency >= MIN_SUPPORTING_PROFICIENCY:
                    supporting = sup
                    relationship = {
                        "type": "prerequisite", "from_skill_id": sup_id,
                        "from_skill_name": sup_name, "to_skill_id": req.skill_id,
                        "strength": strength,
                    }
                    break
            if supporting:
                classification, satisfaction = "Partially Available", PARTIAL_CREDIT
                evidence_ids = supporting.evidence_ids
                explanation = (
                    f"Partial credit: no direct {req.skill_name}; prerequisite "
                    f"{supporting.skill_name} ({supporting.proficiency}/100) gives flat "
                    f"{int(PARTIAL_CREDIT * 100)}% of weight."
                )
            else:
                classification, satisfaction = "Missing", 0.0
                explanation = f"Missing: no direct or prerequisite evidence for {req.skill_name}."
                if req.criticality == "Must-have" or req.weight >= 15:
                    critical_missing.append(req.skill_name)
        counts[classification] += 1
        weighted_sum += req.weight * satisfaction
        rows.append({
            "skill_id": req.skill_id,
            "skill_name": req.skill_name,
            "required_proficiency": req.required_proficiency,
            "student_proficiency": direct.proficiency if direct else None,
            "weight": req.weight,
            "criticality": req.criticality,
            "classification": classification,
            "satisfaction": round(satisfaction, 4),
            "contribution_points": round(100 * req.weight * satisfaction / total_weight, 1),
            "max_contribution_points": round(100 * req.weight / total_weight, 1),
            "is_critical_missing": req.skill_name in critical_missing,
            "supporting_skill": supporting.skill_name if supporting else None,
            "relationship_used": relationship,
            "evidence_ids": evidence_ids,
            "proficiency_basis": direct.basis if direct else None,
            "explanation": explanation,
        })

    return {
        "final_score": round(100 * weighted_sum / total_weight, 1),
        "engine_version": ENGINE_VERSION,
        "formula": "100 * sum(weight * satisfaction) / sum(weights); direct=1.0, gap=ratio, prerequisite partial=0.30, missing=0",
        "counts": counts,
        "critical_missing_skills": critical_missing,
        "skills": rows,
    }
