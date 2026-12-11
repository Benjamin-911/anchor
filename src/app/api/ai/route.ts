import { NextResponse } from "next/server";

/**
 * The only server route in Anchor, and it does three jobs:
 *   1. parse  — syllabus text or photo -> ordered topic list
 *   2. match  — drift note -> topic ids the learner actually touched
 *   3. recap  — saved sessions -> 2-3 line "where was I?"
 *
 * Design rules:
 * - The key never reaches the browser.
 * - Nothing is stored or logged: the body is used for one upstream call.
 * - Every failure returns JSON with `fallback: true` so the client can switch to
 *   deterministic local behaviour instead of showing a dead end.
 */

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const UPSTREAM_TIMEOUT_MS = 18_000;

const MAX_TEXT_CHARS = 20_000;
const MAX_IMAGE_CHARS = 2_800_000; // ~2MB of JPEG
const MAX_ITEMS = 200;
const MAX_ITEM_CHARS = 160;

/** Coarse per-instance limit: enough to stop one tab draining a free key. */
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

function fail(status: number, error: string) {
  return NextResponse.json({ error, fallback: true }, { status });
}

function cleanTopics(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const topics: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") continue;
    const title = item.replace(/\s+/g, " ").trim().slice(0, MAX_ITEM_CHARS);
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    topics.push(title);
    if (topics.length >= MAX_ITEMS) break;
  }

  return topics;
}

const SYSTEM = [
  "You extract study topics from syllabus material, which may be pasted text or a photo.",
  "Return only topics that actually appear in the material, in the order they appear.",
  "Use the material's own wording, lightly cleaned. Keep numbered or bulleted order.",
  "Do not invent topics, summarise, merge, translate, explain, or add a course title.",
  "Skip section headers, page numbers, marks, and instructions such as 'answer all questions'.",
  "Each topic must be under 140 characters.",
].join(" ");

interface ParsedBody {
  task: "parse" | "match" | "recap";
  text?: string;
  image?: string;
}

function readBody(value: unknown): ParsedBody | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const task = record.task;
  if (task !== "parse" && task !== "match" && task !== "recap") return null;
  return {
    task,
    text: typeof record.text === "string" ? record.text.slice(0, MAX_TEXT_CHARS) : undefined,
    image: typeof record.image === "string" ? record.image : undefined,
  };
}

function splitDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fail(503, "AI is not configured");

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (rateLimited(ip)) return fail(429, "Too many requests");

  let body: ParsedBody | null = null;
  try {
    body = readBody(await request.json());
  } catch {
    return fail(400, "Invalid request");
  }
  if (!body) return fail(400, "Invalid request");

  // Only parse is implemented so far; the other two tasks are wired next.
  if (body.task !== "parse") return fail(501, "Not implemented yet");

  const parts: Record<string, unknown>[] = [];
  if (body.image) {
    if (body.image.length > MAX_IMAGE_CHARS) return fail(413, "Image too large");
    const image = splitDataUrl(body.image);
    if (!image) return fail(415, "Unsupported image");
    parts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });
    parts.push({ text: "Extract the study topics from this photo." });
  } else if (body.text && body.text.trim().length >= 8) {
    parts.push({ text: `Syllabus material:\n\n${body.text.trim()}` });
  } else {
    return fail(422, "Nothing to parse");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 3000,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              topics: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["topics"],
          },
        },
      }),
    });

    if (!response.ok) {
      // 429/403 from Google is a quota or key problem: the app must degrade.
      return fail(502, "AI request failed");
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };

    const raw = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("") ?? "";

    let topics: string[] = [];
    try {
      const parsed = JSON.parse(raw) as { topics?: unknown };
      topics = cleanTopics(parsed.topics);
    } catch {
      return fail(502, "AI returned an unreadable answer");
    }

    if (topics.length === 0) return fail(422, "No topics found");

    return NextResponse.json({ topics, source: "ai" });
  } catch {
    return fail(504, "AI request timed out");
  } finally {
    clearTimeout(timer);
  }
}
