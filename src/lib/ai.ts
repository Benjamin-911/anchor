import { parseSyllabusLocally } from "./logic";

/**
 * Client-side calls to the one AI endpoint.
 *
 * Every job here has a deterministic fallback. If the route is missing a key,
 * rate limited, slow or broken, the learner gets local behaviour — never a dead
 * end and never a spinner that never ends.
 */

export type ParseSource = "ai" | "local";

export interface ParseResult {
  topics: string[];
  source: ParseSource;
}

/** A failed call to the AI route, with the HTTP status the route returned. */
export class AIError extends Error {
  constructor(readonly status: number) {
    super(`ai ${status}`);
    this.name = "AIError";
  }
}

interface AIResponse {
  topics?: string[];
}

const TIMEOUT_MS = 25_000;

async function postAI(payload: unknown, timeoutMs = TIMEOUT_MS): Promise<AIResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) throw new AIError(response.status);
    return (await response.json()) as AIResponse;
  } finally {
    clearTimeout(timer);
  }
}

function usable(topics: string[] | undefined): string[] {
  if (!topics) return [];
  return topics.map((t) => t.trim()).filter(Boolean).slice(0, 200);
}

/**
 * Parses pasted syllabus text. Tries AI first (it handles messy prose), then
 * falls back to the local line parser. The caller never has to care which ran,
 * except for the small "read locally" note in the UI.
 */
export async function parseSyllabusText(text: string): Promise<ParseResult> {
  try {
    const result = usable((await postAI({ task: "parse", text })).topics);
    if (result.length > 0) return { topics: result, source: "ai" };
  } catch {
    // Fall through: this is the normal path when AI is off or unconfigured.
  }
  return { topics: parseSyllabusLocally(text), source: "local" };
}

/**
 * Parses a photo of a syllabus. There is no local OCR fallback, so a failure
 * has to be reported honestly and the learner pointed at pasting the text.
 */
export async function parseSyllabusPhoto(dataUrl: string): Promise<ParseResult> {
  const result = usable((await postAI({ task: "parse", image: dataUrl }, 35_000)).topics);
  if (result.length === 0) throw new Error("no topics read");
  return { topics: result, source: "ai" };
}
