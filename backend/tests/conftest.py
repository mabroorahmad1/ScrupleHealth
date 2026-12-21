import os
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from mongomock_motor import AsyncMongoMockClient

os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault("JWT_SECRET_KEY", "ci-test-only-synthetic-jwt-secret-key-not-for-prod")

from app.core.database import get_database  # noqa: E402
from app.main import app  # noqa: E402

@pytest_asyncio.fixture
async def test_db():
    mock_client = AsyncMongoMockClient()
    db = mock_client["scruple_health_test"]
    yield db

@pytest_asyncio.fixture
async def client(test_db):
    app.dependency_overrides[get_database] = lambda: test_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()
