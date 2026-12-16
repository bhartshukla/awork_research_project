import os
import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ["APP_ENV"] = "test"
os.environ["FIREBASE_PROJECT_ID"] = ""
os.environ["FIREBASE_SERVICE_ACCOUNT_PATH"] = ""

from app.main import app  # noqa: E402
from app.repositories import store  # noqa: E402


@pytest.fixture(autouse=True)
def isolated_dev_store(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    test_store = tmp_path / "test_dev_store.json"
    monkeypatch.setattr(store, "_DEV_STORE_PATH", test_store)


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture()
def auth_headers_user1() -> dict:
    return {"Authorization": "Bearer dev-local:user-1:u1@awork.local:Researcher One"}


@pytest.fixture()
def auth_headers_user2() -> dict:
    return {"Authorization": "Bearer dev-local:user-2:u2@awork.local:Researcher Two"}

