"""Milestone 1: CV -> evidence -> normalize -> embed -> requirements -> rank."""
import io

from conftest import auth, register

STRONG_CV = """Alex Sharma
Computer Engineering student
Projects
Built a computer vision project in Python using OpenCV for defect detection on camera feeds.
Developed a FastAPI backend with REST APIs and PostgreSQL SQL database for 2 years.
Machine learning project: classification model with scikit-learn in Python.
Skills
React, TypeScript
"""

MENTION_CV = """Blair Verma
Skills
Python, Machine Learning, Computer Vision, OpenCV, FastAPI, SQL, React
Interested in technology and teamwork and learning new tools every semester.
"""


def upload(client, token, text=STRONG_CV, filename="cv.txt"):
    return client.post(
        "/students/me/cv", headers=auth(token),
        files={"file": (filename, io.BytesIO(text.encode()), "text/plain")},
    )


def make_project(client, token, title="Vision Inspection Platform"):
    r = client.post("/projects", headers=auth(token), json={
        "title": title,
        "description": "Camera based defect inspection for factory lines.",
        "duration_weeks": 12, "team_size_min": 3, "team_size_max": 4,
        "requirements": [
            {"skill": "Python", "required_proficiency": 70, "weight": 40, "criticality": "Must-have"},
            {"skill": "sk-cv", "required_proficiency": 70, "weight": 40, "criticality": "Must-have"},
            {"skill": "React", "required_proficiency": 60, "weight": 20, "criticality": "Nice-to-have"},
        ],
    })
    assert r.status_code == 201, r.text
    return r.json()


def test_full_pipeline_upload_to_ranked_explanation(client):
    student_token, student = register(client, "alex@example.com", "student", "Alex Sharma")
    company_token, _ = register(client, "hr@acme.example.com", "company", "Acme HR")

    up = upload(client, student_token)
    assert up.status_code == 201, up.text
    body = up.json()
    assert body["status"] == "processed"
    assert body["job"]["mode"] == "inline"
    skill_ids = {s["skill_id"] for s in body["skills"]}
    assert {"sk-python", "sk-cv", "sk-opencv", "sk-fastapi"} <= skill_ids

    skills = client.get("/students/me/skills", headers=auth(student_token)).json()
    assert skills["embedding"]["model"] == "local-hash-v1"
    assert skills["embedding"]["dimensions"] == 1536
    python = next(s for s in skills["skills"] if s["skill_id"] == "sk-python")
    assert python["evidence"], "provenance evidence required"
    assert python["evidence"][0]["snippet"]
    assert python["evidence"][0]["document_id"] == body["document_id"]

    project = make_project(client, company_token)
    assert {r["skill_id"] for r in project["requirements"]} == {"sk-python", "sk-cv", "sk-react"}

    match = client.post(f"/projects/{project['id']}/match", headers=auth(company_token))
    assert match.status_code == 200, match.text
    result = match.json()
    assert result["engine_version"] == "deterministic-v1"
    assert result["inputs_hash"]
    recs = result["recommendations"]
    assert len(recs) == 1
    rec = recs[0]
    assert rec["student_id"] == student["id"]
    assert rec["rank"] == 1
    assert rec["final_score"] > 50
    explanation = rec["explanation"]
    assert explanation["retrieval_note"]
    contributions = sum(s["contribution_points"] for s in explanation["skills"])
    assert abs(contributions - rec["final_score"]) < 0.6
    assert all("evidence_ids" in s for s in explanation["skills"])

    again = client.get(f"/projects/{project['id']}/recommendations", headers=auth(company_token))
    assert again.json()["match_run_id"] == result["match_run_id"]


def test_mention_only_proficiency_is_capped(client):
    token, _ = register(client, "blair@example.com", "student", "Blair Verma")
    up = upload(client, token, MENTION_CV)
    assert up.status_code == 201, up.text
    for skill in up.json()["skills"]:
        assert skill["proficiency"] <= 45, skill
        assert "capped" in skill["basis"]


def test_idempotent_reupload_and_job_rerun(client):
    token, _ = register(client, "alex@example.com", "student")
    first = upload(client, token).json()
    second = upload(client, token).json()
    assert second["deduplicated"] is True
    assert second["document_id"] == first["document_id"]
    docs = client.get("/students/me/documents", headers=auth(token)).json()["documents"]
    assert len(docs) == 1
    skills_first = client.get("/students/me/skills", headers=auth(token)).json()["skills"]
    assert skills_first  # evidence not duplicated into runaway proficiency
    assert all(s["proficiency"] <= 90 for s in skills_first)


def test_company_isolation_negative(client):
    owner_token, _ = register(client, "owner@acme.example.com", "company")
    other_token, _ = register(client, "spy@rival.example.com", "company")
    project = make_project(client, owner_token)
    for method, path in [
        ("GET", f"/projects/{project['id']}"),
        ("POST", f"/projects/{project['id']}/match"),
        ("GET", f"/projects/{project['id']}/recommendations"),
    ]:
        r = client.request(method, path, headers=auth(other_token))
        assert r.status_code == 404, (method, path, r.text)
    mine = client.get("/projects/mine", headers=auth(other_token)).json()
    assert mine["projects"] == []


def test_role_guards_and_auth(client):
    student_token, _ = register(client, "s@example.com", "student")
    company_token, _ = register(client, "c@example.com", "company")
    assert client.post("/projects", headers=auth(student_token), json={
        "title": "Nope Project", "requirements": [
            {"skill": "Python", "required_proficiency": 50, "weight": 100}],
    }).status_code == 403
    assert upload(client, company_token).status_code == 403
    assert client.get("/students/me/skills").status_code == 401
    assert client.get("/auth/me", headers=auth("garbage")).status_code == 401


def test_project_requirement_validation(client):
    token, _ = register(client, "c@example.com", "company")
    bad_weights = client.post("/projects", headers=auth(token), json={
        "title": "Bad Weights", "requirements": [
            {"skill": "Python", "required_proficiency": 50, "weight": 60}],
    })
    assert bad_weights.status_code == 422
    unknown = client.post("/projects", headers=auth(token), json={
        "title": "Unknown Skill", "requirements": [
            {"skill": "Underwater Basket Weaving", "required_proficiency": 50, "weight": 100}],
    })
    assert unknown.status_code == 422


def test_vector_similarity_is_not_final_score(client):
    """Mention-stuffed CV may retrieve similarly; deterministic score decides."""
    strong_token, strong = register(client, "strong@example.com", "student", "Strong")
    mention_token, mention = register(client, "mention@example.com", "student", "Mention")
    company_token, _ = register(client, "hr@example.com", "company")
    assert upload(client, strong_token, STRONG_CV).status_code == 201
    assert upload(client, mention_token, MENTION_CV).status_code == 201
    project = make_project(client, company_token)
    recs = client.post(
        f"/projects/{project['id']}/match", headers=auth(company_token)
    ).json()["recommendations"]
    assert [r["student_id"] for r in recs] == [strong["id"], mention["id"]]
    assert recs[0]["final_score"] > recs[1]["final_score"]
    # Final score equals deterministic explanation, whatever similarity says.
    for rec in recs:
        assert rec["final_score"] == rec["explanation"]["final_score"]


def test_pdf_and_docx_parsing(client):
    import docx
    import pymupdf

    token, _ = register(client, "docs@example.com", "student")
    pdf = pymupdf.open()
    page = pdf.new_page()
    page.insert_text((72, 72), "Projects\nBuilt Python FastAPI services with SQL databases.")
    pdf_bytes = pdf.tobytes()
    r = client.post("/students/me/cv", headers=auth(token), files={
        "file": ("cv.pdf", io.BytesIO(pdf_bytes), "application/pdf")})
    assert r.status_code == 201, r.text
    assert any(s["skill_id"] == "sk-python" for s in r.json()["skills"])

    document = docx.Document()
    document.add_paragraph("Projects")
    document.add_paragraph("Developed React TypeScript dashboard project.")
    buffer = io.BytesIO()
    document.save(buffer)
    r = client.post("/students/me/cv", headers=auth(token), files={
        "file": ("cv.docx", io.BytesIO(buffer.getvalue()),
                 "application/vnd.openxmlformats-officedocument.wordprocessingml.document")})
    assert r.status_code == 201, r.text
    assert any(s["skill_id"] == "sk-react" for s in r.json()["skills"])


def test_taxonomy_relationships_and_alias_normalization(client):
    data = client.get("/taxonomy/skills").json()
    assert len(data["skills"]) == 26
    types = {r["relation_type"] for r in data["relationships"]}
    assert {"prerequisite", "related"} <= types
    python = next(s for s in data["skills"] if s["id"] == "sk-python")
    assert "pandas" in python["aliases"]


def test_external_ingestion_requires_consent(client):
    token, _ = register(client, "ext@example.com", "student")
    assert client.post("/external/github/import", headers=auth(token)).status_code == 403
    client.put("/profiles/me", headers=auth(token), json={
        "headline": "", "availability_hours_per_week": 10,
        "consent_external_ingestion": True,
    })
    assert client.post("/external/github/import", headers=auth(token)).status_code == 501


def test_availability_constraint_excludes_with_reason(client):
    student_token, _ = register(client, "busy@example.com", "student")
    company_token, _ = register(client, "hr@example.com", "company")
    upload(client, student_token)
    client.put("/profiles/me", headers=auth(student_token), json={
        "headline": "", "availability_hours_per_week": 2,
        "consent_external_ingestion": False,
    })
    r = client.post("/projects", headers=auth(company_token), json={
        "title": "High Availability Project",
        "min_availability_hours_per_week": 10,
        "requirements": [
            {"skill": "Python", "required_proficiency": 50, "weight": 100}],
    })
    project = r.json()
    result = client.post(
        f"/projects/{project['id']}/match", headers=auth(company_token)).json()
    assert result["recommendations"] == []
    assert result["ineligible"] and "Availability" in result["ineligible"][0]["reason"]
