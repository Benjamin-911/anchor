"use client";

import { useCallback, useEffect, useState } from "react";
import BottomNav from "./BottomNav";
import Notice from "./Notice";
import GapsScreen, { type GapEntry } from "./screens/GapsScreen";
import RecapScreen from "./screens/RecapScreen";
import SessionScreen, { type CheckInResult } from "./screens/SessionScreen";
import SyllabusScreen from "./screens/SyllabusScreen";
import TodayScreen from "./screens/TodayScreen";
import WelcomeScreen from "./screens/WelcomeScreen";
import { currentTopic, gaps, matchTopicsLocally, progress, buildRecap } from "@/lib/logic";
import { useRoute } from "@/lib/route";
import { useCourse, type StorageProblem } from "@/lib/useCourse";
import type { Outcome, Topic } from "@/lib/types";

function noticeFor(outcome: Outcome, matched: number): string {
  if (outcome === "covered") return "Check-in saved. The next topic is ready when you are.";
  if (outcome === "partly") return "Check-in saved as shaky. It will be waiting in Gaps.";
  if (matched === 0) return "Check-in saved. This topic stays in your queue — nothing is lost.";
  return `Check-in saved. ${matched} topic${matched === 1 ? "" : "s"} you mentioned ${
    matched === 1 ? "is" : "are"
  } now marked shaky.`;
}

function ProblemBanner({
  problem,
  onDismiss,
}: {
  problem: StorageProblem;
  onDismiss: () => void;
}) {
  if (!problem) return null;

  const message =
    problem === "corrupt"
      ? "Saved progress in this browser could not be read, so Anchor started fresh. Nothing left this device."
      : "This browser will not let Anchor save. You can keep using it, but progress will disappear when you close the tab.";

  return (
    <div className="mb-5 rounded-card border border-shaky/25 bg-shakyTint px-4 py-3">
      <p className="text-[13.5px] leading-relaxed text-shaky">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="mt-2 min-h-[36px] text-[13px] font-medium text-shaky underline underline-offset-4"
      >
        Dismiss
      </button>
    </div>
  );
}

function Boot() {
  return (
    <div aria-busy="true" className="animate-pulse">
      <span className="sr-only">Loading Anchor</span>
      <div className="h-3 w-24 rounded bg-neutralTint" />
      <div className="mt-3 h-8 w-40 rounded bg-neutralTint" />
      <div className="mt-8 h-56 rounded-card bg-neutralTint" />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="h-20 rounded-card bg-neutralTint" />
        <div className="h-20 rounded-card bg-neutralTint" />
      </div>
    </div>
  );
}

export default function AppShell() {
  const { hydrated, course, problem, actions } = useCourse();
  const [route, navigate] = useRoute();
  const [notice, setNotice] = useState<string | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const topic = course ? currentTopic(course.topics) : undefined;
  const counts = course ? progress(course.topics) : null;
  const gapList = course ? gaps(course.topics) : [];

  const positionOf = (target: Topic) => (course ? course.topics.indexOf(target) + 1 : 0);
  const entries = (topics: Topic[]): GapEntry[] =>
    topics.map((t) => ({ topic: t, position: positionOf(t) }));

  // A check-in needs a topic. If there is none, Today is the honest place to be.
  useEffect(() => {
    if (hydrated && route === "session" && (!course || !topic)) navigate("today");
  }, [hydrated, route, course, topic, navigate]);

  // ?demo=1 opens the sample course. Used for screenshots, the demo video and
  // anyone who wants to look around without pasting a syllabus.
  useEffect(() => {
    if (!hydrated || course) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1") actions.loadSample();
  }, [hydrated, course, actions]);

  function handleCheckIn(result: CheckInResult) {
    if (!course || !topic) return;

    // Deterministic first: AI matching (step 4) refines this when it is available.
    const matched =
      result.outcome === "drifted" && result.note.trim()
        ? matchTopicsLocally(course.topics, result.note)
        : [];

    const next = actions.checkIn({
      topicId: topic.id,
      outcome: result.outcome,
      note: result.note,
      matchedTopicIds: matched,
    });
    if (!next) return;

    // Only count topics that actually changed, so the confirmation never
    // claims more than happened.
    const newlyShaky = matched.filter((id) => {
      const before = course.topics.find((t) => t.id === id)?.status;
      const after = next.topics.find((t) => t.id === id)?.status;
      return before !== "shaky" && after === "shaky";
    }).length;

    setNotice(noticeFor(result.outcome, newlyShaky));
    navigate("today");
  }

  return (
    <>
      <main className="mx-auto w-full max-w-app px-5 pb-32 pt-7">
        <ProblemBanner problem={problem} onDismiss={actions.dismissProblem} />
        {notice && <Notice message={notice} onDismiss={dismissNotice} />}

        {!hydrated ? (
          <Boot />
        ) : !course ? (
          <WelcomeScreen onSample={actions.loadSample} />
        ) : route === "gaps" ? (
          <GapsScreen
            course={course}
            missed={entries(gapList.filter((t) => t.status === "missed"))}
            shaky={entries(gapList.filter((t) => t.status === "shaky"))}
          />
        ) : route === "syllabus" ? (
          <SyllabusScreen course={course} covered={counts?.covered ?? 0} />
        ) : route === "recap" ? (
          <RecapScreen course={course} recap={buildRecap(course)} />
        ) : route === "session" && topic ? (
          <SessionScreen course={course} topic={topic} onDone={handleCheckIn} />
        ) : (
          <TodayScreen
            course={course}
            topic={topic}
            counts={counts ?? progress([])}
            topicNumber={course.topics.findIndex((t) => t.id === topic?.id) + 1}
            gapCount={gapList.length}
          />
        )}
      </main>

      {hydrated && course && route !== "session" && (
        <BottomNav route={route} gapCount={gapList.length} />
      )}
    </>
  );
}