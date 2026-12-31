"""Canonical skill taxonomy: stable IDs, aliases (equivalent), relationships.

Seeded from the frontend's 26 canonical skills (src/data/demoSkills.ts) so
frontend and backend agree. Relationships map the frontend partial-credit
graph to `prerequisite` edges (supporting skill -> required skill); a small
set of symmetric `related` edges is recorded for explanation/retrieval but
does NOT change the deterministic scoring formula.
"""
from .models import Skill, SkillRelationship

# id, name, category, aliases/keywords (equivalent surface forms)
SKILL_SEED = [
    ("sk-python", "Python", "Programming", ["python", "pandas", "numpy", "scikit-learn", "scikit"]),
    ("sk-ts", "TypeScript", "Programming", ["typescript"]),
    ("sk-js", "JavaScript", "Programming", ["javascript", "node.js", "nodejs", "express"]),
    ("sk-cpp", "Embedded C", "Hardware & IoT", ["embedded c", "embedded", "microcontroller", "arduino", "esp32", "firmware"]),
    ("sk-ml", "Machine Learning", "AI / ML", ["machine learning", "classification", "regression", "clustering"]),
    ("sk-dl", "Deep Learning", "AI / ML", ["deep learning", "cnn", "transformer", "tensorflow"]),
    ("sk-nn", "Neural Networks", "AI / ML", ["neural network", "neural networks", "ann"]),
    ("sk-cv", "Computer Vision", "AI / ML", ["computer vision", "object detection", "visual inspection"]),
    ("sk-opencv", "OpenCV", "AI / ML", ["opencv", "image segmentation", "contour"]),
    ("sk-imgproc", "Image Processing", "AI / ML", ["image processing", "frame processing"]),
    ("sk-pytorch", "PyTorch", "AI / ML", ["pytorch"]),
    ("sk-nlp", "NLP", "AI / ML", ["nlp", "natural language processing", "sentiment analysis", "chatbot"]),
    ("sk-sql", "SQL", "Data", ["sql", "postgresql", "postgres", "mysql", "relational database"]),
    ("sk-da", "Data Analysis", "Data", ["data analysis", "analytics", "eda", "kpi", "metrics"]),
    ("sk-tsf", "Time Series Forecasting", "Data", ["time series", "forecasting", "arima", "load prediction"]),
    ("sk-stats", "Statistics", "Data", ["statistics", "statistical", "probability", "hypothesis testing"]),
    ("sk-etl", "Data Engineering", "Data", ["data engineering", "etl", "data pipeline", "warehouse"]),
    ("sk-viz", "BI & Dashboards", "Data", ["bi & dashboards", "power bi", "tableau", "dashboarding"]),
    ("sk-react", "React", "Systems & Web", ["react", "react.js", "reactjs"]),
    ("sk-api", "REST APIs", "Systems & Web", ["rest api", "rest apis", "restful"]),
    ("sk-fastapi", "FastAPI", "Systems & Web", ["fastapi"]),
    ("sk-iot", "IoT Telemetry", "Hardware & IoT", ["iot telemetry", "iot", "mqtt", "sensor telemetry", "smart meter"]),
    ("sk-edge", "Edge Inference", "Hardware & IoT", ["edge inference", "edge ai", "on-device inference", "tflite"]),
    ("sk-ros", "Industrial Robotics", "Hardware & IoT", ["industrial robotics", "robotics", "ros"]),
    ("sk-a11y", "Accessibility UX", "Systems & Web", ["accessibility ux", "accessibility", "wcag", "screen reader", "assistive"]),
    ("sk-speech", "Speech Processing", "AI / ML", ["speech processing", "speech recognition", "asr", "transcription", "audio processing"]),
]

NAME_TO_ID = {name.lower(): sid for sid, name, _, _ in SKILL_SEED}
ID_TO_NAME = {sid: name for sid, name, _, _ in SKILL_SEED}
ALIAS_TO_ID = {}
for _sid, _name, _cat, _aliases in SKILL_SEED:
    ALIAS_TO_ID[_name.lower()] = _sid
    ALIAS_TO_ID[_sid.lower()] = _sid
    for _a in _aliases:
        ALIAS_TO_ID[_a.lower()] = _sid

# Frontend SKILL_RELATIONS: required skill -> foundational supporting skills.
# Stored as prerequisite edges supporting -> required, strength = partial credit.
PREREQUISITE_GRAPH = {
    "Deep Learning": ["Neural Networks"],
    "Computer Vision": ["Image Processing", "Deep Learning"],
    "OpenCV": ["Image Processing", "Computer Vision"],
    "PyTorch": ["Deep Learning", "Neural Networks"],
    "Time Series Forecasting": ["Data Analysis", "Machine Learning", "Statistics"],
    "Machine Learning": ["Statistics", "Data Analysis"],
    "Data Engineering": ["SQL", "Data Analysis"],
    "BI & Dashboards": ["Data Analysis", "SQL"],
    "Edge Inference": ["Embedded C", "IoT Telemetry", "Deep Learning"],
    "IoT Telemetry": ["Embedded C", "Python"],
    "FastAPI": ["Python", "REST APIs"],
    "React": ["TypeScript", "JavaScript"],
    "Speech Processing": ["Deep Learning", "NLP"],
    "NLP": ["Deep Learning", "Machine Learning"],
    "Industrial Robotics": ["Embedded C", "Computer Vision"],
}

# Symmetric related edges (explanation/retrieval only, no scoring change).
RELATED_PAIRS = [
    ("Python", "FastAPI"), ("Python", "Machine Learning"),
    ("TypeScript", "JavaScript"), ("SQL", "Data Analysis"),
    ("Computer Vision", "OpenCV"), ("Deep Learning", "PyTorch"),
]


def normalize_skill(value: str) -> str | None:
    """Any surface form (name, alias, ID) -> canonical skill ID, or None."""
    if not value:
        return None
    return ALIAS_TO_ID.get(value.strip().lower())


def seed_taxonomy(session) -> None:
    """Idempotent taxonomy seed."""
    for sid, name, category, aliases in SKILL_SEED:
        if not session.get(Skill, sid):
            session.add(Skill(id=sid, name=name, category=category, aliases=aliases))
    session.flush()
    existing = {
        (r.from_skill_id, r.to_skill_id, r.relation_type)
        for r in session.query(SkillRelationship).all()
    }
    for required, supporters in PREREQUISITE_GRAPH.items():
        for supporter in supporters:
            key = (NAME_TO_ID[supporter.lower()], NAME_TO_ID[required.lower()], "prerequisite")
            if key not in existing:
                session.add(SkillRelationship(
                    from_skill_id=key[0], to_skill_id=key[1],
                    relation_type="prerequisite", strength=0.3,
                    rationale=f"{supporter} provides foundational exposure for {required}.",
                ))
    for a, b in RELATED_PAIRS:
        for src, dst in ((a, b), (b, a)):
            key = (NAME_TO_ID[src.lower()], NAME_TO_ID[dst.lower()], "related")
            if key not in existing:
                session.add(SkillRelationship(
                    from_skill_id=key[0], to_skill_id=key[1],
                    relation_type="related", strength=0.5,
                    rationale=f"{src} and {dst} are commonly used together.",
                ))
    session.commit()
