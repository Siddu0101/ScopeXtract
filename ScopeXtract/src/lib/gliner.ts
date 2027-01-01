export interface GlinerSpan {
  text: string;
  label: string;
  start: number;
  end: number;
  score: number;
}

const DEFAULT_LABELS = [
  "feature",
  "exclusion",
  "tentative_feature",
  "budget",
  "deadline",
  "platform",
];

export async function extractWithGliner(
  text: string,
  labels: string[] = DEFAULT_LABELS
): Promise<GlinerSpan[] | null> {
  const url = process.env.GLINER_API_URL;
  if (!url) return null;

  const timeoutMs = Number(process.env.GLINER_TIMEOUT_MS ?? 3000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, labels, threshold: 0.4 }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { entities?: GlinerSpan[] };
    return Array.isArray(data.entities) ? data.entities : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
