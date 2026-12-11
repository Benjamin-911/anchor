import ProgressBar from "@/components/ProgressBar";
import ScreenHeader from "@/components/ScreenHeader";
import StatusBadge from "@/components/StatusBadge";
import { IconArrowRight, IconCovered, IconLock } from "@/components/icons";
import { serializeRoute } from "@/lib/route";
import type { Course, Progress, Topic } from "@/lib/types";

function PrivacyNote() {
  return (
    <div className="mt-8 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
      <span className="mt-0.5 shrink-0">
        <IconLock size={14} />
      </span>
      <p>Your data stays on this device. Anchor has no account and no server copy.</p>
    </div>
  );
}

function ShortcutCard({
  href,
  eyebrow,
  label,
}: {
  href: string;
  eyebrow: string;
  label: string;
}) {
  return (
    <a
      href={href}
      className="card flex min-h-[76px] flex-col justify-center px-4 py-3 transition-colors hover:border-muted/40"
    >
      <span className="eyebrow">{eyebrow}</span>
      <span className="mt-1 flex items-center gap-1 text-[14px] font-medium text-ink">
        {label}
        <IconArrowRight size={15} />
      </span>
    </a>
  );
}

export default function TodayScreen({
  course,
  topic,
  counts,
  topicNumber,
  gapCount,
  onStart,
}: {
  course: Course;
  topic: Topic | undefined;
  counts: Progress;
  topicNumber: number;
  gapCount: number;
  onStart: () => void;
}) {
  return (
    <div className="animate-rise-in">
      <ScreenHeader
        eyebrow={course.title}
        title="Today"
        intro="One topic at a time. That is the whole method."
      />

      {topic ? (
        <>
          <section className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Current topic</p>
              <StatusBadge status={topic.status} size="small" />
            </div>

            <h2 className="mt-3 text-[25px] leading-[1.25]">{topic.title}</h2>
            <p className="mt-2 text-[13px] text-muted">
              Topic {topicNumber} of {counts.total}
              {topic.drifted && " · waiting for you"}
            </p>

            <div className="mt-5">
              <ProgressBar covered={counts.covered} total={counts.total} />
            </div>

            <button type="button" onClick={onStart} className="btn-primary mt-5">
              {topic.drifted ? "Pick this back up" : "Start studying"}
            </button>
          </section>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <ShortcutCard href={serializeRoute("recap")} eyebrow="Lost the thread?" label="Where was I?" />
            <ShortcutCard
              href={serializeRoute("gaps")}
              eyebrow="Recovery"
              label={gapCount > 0 ? `See gaps · ${gapCount}` : "See gaps"}
            />
          </div>
        </>
      ) : (
        <section className="card p-5">
          <span className="text-covered">
            <IconCovered size={26} />
          </span>
          <h2 className="mt-3 text-[22px] leading-snug">You have reached the end of your list.</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            {gapCount > 0
              ? "Nothing new is waiting. The topics you missed or felt shaky on are still in Gaps."
              : "Every topic is marked. Nothing is waiting, and nothing is missing."}
          </p>
          <a href={serializeRoute("gaps")} className="btn-secondary mt-4">
            See gaps
          </a>
        </section>
      )}

      <PrivacyNote />
    </div>
  );
}
