/**
 * Anchor — deterministic core.
 *
 * Everything in this file is plain data in / plain data out. No React, no
 * storage, no network. That is deliberate: the app's promises (what counts as
 * missed, what goes into a catch-up plan, what a recap may say) are testable
 * without a browser and cannot depend on an AI service being up.
 */

import {
  MIN_SLICE_MINUTES,
  type CatchUpPlan,
  type Course,
  type Outcome,
  type PlanSlice,
  type Progress,
  type Recap,
  type Session,
  type Status,
  type Topic,
} from "./types";

const STUDIED = new Set<Status>(["covered", "shaky"]);

/* ------------------------------------------------------------------ ids --- */

export function makeId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `t_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

function cleanTitle(title: string): string {
  return title.replace(/\s+/g, " ").trim();
}

/* --------------------------------------------------------------- course --- */

export function createTopic(title: string): Topic {
  return { id: makeId(), title: cleanTitle(title), status: "not_started", drifted: false };
}

export function createCourse(title: string, titles: string[], at = new Date()): Course {
  return {
    version: 1,
    title: cleanTitle(title) || "My syllabus",
    topics: titles.map((t) => createTopic(t)).filter((t) => t.title.length > 0),
    sessions: [],
    updatedAt: at.toISOString(),
  };
}

export function addTopics(course: Course, titles: string[], at = new Date()): Course {
  const fresh = titles.map((t) => createTopic(t)).filter((t) => t.title.length > 0);
  return {
    ...course,
    topics: [...course.topics, ...fresh],
    updatedAt: at.toISOString(),
  };
}

export function renameTopic(course: Course, id: string, title: string, at = new Date()): Course {
  const next = cleanTitle(title);
  if (!next) return course;
  return {
    ...course,
    topics: course.topics.map((t) => (t.id === id ? { ...t, title: next } : t)),
    updatedAt: at.toISOString(),
  };
}

export function removeTopic(course: Course, id: string, at = new Date()): Course {
  return {
    ...course,
    topics: course.topics.filter((t) => t.id !== id),
    updatedAt: at.toISOString(),
  };
}

/** Moves a topic to a new index. Statuses and drift flags travel with it. */
export function moveTopic(course: Course, from: number, to: number, at = new Date()): Course {
  const topics = [...course.topics];
  if (from < 0 || from >= topics.length) return course;
  const target = Math.max(0, Math.min(topics.length - 1, to));
  if (target === from) return course;
  const [moved] = topics.splice(from, 1);
  topics.splice(target, 0, moved);
  return { ...course, topics, updatedAt: at.toISOString() };
}

export function renameCourse(course: Course, title: string, at = new Date()): Course {
  return { ...course, title: cleanTitle(title) || course.title, updatedAt: at.toISOString() };
}

/* ------------------------------------------------------------- position --- */

/** Index of the furthest topic the learner has actually studied, or -1. */
export function furthestStudiedIndex(topics: Topic[]): number {
  let index = -1;
  topics.forEach((topic, i) => {
    if (STUDIED.has(topic.status)) index = i;
  });
  return index;
}

/** The one topic Today shows: the first topic still waiting. */
export function currentTopic(topics: Topic[]): Topic | undefined {
  return topics.find((t) => t.status === "not_started");
}

/**
 * Any topic before the furthest studied one that is still untouched was
 * skipped. It becomes "missed" so it can be recovered later.
 *
 * A drifted topic is exempt: the learner already knows they lost the thread
 * there, so it must stay queued rather than being reported as something they
 * skipped without noticing.
 */
export function applyMissedSweep(topics: Topic[]): Topic[] {
  const furthest = furthestStudiedIndex(topics);
  if (furthest < 0) return topics.map((t) => ({ ...t }));

  return topics.map((topic, i) => {
    if (i < furthest && topic.status === "not_started" && !topic.drifted) {
      return { ...topic, status: "missed" as Status };
    }
    return { ...topic };
  });
}

export function progress(topics: Topic[]): Progress {
  const total = topics.length;
  const covered = topics.filter((t) => t.status === "covered").length;
  const shaky = topics.filter((t) => t.status === "shaky").length;
  const missed = topics.filter((t) => t.status === "missed").length;
  const notStarted = topics.filter((t) => t.status === "not_started").length;
  return {
    total,
    covered,
    shaky,
    missed,
    notStarted,
    ratio: total === 0 ? 0 : covered / total,
  };
}

/* ------------------------------------------------------------- check-in --- */

export interface CheckInInput {
  topicId: string;
  outcome: Outcome;
  note?: string;
  /** Topics the drift note was understood to refer to. */
  matchedTopicIds?: string[];
  at?: Date;
}

/**
 * Records a session and updates statuses.
 *
 * covered -> covered · partly -> shaky · drifted -> stays queued, protected.
 * Topics named in a drift note become shaky (never downgrading a covered one).
 */
export function applyCheckIn(course: Course, input: CheckInInput): Course {
  const at = input.at ?? new Date();
  const note = input.note?.trim() || undefined;
  const matched = (input.matchedTopicIds ?? []).filter((id) => id !== input.topicId);
  const subject = course.topics.find((t) => t.id === input.topicId);

  const topics = course.topics.map((topic) => {
    if (topic.id === input.topicId) {
      if (input.outcome === "covered") {
        return { ...topic, status: "covered" as Status, drifted: false };
      }
      if (input.outcome === "partly") {
        return { ...topic, status: "shaky" as Status, drifted: false };
      }
      // Drifted: stays queued, and is protected from the missed sweep.
      return { ...topic, status: "not_started" as Status, drifted: true };
    }

    if (
      input.outcome === "drifted" &&
      matched.includes(topic.id) &&
      (topic.status === "not_started" || topic.status === "missed")
    ) {
      return { ...topic, status: "shaky" as Status, drifted: false };
    }

    return { ...topic };
  });

  const session: Session = {
    id: makeId(),
    at: at.toISOString(),
    topicId: input.topicId,
    topicTitle: subject?.title ?? "Unknown topic",
    outcome: input.outcome,
    note,
    matchedTopicIds: matched,
  };

  return {
    ...course,
    topics: applyMissedSweep(topics),
    sessions: [...course.sessions, session],
    updatedAt: at.toISOString(),
  };
}

/* ----------------------------------------------------------------- gaps --- */

/** Recovery queue: everything missed (in syllabus order), then everything shaky. */
export function gaps(topics: Topic[]): Topic[] {
  return [
    ...topics.filter((t) => t.status === "missed"),
    ...topics.filter((t) => t.status === "shaky"),
  ];
}

/* ---------------------------------------------------------- catch-up plan --- */

/**
 * Splits `minutes` across the gaps.
 *
 * - every kept gap gets at least MIN_SLICE_MINUTES
 * - Missed topics weigh double, so they win the spare minutes
 * - the slices always sum exactly to `minutes`
 * - if time is short, the lowest-priority gaps are dropped, not squeezed
 */
export function buildPlan(gapTopics: Topic[], minutes: number): CatchUpPlan {
  const total = Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0;

  if (gapTopics.length === 0) {
    return { minutes: total, slices: [], dropped: [], problem: "no-gaps" };
  }
  if (total < MIN_SLICE_MINUTES) {
    return { minutes: total, slices: [], dropped: [...gapTopics], problem: "too-short" };
  }

  const keptCount = Math.min(gapTopics.length, Math.floor(total / MIN_SLICE_MINUTES));
  const kept = gapTopics.slice(0, keptCount);
  const dropped = gapTopics.slice(keptCount);
  const spare = total - keptCount * MIN_SLICE_MINUTES;

  const weights = kept.map((t) => (t.status === "missed" ? 2 : 1));
  const extra = new Array<number>(keptCount).fill(0);

  if (spare > 0) {
    const weightSum = weights.reduce((a, b) => a + b, 0);
    const raw = weights.map((w) => (spare * w) / weightSum);
    const base = raw.map((v) => Math.floor(v));
    let assigned = base.reduce((a, b) => a + b, 0);

    // Largest remainder, ties broken by syllabus order (earlier wins).
    const order = raw
      .map((v, i) => ({ i, fraction: v - base[i] }))
      .sort((a, b) => b.fraction - a.fraction || a.i - b.i);

    let cursor = 0;
    while (assigned < spare) {
      base[order[cursor % order.length].i] += 1;
      assigned += 1;
      cursor += 1;
    }
    base.forEach((v, i) => {
      extra[i] = v;
    });
  }

  const slices: PlanSlice[] = kept.map((topic, i) => ({
    topicId: topic.id,
    title: topic.title,
    status: topic.status === "missed" ? "missed" : "shaky",
    minutes: MIN_SLICE_MINUTES + extra[i],
  }));

  return { minutes: total, slices, dropped };
}

/* ---------------------------------------------------------------- recap --- */

export function formatSessionDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "recently";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function outcomePhrase(outcome: Outcome): string {
  if (outcome === "covered") return "covered in full";
  if (outcome === "partly") return "partly covered";
  return "you drifted";
}

/**
 * A 2-3 line "where was I?" recap built only from logged sessions.
 * No invented progress: if nothing was logged, it says so.
 */
export function buildRecap(course: Course): Recap {
  const lastSession = course.sessions.length
    ? [...course.sessions].sort((a, b) => a.at.localeCompare(b.at))[course.sessions.length - 1]
    : undefined;
  const nextTopic = currentTopic(course.topics);
  const lines: string[] = [];

  if (lastSession) {
    lines.push(
      `Last session, ${formatSessionDay(lastSession.at)}: “${lastSession.topicTitle}” — ${outcomePhrase(
        lastSession.outcome,
      )}.`,
    );
    if (lastSession.note) lines.push(`You wrote: “${lastSession.note}”`);
  } else {
    lines.push("Nothing logged yet — this is your first session.");
  }

  if (nextTopic) {
    const resumingDrift =
      lastSession?.topicId === nextTopic.id && lastSession?.outcome === "drifted";
    lines.push(
      resumingDrift
        ? `Back to “${nextTopic.title}” — you left it waiting, not lost.`
        : `Next up: “${nextTopic.title}”.`,
    );
  } else if (course.topics.length > 0) {
    lines.push("You have reached the end of your topic list.");
  } else {
    lines.push("Add a syllabus to get your first topic.");
  }

  return { lines, lastSession, nextTopic };
}

/* ------------------------------------------------- local (AI-free) helpers --- */

const BULLET_PREFIX = /^\s*(?:[-–—•*·]+|\(?\d{1,3}[.)]|[a-zA-Z][.)])\s*/;
const MAX_TOPIC_LENGTH = 160;

/**
 * Turns pasted syllabus text into an ordered topic list without any network.
 * Used as the fallback when AI is off, unconfigured or failing — the learner
 * still gets a reviewable list.
 */
export function parseSyllabusLocally(raw: string): string[] {
  const seen = new Set<string>();
  const topics: string[] = [];

  for (const line of raw.split(/\r?\n/)) {
    let title = line.replace(BULLET_PREFIX, "").replace(/\s+/g, " ").trim();
    if (!title) continue;
    if (title.length > MAX_TOPIC_LENGTH) title = `${title.slice(0, MAX_TOPIC_LENGTH - 1).trimEnd()}…`;

    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    topics.push(title);
  }

  return topics;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "about", "into", "was", "were", "are",
  "you", "your", "our", "its", "their", "then", "than", "been", "have", "has", "had", "did",
  "does", "not", "but", "all", "some", "more", "also", "just", "like", "really", "very",
  "when", "while", "after", "before", "during", "over", "under", "again", "because", "could",
  "would", "should", "what", "which", "who", "how", "why", "where", "there", "here", "they",
  "them", "his", "her", "she", "him", "one", "two", "three", "today", "yesterday", "instead",
  "only", "into", "over", "most", "much", "many", "time", "spent", "went", "read", "watch",
  "watched", "video", "videos", "actually", "topic", "chapter", "lesson", "book", "notes",
]);

function stem(word: string): string {
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && (word.endsWith("ses") || word.endsWith("xes") || word.endsWith("ches"))) {
    return word.slice(0, -2);
  }
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function tokens(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)) {
    if (raw.length < 3 || STOP_WORDS.has(raw)) continue;
    out.add(stem(raw));
  }
  return out;
}

/**
 * Matches a drift note to syllabus topics by word overlap — no network.
 * Returns the best ids, strongest first, at most `limit`.
 */
export function matchTopicsLocally(topics: Topic[], note: string, limit = 5): string[] {
  const noteTokens = tokens(note);
  if (noteTokens.size === 0) return [];
  const haystack = note.toLowerCase();

  return topics
    .map((topic, index) => {
      let score = 0;
      for (const token of tokens(topic.title)) {
        if (noteTokens.has(token)) score += 1;
      }
      if (topic.title.length >= 4 && haystack.includes(topic.title.toLowerCase())) score += 3;
      return { id: topic.id, score, index };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.id);
}
