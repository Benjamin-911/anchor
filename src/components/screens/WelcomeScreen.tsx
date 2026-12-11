"use client";

import { IconLock } from "@/components/icons";
import { serializeRoute } from "@/lib/route";
import { SAMPLE_COURSE_TITLE } from "@/lib/sample";

export default function WelcomeScreen({ onSample }: { onSample: () => void }) {
  return (
    <div className="animate-rise-in">
      <p className="eyebrow">Anchor</p>
      <h1 className="mt-1 text-[34px] leading-[1.1]">
        Find your way back to the syllabus.
      </h1>
      <p className="mt-4 text-[16px] leading-relaxed text-muted">
        Studying alone is easy to lose track of. Anchor keeps one topic in front of you, notices
        the ones you slipped past, and builds a short plan to recover them.
      </p>

      <section className="card mt-7 p-5">
        <h2 className="text-[20px] leading-snug">Start with the sample</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          {SAMPLE_COURSE_TITLE}, sixteen topics in the order it is usually taught. Walk the whole
          app in a minute.
        </p>
        <button type="button" onClick={onSample} className="btn-primary mt-4">
          Try the sample course
        </button>
        <a href={serializeRoute("add")} className="btn-secondary mt-2">
          Paste my own syllabus
        </a>
      </section>

      <div className="mt-6 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
        <span className="mt-0.5 shrink-0">
          <IconLock size={14} />
        </span>
        <p>
          No account, no sign-up. Your syllabus and check-ins stay in this browser, on this
          device.
        </p>
      </div>
    </div>
  );
}
