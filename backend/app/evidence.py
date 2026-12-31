"""Document parsing + evidence-based proficiency assessment.

Proficiency is an evidence-weighted estimate with an explicit basis.
Mention-only evidence is capped low: a CV listing a skill is not proof of
proficiency (ADR non-negotiable).
"""
import io
import re

MENTION_ONLY_CAP = 45
_KIND_BASE = {"mention": 40, "course": 55, "project": 65, "role": 70}
_KIND_CONFIDENCE = {"mention": 0.4, "course": 0.6, "project": 0.75, "role": 0.8}


def parse_document(filename: str, content: bytes) -> str:
    """PDF (PyMuPDF), DOCX (python-docx) or plain text -> extracted text."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        import pymupdf

        with pymupdf.open(stream=content, filetype="pdf") as doc:
            return "\n".join(page.get_text() for page in doc).strip()
    if lower.endswith(".docx"):
        import docx

        document = docx.Document(io.BytesIO(content))
        parts = [p.text for p in document.paragraphs]
        for table in document.tables:
            for row in table.rows:
                parts.append(" | ".join(cell.text for cell in row.cells))
        return "\n".join(p for p in parts if p.strip()).strip()
    if lower.endswith((".txt", ".md")):
        return content.decode("utf-8", errors="replace").strip()
    raise ValueError("Unsupported file type. Upload a PDF, DOCX or TXT CV.")


def _duration_bonus(snippets: list[str]) -> int:
    bonus = 0
    for snippet in snippets:
        for m in re.finditer(r"(\d+(?:\.\d+)?)\+?\s*(years?|yrs?|months?)", snippet.lower()):
            amount = float(m.group(1))
            years = amount if m.group(2).startswith("y") else amount / 12
            bonus = max(bonus, min(10, int(years * 4)))
    return bonus


def assess_proficiency(evidence_items) -> tuple[int, float, str]:
    """evidence_items: objects/dicts with evidence_kind, snippet, confidence.

    Returns (proficiency 0-100, confidence 0-1, basis text).
    """
    items = list(evidence_items)
    if not items:
        return 0, 0.0, "No evidence."
    kinds = [getattr(i, "evidence_kind", None) or i["evidence_kind"] for i in items]
    snippets = [getattr(i, "snippet", "") or i.get("snippet", "") for i in items]
    best_kind = max(kinds, key=lambda k: _KIND_BASE.get(k, 40))
    score = _KIND_BASE.get(best_kind, 40)
    score += min(10, 3 * (len(items) - 1))  # corroboration
    score += _duration_bonus(snippets)
    if all(k == "mention" for k in kinds):
        score = min(score, MENTION_ONLY_CAP)
        basis = (
            f"Mention-only evidence ({len(items)} mention(s)); proficiency capped at "
            f"{MENTION_ONLY_CAP} because a CV listing a skill does not prove proficiency."
        )
    else:
        basis = (
            f"Strongest evidence: {best_kind}; {len(items)} evidence item(s) "
            f"({', '.join(sorted(set(kinds)))}), duration/corroboration included."
        )
    score = max(0, min(90, score))
    confidence = round(
        min(0.95, _KIND_CONFIDENCE.get(best_kind, 0.4) + 0.05 * (len(items) - 1)), 2
    )
    return score, confidence, basis
