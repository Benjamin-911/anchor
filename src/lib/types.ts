/**
 * Anchor — domain types and constants.
 *
 * There is no account, no server-side state and no user record anywhere in this
 * file. A course lives in the browser (localStorage key "anchor:course") and the
 * only thing that ever leaves the device is the text the learner explicitly
 * submits to an optional AI job.
 */

export type Status = "not_started" | "covered" | "shaky" | "missed";

export type Outcome = "covered" | "partly" | "drifted";

export interface Topic {
  id: string;
  title: string;
  status: Status;
  /**
   * True when the learner told us they drifted during this topic.
   * A drifted topic stays queued (not_started) and is protected from the
   * "skipped topics become missed" sweep — it is waiting for them, not lost.
   */
  drifted: boolean;
}

export interface Session {
  id: string;
  /** ISO timestamp. */
  at: string;
  topicId: string;
  /** Snapshot of the title at check-in time, so the recap survives renames. */
  topicTitle: string;
  outcome: Outcome;
  note?: string;
  /** Topics the learner mentioned actually studying, when they drifted. */
  matchedTopicIds: string[];
}

export interface Course {
  version: 1;
  title: string;
  /** Array order IS syllabus order. No separate order field to get out of sync. */
  topics: Topic[];
  sessions: Session[];
  updatedAt: string;
}

export interface PlanSlice {
  topicId: string;
  title: string;
  status: "missed" | "shaky";
  minutes: number;
}

export type PlanProblem = "no-gaps" | "too-short";

export interface CatchUpPlan {
  minutes: number;
  slices: PlanSlice[];
  /** Lowest-priority gaps that did not fit. */
  dropped: Topic[];
  problem?: PlanProblem;
}

export interface Progress {
  total: number;
  covered: number;
  shaky: number;
  missed: number;
  notStarted: number;
  ratio: number;
}

export interface Recap {
  lines: string[];
  lastSession?: Session;
  nextTopic?: Topic;
}

/** A syllabus waiting in the review screen. Never saved until the learner says so. */
export interface DraftTopic {
  id: string;
  title: string;
}

export interface Draft {
  title: string;
  topics: DraftTopic[];
  source?: "ai" | "local";
}

/** Every gap gets at least this long in a catch-up plan. */
export const MIN_SLICE_MINUTES = 5;
export const MAX_PLAN_MINUTES = 240;

export const STATUS_LABEL: Record<Status, string> = {
  not_started: "Not started",
  covered: "Covered",
  shaky: "Shaky",
  missed: "Missed",
};

export const OUTCOME_LABEL: Record<Outcome, string> = {
  covered: "Covered it",
  partly: "Partly",
  drifted: "I drifted",
};
