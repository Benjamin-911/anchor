import ScreenHeader from "@/components/ScreenHeader";
import { serializeRoute } from "@/lib/route";
import type { Course, Recap } from "@/lib/types";

export default function RecapScreen({ course, recap }: { course: Course; recap: Recap }) {
  const next = recap.nextTopic;

  return (
    <div className="animate-rise-in">
      <ScreenHeader
        eyebrow={course.title}
        title="Where was I?"
        intro="Built only from the check-ins you saved. Anchor does not guess at progress."
      />

      <section className="card p-5">
        {recap.lines.map((line, index) => (
          <p
            key={`${index}-${line}`}
            className={
              index === 0
                ? "text-[17px] leading-relaxed text-ink"
                : "mt-2 text-[14px] leading-relaxed text-muted"
            }
          >
            {line}
          </p>
        ))}
      </section>

      {next ? (
        <a href={serializeRoute("session")} className="btn-primary mt-5">
          {recap.lastSession?.topicId === next.id && recap.lastSession?.outcome === "drifted"
            ? `Pick “${next.title}” back up`
            : `Check in on “${next.title}”`}
        </a>
      ) : null}

      <a href={serializeRoute("gaps")} className="btn-secondary mt-3">
        See what is missing
      </a>
    </div>
  );
}
