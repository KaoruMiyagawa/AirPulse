from datetime import timedelta

import pytest

from backend.config import Settings, business_date


@pytest.fixture
def settings(tmp_path):
    return Settings(_env_file=None, provider_mode="mock", database_path=tmp_path / "test.sqlite3", scheduler_enabled=False)


@pytest.fixture
def flight():
    return {"origin": "PVG", "destination": "PEK", "date": (business_date() + timedelta(days=14)).isoformat()}
