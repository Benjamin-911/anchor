"use client";

import { useState, type FormEvent } from "react";
import ScreenHeader from "@/components/ScreenHeader";
import { IconArrowLeft, IconCompass, IconCovered, IconShaky } from "@/components/icons";
import { serializeRoute } from "@/lib/route";
import type { Course, Outcome, Topic } from "@/lib/types";

export interface CheckInResult {
  outcome: Outcome;
  note: string;
  matchedTopicIds: string[];
}

const OPTIONS: {
  value: Outcome;
  title: string;
  hint: string;
  Icon: typeof IconCovered;
}[] = [
  {
    value: "covered",
    title: "Covered it",
    hint: "You finished this topic.",
    Icon: IconCovered,
  },
  {
    value: "partly",
    title: "Partly",
    hint: "You got some of it. It will show up in your gaps.",
    Icon: IconShaky,
  },
  {
    value: "drifted",
    title: "I drifted",
    hint: "You lost the thread. Tell Anchor what you actually did.",
    Icon: IconCompass,
  },
];

/**
 * The check-in is deliberately neutral: no option is styled as failure, and
 * choosing "I drifted" is what unlocks recovery rather than a penalty.
 */
export default function SessionScreen({
  course,
  topic,
  onDone,
}: {
  course: Course;
  topic: Topic;
  onDone: (result: CheckInResult) => void;
}) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!outcome) return;
    onDone({ outcome, note, matchedTopicIds: [] });
  }

  return (
    <form onSubmit={submit} className="animate-rise-in">
      <a
        href={serializeRoute("today")}
        className="mb-5 inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-muted hover:text-ink"
      >
        <IconArrowLeft size={16} />
        Today
      </a>

      <ScreenHeader
        eyebrow={course.title}
        title="Check-in"
        intro="A check-in is not a score. It tells Anchor where to look next."
      />

      <section className="card p-4">
        <p className="eyebrow">You were on</p>
        <h2 className="mt-2 text-[20px] leading-snug">{topic.title}</h2>
      </section>

      <fieldset className="mt-6">
        <legend className="text-[15px] font-medium">How did it go?</legend>

        <div className="mt-3 space-y-2">
          {OPTIONS.map(({ value, title, hint, Icon }) => {
            const selected = outcome === value;
            return (
              <label
                key={value}
                className={`flex min-h-[64px] cursor-pointer items-start gap-3 rounded-card border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                  selected
                    ? "border-primary bg-primary-tint"
                    : "border-line bg-surface hover:border-muted/40"
                }`}
              >
                <input
                  type="radio"
                  name="outcome"
                  value={value}
                  checked={selected}
                  onChange={() => setOutcome(value)}
                  className="sr-only"
                />
                <span
                  className={`mt-0.5 shrink-0 ${
                    selected ? "text-primary" : "text-muted"
                  }`}
                >
                  <Icon size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{title}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-muted">{hint}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1 h-4 w-4 shrink-0 rounded-full border ${
                    selected ? "border-primary bg-primary" : "border-muted/40 bg-surface"
                  }`}
                >
                  {selected && (
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-full w-full">
                      <path
                        d="M4 8.4l2.6 2.6L12 5.6"
                        stroke="white"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {outcome === "drifted" && (
        <div className="mt-4 animate-rise-in">
          <label htmlFor="drift-note" className="block text-[15px] font-medium">
            What did you actually study?
          </label>
          <p id="drift-note-hint" className="mt-1 text-[13px] leading-snug text-muted">
            A sentence is enough. Naming a topic helps Anchor find what you did cover.
          </p>
          <textarea
            id="drift-note"
            name="drift-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={400}
            aria-describedby="drift-note-hint"
            placeholder="For example: I spent the hour on enzymes instead."
            className="mt-2 w-full resize-none rounded-control border border-line bg-surface px-3 py-2.5 text-[15px] leading-relaxed placeholder:text-muted/70"
          />
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto max-w-app px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
          <button type="submit" disabled={!outcome} className="btn-primary">
            Save check-in
          </button>
          <p className="mt-2 text-center text-[12.5px] leading-relaxed text-muted">
            Saved on this device only.
          </p>
        </div>
      </div>
    </form>
  );
}
