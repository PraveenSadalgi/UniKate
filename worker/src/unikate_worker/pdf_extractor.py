"""PDF text extraction with page references using PyMuPDF."""

from dataclasses import dataclass
from pathlib import Path
import pymupdf


@dataclass(frozen=True)
class ExtractedPdfContent:
    text: str
    page_count: int
    truncated: bool


def extract_pdf_text(
    pdf_path: Path,
    max_chars: int = 24000,
    max_pages: int = 40,
) -> ExtractedPdfContent:
    """Extract text page-by-page with [Page N] anchors and bounded size."""
    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found at {pdf_path}")

    doc = pymupdf.open(str(pdf_path))
    try:
        total_pages = len(doc)
        if total_pages == 0:
            raise ValueError("Uploaded PDF contains zero pages.")

        chunks: list[str] = []
        current_len = 0
        truncated = total_pages > max_pages

        for idx in range(min(total_pages, max_pages)):
            page = doc[idx]
            page_text = page.get_text("text").strip()
            if not page_text:
                continue

            tagged = f"[Page {idx + 1}]\n{page_text}\n"
            if current_len + len(tagged) > max_chars:
                remaining = max_chars - current_len
                if remaining > 100:
                    chunks.append(tagged[:remaining])
                truncated = True
                break

            chunks.append(tagged)
            current_len += len(tagged)

        combined = "\n".join(chunks).strip()
        if not combined:
            raise ValueError(
                "No selectable text could be extracted from the uploaded PDF."
            )

        return ExtractedPdfContent(
            text=combined,
            page_count=total_pages,
            truncated=truncated,
        )
    finally:
        doc.close()
