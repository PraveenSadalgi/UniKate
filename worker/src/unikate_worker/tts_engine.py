"""Modular Text-to-Speech narration synthesis (Edge-TTS default adapter)."""

from abc import ABC, abstractmethod
from pathlib import Path
import edge_tts


class TTSProvider(ABC):
    """Abstract interface so commercial TTS providers can be substituted cleanly."""

    @abstractmethod
    async def synthesize_to_file(self, text: str, voice: str, output_path: Path) -> Path:
        """Synthesize narration text into an audio file at output_path."""


class EdgeTTSProvider(TTSProvider):
    """Edge-TTS narration synthesizer generating per-scene MP3 files."""

    async def synthesize_to_file(self, text: str, voice: str, output_path: Path) -> Path:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        communicate = edge_tts.Communicate(text=text, voice=voice)
        await communicate.save(str(output_path))
        if not output_path.exists() or output_path.stat().st_size == 0:
            raise RuntimeError(f"TTS produced an empty audio file: {output_path}")
        return output_path
