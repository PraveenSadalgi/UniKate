"""Configuration loader for the UniKate video generation worker."""

from dataclasses import dataclass
import os
import re


@dataclass(frozen=True)
class WorkerConfig:
    """Validated runtime configuration for the video worker."""

    supabase_url: str
    supabase_service_role_key: str
    gemini_api_key: str
    poll_interval_seconds: int = 5
    ffmpeg_bin: str = "ffmpeg"
    ffprobe_bin: str = "ffprobe"

    @classmethod
    def from_env(cls) -> "WorkerConfig":
        """Load worker configuration from environment variables."""
        raw_url = (
            os.environ.get("SUPABASE_URL", "").strip()
            or os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "").strip()
        )
        supabase_url = re.sub(r"/rest/v1/?$", "", raw_url).rstrip("/")
        service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
        gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
        poll_raw = os.environ.get("WORKER_POLL_INTERVAL_SECONDS", "5").strip()

        missing = [
            name
            for name, val in (
                ("SUPABASE_URL", supabase_url),
                ("SUPABASE_SERVICE_ROLE_KEY", service_key),
                ("GEMINI_API_KEY", gemini_key),
            )
            if not val
        ]
        if missing:
            raise ValueError(
                f"Missing required worker environment variables: {', '.join(missing)}"
            )

        poll_interval = int(poll_raw)
        if poll_interval < 1:
            raise ValueError("WORKER_POLL_INTERVAL_SECONDS must be at least 1")

        return cls(
            supabase_url=supabase_url,
            supabase_service_role_key=service_key,
            gemini_api_key=gemini_key,
            poll_interval_seconds=poll_interval,
            ffmpeg_bin=os.environ.get("FFMPEG_PATH", "ffmpeg").strip() or "ffmpeg",
            ffprobe_bin=os.environ.get("FFPROBE_PATH", "ffprobe").strip() or "ffprobe",
        )
