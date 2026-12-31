import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
# Offline deterministic providers for tests, regardless of local .env.
os.environ["EMBEDDING_PROVIDER"] = "local"
os.environ["LLM_PROVIDER"] = "keyword"
os.environ.pop("REDIS_URL", None)

from app.main import create_app  # noqa: E402


@pytest.fixture()
def client(tmp_path):
    app = create_app(f"sqlite:///{tmp_path}/test.db")
    with TestClient(app) as test_client:
        yield test_client


def register(client, email, role, name="Test User"):
    r = client.post("/auth/register", json={
        "name": name, "email": email, "password": "secret123", "role": role,
    })
    assert r.status_code == 201, r.text
    return r.json()["token"], r.json()["user"]


def auth(token):
    return {"Authorization": f"Bearer {token}"}
