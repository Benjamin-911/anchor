import ScreenHeader from "@/components/ScreenHeader";
import StatusBadge from "@/components/StatusBadge";
import { IconLock } from "@/components/icons";
import { serializeRoute } from "@/lib/route";
import type { Course } from "@/lib/types";

export default function SyllabusScreen({
  course,
  covered,
}: {
  course: Course;
  covered: number;
}) {
  return (
    <div className="animate-rise-in">
      <ScreenHeader
        eyebrow={course.title}
        title="Syllabus"
        intro={`${course.topics.length} topics, in the order you will meet them. ${covered} covered so far.`}
      />

      <ol className="space-y-2">
        {course.topics.map((topic, i) => (
          <li key={topic.id} className="card flex items-start gap-3 px-4 py-3">
            <span className="mt-0.5 w-5 shrink-0 text-right text-[12px] tabular-nums text-muted">
              {i + 1}
            </span>
            <span className="flex-1 text-[15px] leading-snug">{topic.title}</span>
            <StatusBadge status={topic.status} size="small" />
          </li>
        ))}
      </ol>

      <a href={serializeRoute("add")} className="btn-secondary mt-6">
        Add or replace syllabus
      </a>

      <div className="mt-8 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
        <span className="mt-0.5 shrink-0">
          <IconLock size={14} />
        </span>
        <p>Your syllabus stays in this browser. It is never uploaded to be stored.</p>
      </div>
    </div>
  );
}
