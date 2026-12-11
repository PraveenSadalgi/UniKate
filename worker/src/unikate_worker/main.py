"""Entrypoint for the UniKate AI Educational Video Generation Worker."""

import argparse
import asyncio
from pathlib import Path
from dotenv import load_dotenv

from unikate_worker import __version__
from unikate_worker.config import WorkerConfig
from unikate_worker.worker_runner import run_worker_loop


def main() -> None:
    parser = argparse.ArgumentParser(description="UniKate AI Educational Video Worker")
    parser.add_argument(
        "--once",
        action="store_true",
        help="Process at most one queued request and exit.",
    )
    args = parser.parse_args()

    root_env = Path(__file__).resolve().parents[3] / ".env.local"
    worker_env = Path(__file__).resolve().parents[2] / ".env"
    load_dotenv(root_env)
    load_dotenv(worker_env)

    cfg = WorkerConfig.from_env()
    print(
        f"UniKate video worker v{__version__} listening "
        f"(poll={cfg.poll_interval_seconds}s, ffmpeg={cfg.ffmpeg_bin})..."
    )
    asyncio.run(run_worker_loop(cfg, run_once=args.once))


if __name__ == "__main__":
    main()
