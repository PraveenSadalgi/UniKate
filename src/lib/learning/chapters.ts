export interface VideoChapterView {
  sceneNumber: number;
  heading: string;
  visualType: string;
  startSeconds: number;
  codeSnippet: string | null;
  pageReference: string | null;
}

interface RawStoryboardScene {
  scene_number?: unknown;
  visual_type?: unknown;
  heading?: unknown;
  narration_script?: unknown;
  code_snippet?: unknown;
  page_reference?: unknown;
}

/**
 * Estimates deterministic chapter seek timestamps across an MP4 duration
 * weighted by each scene's narration length.
 */
export function buildVideoChapters(
  storyboardJson: unknown,
  durationSeconds: number
): VideoChapterView[] {
  if (!Array.isArray(storyboardJson) || storyboardJson.length === 0) {
    return [];
  }

  const safeDuration = Math.max(1, Math.round(durationSeconds || 60));
  const rawScenes = storyboardJson.filter(
    (s): s is RawStoryboardScene => Boolean(s && typeof s === "object")
  );
  if (rawScenes.length === 0) return [];

  const weights = rawScenes.map((s) => {
    const narration =
      typeof s.narration_script === "string" ? s.narration_script.trim() : "";
    return Math.max(20, narration.length);
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cumulativeWeight = 0;
  return rawScenes.map((scene, index) => {
    const startSeconds =
      index === 0
        ? 0
        : Math.min(
            safeDuration - 1,
            Math.round((cumulativeWeight / totalWeight) * safeDuration)
          );
    cumulativeWeight += weights[index] ?? 20;

    return {
      sceneNumber:
        typeof scene.scene_number === "number" && Number.isFinite(scene.scene_number)
          ? scene.scene_number
          : index + 1,
      heading:
        typeof scene.heading === "string" && scene.heading.trim()
          ? scene.heading.trim()
          : `Scene ${index + 1}`,
      visualType:
        typeof scene.visual_type === "string" && scene.visual_type.trim()
          ? scene.visual_type.trim()
          : "concept",
      startSeconds,
      codeSnippet:
        typeof scene.code_snippet === "string" && scene.code_snippet.trim()
          ? scene.code_snippet
          : null,
      pageReference:
        typeof scene.page_reference === "string" && scene.page_reference.trim()
          ? scene.page_reference.trim()
          : null,
    };
  });
}

export function formatChapterTimestamp(totalSeconds: number): string {
  const clean = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clean / 60);
  const secs = clean % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
