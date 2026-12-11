import ScreenHeader from "@/components/ScreenHeader";
import StatusBadge from "@/components/StatusBadge";
import { IconCovered } from "@/components/icons";
import { serializeRoute } from "@/lib/route";
import type { Course, Topic } from "@/lib/types";

export interface GapEntry {
  topic: Topic;
  /** 1-based position in the syllabus, so the number matches the Syllabus tab. */
  position: number;
}

function Group({ label, entries }: { label: string; entries: GapEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <section className="mt-6 first:mt-0">
      <h2 className="eyebrow">
        {label} · {entries.length}
      </h2>
      <ol className="mt-3 space-y-2">
        {entries.map(({ topic, position }) => (
          <li key={topic.id} className="card flex items-start gap-3 px-4 py-3">
            <span className="mt-0.5 w-5 shrink-0 text-right text-[12px] tabular-nums text-muted">
              {position}
            </span>
            <span className="flex-1 text-[15px] leading-snug">{topic.title}</span>
            <StatusBadge status={topic.status} size="small" />
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function GapsScreen({
  course,
  missed,
  shaky,
  onPlan,
}: {
  course: Course;
  missed: GapEntry[];
  shaky: GapEntry[];
  onPlan: () => void;
}) {
  const empty = missed.length === 0 && shaky.length === 0;

  return (
    <div className="animate-rise-in">
      <ScreenHeader
        eyebrow={course.title}
        title="Gaps"
        intro="Only what you missed or felt shaky on. Missed comes first, because it is the easiest to forget."
      />

      {empty ? (
        <section className="card p-5">
          <span className="text-covered">
            <IconCovered size={26} />
          </span>
          <h2 className="mt-3 text-[22px] leading-snug">Nothing is missing.</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Everything you have reached is either covered or waiting in Today. Gaps fill up only
            when you skip ahead or tell Anchor a topic felt shaky.
          </p>
          <a href={serializeRoute("today")} className="btn-secondary mt-4">
            Back to today
          </a>
        </section>
      ) : (
        <>
          <Group label="Missed" entries={missed} />
          <Group label="Shaky" entries={shaky} />

          <button type="button" onClick={onPlan} className="btn-primary mt-6">
            Build a catch-up plan
          </button>
          <p className="mt-2 text-center text-[12.5px] leading-relaxed text-muted">
            Start with the time you actually have — 15 minutes is enough.
          </p>
        </>
      )}
    </div>
  );
}
