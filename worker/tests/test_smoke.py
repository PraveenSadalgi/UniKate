"""Smoke tests for Phase 1 worker initialization."""

import pytest

from unikate_worker import __version__
from unikate_worker.config import WorkerConfig


def test_version_is_defined() -> None:
    assert __version__ == "0.1.0"


def test_config_from_env_requires_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("NEXT_PUBLIC_SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    with pytest.raises(ValueError, match="Missing required worker environment variables"):
        WorkerConfig.from_env()


def test_config_from_env_loads_valid_values(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setenv("WORKER_POLL_INTERVAL_SECONDS", "10")

    cfg = WorkerConfig.from_env()
    assert cfg.supabase_url == "https://example.supabase.co"
    assert cfg.poll_interval_seconds == 10
    assert cfg.ffmpeg_bin == "ffmpeg"
    assert cfg.ffprobe_bin == "ffprobe"


def test_config_strips_rest_v1_suffix(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co/rest/v1/")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")

    cfg = WorkerConfig.from_env()
    assert cfg.supabase_url == "https://example.supabase.co"
