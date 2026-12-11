"use client";

import { useMemo, useState } from "react";
import ScreenHeader from "@/components/ScreenHeader";
import StatusBadge from "@/components/StatusBadge";
import { IconArrowLeft, IconClock } from "@/components/icons";
import { buildPlan } from "@/lib/logic";
import { serializeRoute } from "@/lib/route";
import { MAX_PLAN_MINUTES, MIN_SLICE_MINUTES, type Course, type Topic } from "@/lib/types";

const PRESETS = [15, 30, 60] as const;
type Choice = "15" | "30" | "60" | "custom";

export default function PlanScreen({
  course,
  gapList,
  onStart,
}: {
  course: Course;
  gapList: Topic[];
  onStart: (topicId: string) => void;
}) {
  const [choice, setChoice] = useState<Choice>("15");
  const [custom, setCustom] = useState("20");

  const minutes = choice === "custom" ? Number(custom) : Number(choice);
  const valid =
    Number.isInteger(minutes) &&
    minutes >= MIN_SLICE_MINUTES &&
    minutes <= MAX_PLAN_MINUTES;

  const plan = useMemo(
    () => buildPlan(gapList, valid ? minutes : 0),
    [gapList, minutes, valid],
  );

  const first = plan.slices[0];

  return (
    <div className="animate-rise-in">
      <a
        href={serializeRoute("gaps")}
        className="mb-5 inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-muted hover:text-ink"
      >
        <IconArrowLeft size={16} />
        Gaps
      </a>

      <ScreenHeader
        eyebrow={course.title}
        title="Catch-up plan"
        intro="Recovery, not the whole syllabus. Pick the time you actually have."
      />

      <fieldset>
        <legend className="eyebrow">Time available</legend>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {PRESETS.map((preset) => (
            <label
              key={preset}
              className={`flex min-h-[48px] cursor-pointer items-center justify-center rounded-control border text-[15px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                choice === String(preset)
                  ? "border-primary bg-primary-tint text-primary"
                  : "border-line bg-surface text-ink hover:border-muted/40"
              }`}
            >
              <input
                type="radio"
                name="minutes"
                value={preset}
                checked={choice === String(preset)}
                onChange={() => setChoice(String(preset) as Choice)}
                className="sr-only"
              />
              {preset} min
            </label>
          ))}
          <label
            className={`flex min-h-[48px] cursor-pointer items-center justify-center rounded-control border px-1 text-[14px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
              choice === "custom"
                ? "border-primary bg-primary-tint text-primary"
                : "border-line bg-surface text-ink hover:border-muted/40"
            }`}
          >
            <input
              type="radio"
              name="minutes"
              value="custom"
              checked={choice === "custom"}
              onChange={() => setChoice("custom")}
              className="sr-only"
            />
            Custom
          </label>
        </div>

        {choice === "custom" && (
          <div className="mt-3 animate-rise-in">
            <label htmlFor="custom-minutes" className="sr-only">
              Minutes
            </label>
            <div className="flex items-center gap-2">
              <input
                id="custom-minutes"
                type="number"
                inputMode="numeric"
                min={MIN_SLICE_MINUTES}
                max={MAX_PLAN_MINUTES}
                step={5}
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                className="w-24 rounded-control border border-line bg-surface px-3 py-2.5 text-[16px] tabular-nums"
              />
              <span className="text-[14px] text-muted">minutes</span>
            </div>
          </div>
        )}
      </fieldset>

      {gapList.length === 0 ? (
        <section className="card mt-6 p-5">
          <h2 className="text-[20px] leading-snug">Nothing to plan.</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            You have no missed or shaky topics right now. Keep checking in after each session.
          </p>
          <a href={serializeRoute("today")} className="btn-secondary mt-4">
            Back to today
          </a>
        </section>
      ) : !valid ? (
        <p role="alert" className="mt-6 text-[14px] text-shaky">
          Choose a whole number of minutes between {MIN_SLICE_MINUTES} and {MAX_PLAN_MINUTES}.
        </p>
      ) : plan.problem === "too-short" ? (
        <p role="alert" className="mt-6 text-[14px] text-shaky">
          {MIN_SLICE_MINUTES} minutes is the smallest slice Anchor will give a topic. Add a few
          more minutes.
        </p>
      ) : (
        <section className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="eyebrow">Your slices</h2>
            <span className="inline-flex items-center gap-1 text-[12.5px] text-muted">
              <IconClock size={14} />
              {plan.minutes} min, exactly
            </span>
          </div>

          <p aria-live="polite" className="mt-2 text-[13.5px] text-muted">
            {plan.minutes} minutes across {plan.slices.length}{" "}
            {plan.slices.length === 1 ? "topic" : "topics"}. Missed topics get the longer slices.
          </p>

          <ol className="mt-3 space-y-2">
            {plan.slices.map((slice, index) => (
              <li key={slice.topicId} className="card px-4 py-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-neutralTint text-[12px] font-semibold tabular-nums text-muted">
                    {index + 1}
                  </span>
                  <p className="min-w-0 flex-1 text-[15px] leading-snug">{slice.title}</p>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 pl-9">
                  <StatusBadge status={slice.status} size="small" />
                  <span className="text-[14px] font-medium tabular-nums">{slice.minutes} min</span>
                </div>
              </li>
            ))}
          </ol>

          {plan.dropped.length > 0 && (
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
              {plan.dropped.length}{" "}
              {plan.dropped.length === 1 ? "gap did" : "gaps did"} not fit in{" "}
              {plan.minutes} minutes: {plan.dropped.map((topic) => `“${topic.title}”`).join(", ")}.
              They stay in Gaps.
            </p>
          )}

          {first && (
            <button type="button" onClick={() => onStart(first.topicId)} className="btn-primary mt-5">
              Start with “{first.title}”
            </button>
          )}

          <a href={serializeRoute("gaps")} className="btn-secondary mt-3">
            Back to gaps
          </a>

          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
            Check in after each slice. The plan re-forms around whatever you actually manage.
          </p>
        </section>
      )}
    </div>
  );
}
