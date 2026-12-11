"""Safe Jinja2 + Playwright headless Chromium educational slide renderer."""

from pathlib import Path
from jinja2 import Environment, FileSystemLoader, select_autoescape
from playwright.async_api import async_playwright

from unikate_worker.schemas import LessonScene

DEFAULT_TEMPLATE_DIR = Path(__file__).resolve().parents[2] / "templates"


def render_slide_html(
    *,
    lesson_title: str,
    scene: LessonScene,
    total_scenes: int,
    template_dir: Path = DEFAULT_TEMPLATE_DIR,
) -> str:
    """Render a controlled HTML slide using autoescaped Jinja2 templates."""
    env = Environment(
        loader=FileSystemLoader(str(template_dir)),
        autoescape=select_autoescape(["html", "xml"]),
    )
    template = env.get_template("slide.html")
    return template.render(
        lesson_title=lesson_title,
        scene=scene,
        total_scenes=total_scenes,
    )


async def capture_slides_png(
    *,
    lesson_title: str,
    scenes: list[LessonScene],
    output_dir: Path,
    template_dir: Path = DEFAULT_TEMPLATE_DIR,
) -> list[Path]:
    """Render each scene HTML in headless Chromium and capture 1280x720 PNG frames."""
    output_dir.mkdir(parents=True, exist_ok=True)
    rendered_paths: list[Path] = []
    total = len(scenes)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        try:
            page = await browser.new_page(viewport={"width": 1280, "height": 720})
            for idx, scene in enumerate(scenes, start=1):
                html = render_slide_html(
                    lesson_title=lesson_title,
                    scene=scene,
                    total_scenes=total,
                    template_dir=template_dir,
                )
                await page.set_content(html, wait_until="load")
                frame_path = output_dir / f"slide_{idx:02d}.png"
                await page.screenshot(path=str(frame_path), type="png")
                rendered_paths.append(frame_path)
        finally:
            await browser.close()

    return rendered_paths
