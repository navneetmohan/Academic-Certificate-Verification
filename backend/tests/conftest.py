import os
import tempfile
import pytest

# Use an isolated temporary SQLite DB for tests
_test_db_fd, _test_db_path = tempfile.mkstemp(suffix=".db")
os.close(_test_db_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path}"
os.environ["ENVIRONMENT"] = "test"
os.environ["JWT_SECRET"] = "test-jwt-secret-key-with-sufficient-length-2026"

from app.database.database import init_db
from app.core.rate_limit import rate_limiter


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    init_db()
    yield
    try:
        os.remove(_test_db_path)
    except OSError:
        pass


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    rate_limiter.reset()
    yield
