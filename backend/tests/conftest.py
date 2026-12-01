import os
import tempfile

# Must be set before the app is imported.
os.environ["MODULAB_JWT_SECRET"] = "test-secret-" + "x" * 48
os.environ["MODULAB_ENV"] = "development"
os.environ["MODULAB_DEV_PRINT_RESET_LINKS"] = "false"
os.environ["MODULAB_DB"] = os.path.join(tempfile.mkdtemp(), "bootstrap.sqlite3")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import ratelimit  # noqa: E402
from app.config import reset_settings_cache  # noqa: E402
from app.db import users as users_repo  # noqa: E402
from app.db.database import init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.security import hash_password  # noqa: E402

PASSWORD = "Str0ngPassw0rd!x"


@pytest.fixture(autouse=True)
def fresh_db(tmp_path, monkeypatch):
    monkeypatch.setenv("MODULAB_DB", str(tmp_path / "test.sqlite3"))
    reset_settings_cache()
    init_db()
    ratelimit.reset_all()
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def register(client, email, name="Test User", password=PASSWORD):
    return client.post("/api/auth/register", json={
        "full_name": name, "email": email, "password": password, "confirm_password": password})


def login(client, email, password=PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def make_user(email, role="student", name="Seed User", password=PASSWORD):
    return users_repo.create_user(email, name, hash_password(password), role=role)


def token_for(client, email, password=PASSWORD):
    r = login(client, email, password)
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def student(client):
    make_user("student@example.com", "student")
    return auth(token_for(client, "student@example.com"))


@pytest.fixture
def instructor(client):
    make_user("teacher@example.com", "instructor")
    return auth(token_for(client, "teacher@example.com"))


@pytest.fixture
def admin(client):
    make_user("boss@example.com", "admin")
    return auth(token_for(client, "boss@example.com"))
