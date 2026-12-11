import type { Course, Session, Status, Topic } from "./types";

/** The only place Anchor keeps data. No account, no server copy. */
export const STORAGE_KEY = "anchor:course";

export type LoadResult =
  | { status: "empty" }
  | { status: "ok"; course: Course }
  | { status: "corrupt" };

export type SaveResult = "saved" | "unavailable";

const STATUSES: Status[] = ["not_started", "covered", "shaky", "missed"];
const OUTCOMES = ["covered", "partly", "drifted"] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTopic(value: unknown): value is Topic {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    value.title.length > 0 &&
    typeof value.status === "string" &&
    STATUSES.includes(value.status as Status) &&
    typeof value.drifted === "boolean"
  );
}

function isSession(value: unknown): value is Session {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.at === "string" &&
    typeof value.topicId === "string" &&
    typeof value.topicTitle === "string" &&
    typeof value.outcome === "string" &&
    (OUTCOMES as readonly string[]).includes(value.outcome) &&
    (value.note === undefined || typeof value.note === "string") &&
    Array.isArray(value.matchedTopicIds) &&
    value.matchedTopicIds.every((id) => typeof id === "string")
  );
}

/**
 * Validates shape before trusting stored data. Anything unrecognised is treated
 * as corrupt rather than half-loaded, so a bad write can never crash the app.
 */
export function isCourse(value: unknown): value is Course {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  if (typeof value.title !== "string" || typeof value.updatedAt !== "string") return false;
  if (!Array.isArray(value.topics) || !value.topics.every(isTopic)) return false;
  if (!Array.isArray(value.sessions) || !value.sessions.every(isSession)) return false;
  return true;
}

function getStorage(): Storage | undefined {
  try {
    if (typeof window === "undefined") return undefined;
    return window.localStorage;
  } catch {
    // Private mode / storage disabled: the app still runs, just without saving.
    return undefined;
  }
}

export function loadCourse(storage: Storage | undefined = getStorage()): LoadResult {
  if (!storage) return { status: "empty" };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { status: "empty" };
    const parsed: unknown = JSON.parse(raw);
    if (!isCourse(parsed)) return { status: "corrupt" };
    return { status: "ok", course: parsed };
  } catch {
    return { status: "corrupt" };
  }
}

export function saveCourse(
  course: Course,
  storage: Storage | undefined = getStorage(),
): SaveResult {
  if (!storage) return "unavailable";
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(course));
    return "saved";
  } catch {
    return "unavailable";
  }
}

export function clearCourse(storage: Storage | undefined = getStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do: there is no cloud copy to fall back to either.
  }
}
