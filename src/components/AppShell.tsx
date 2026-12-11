"use client";

import { useCallback, useEffect, useState } from "react";
import BottomNav from "./BottomNav";
import Notice from "./Notice";
import Pwa from "./Pwa";
import AddSyllabusScreen from "./screens/AddSyllabusScreen";
import GapsScreen, { type GapEntry } from "./screens/GapsScreen";
import PlanScreen from "./screens/PlanScreen";
import RecapScreen from "./screens/RecapScreen";
import ReviewTopicsScreen from "./screens/ReviewTopicsScreen";
import SessionScreen, { type CheckInResult } from "./screens/SessionScreen";
import SyllabusScreen from "./screens/SyllabusScreen";
import TodayScreen from "./screens/TodayScreen";
import WelcomeScreen from "./screens/WelcomeScreen";
import {
  buildRecap,
  createCourse,
  currentTopic,
  gaps,
  makeId,
  matchTopicsLocally,
  progress,
} from "@/lib/logic";
import { FOCUSED_ROUTES, useRoute } from "@/lib/route";
import { useCourse, type StorageProblem } from "@/lib/useCourse";
import type { Draft, Outcome, Topic } from "@/lib/types";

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
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sessionTopicId, setSessionTopicId] = useState<string | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const topic = course ? currentTopic(course.topics) : undefined;
  const counts = course ? progress(course.topics) : null;
  const gapList = course ? gaps(course.topics) : [];
  const sessionTopic = course
    ? course.topics.find((t) => t.id === sessionTopicId) ?? topic
    : undefined;

  const positionOf = (target: Topic) => (course ? course.topics.indexOf(target) + 1 : 0);
  const entries = (topics: Topic[]): GapEntry[] =>
    topics.map((t) => ({ topic: t, position: positionOf(t) }));

  const startSession = useCallback(
    (topicId?: string) => {
      setSessionTopicId(topicId ?? null);
      navigate("session");
    },
    [navigate],
  );

  // Routes that need something the learner has not got yet fall back politely.
  useEffect(() => {
    if (!hydrated) return;
    if (route === "session" && (!course || !sessionTopic)) navigate("today");
  }, [hydrated, route, course, sessionTopic, navigate]);

  // ?demo=1 opens the sample course. Used for screenshots, the demo video and
  // anyone who wants to look around without pasting a syllabus.
  useEffect(() => {
    if (!hydrated || course) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1") actions.loadSample();
  }, [hydrated, course, actions]);

  function handleParsed(topics: string[], source: "ai" | "local") {
    setDraft({
      title: course?.title ?? "",
      topics: topics.map((title) => ({ id: makeId(), title })),
      source,
    });
    navigate("review");
  }

  function handleSaveDraft(title: string, titles: string[]) {
    const next = createCourse(title, titles);
    actions.setCourse(next);
    setDraft(null);
    setSessionTopicId(null);
    setNotice(
      `Syllabus saved. ${next.topics.length} ${
        next.topics.length === 1 ? "topic" : "topics"
      } ready to start.`,
    );
    navigate("today");
  }

  function cancelDraft() {
    setDraft(null);
    navigate(course ? "syllabus" : "today");
  }

  function handleCheckIn(result: CheckInResult) {
    if (!course || !sessionTopic) return;

    // Deterministic first: AI matching (next step) refines this when available.
    const matched =
      result.outcome === "drifted" && result.note.trim()
        ? matchTopicsLocally(course.topics, result.note)
        : [];

    const next = actions.checkIn({
      topicId: sessionTopic.id,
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
    setSessionTopicId(null);
    navigate("today");
  }

  const showNav = hydrated && course !== null && !FOCUSED_ROUTES.includes(route);

  return (
    <>
      <main className="mx-auto w-full max-w-app px-5 pb-32 pt-7">
        <Pwa />
        <ProblemBanner problem={problem} onDismiss={actions.dismissProblem} />
        {notice && <Notice message={notice} onDismiss={dismissNotice} />}

        {!hydrated ? (
          <Boot />
        ) : route === "add" ? (
          <AddSyllabusScreen onParsed={handleParsed} />
        ) : route === "review" ? (
          draft ? (
            <ReviewTopicsScreen
              draft={draft}
              existing={course}
              onSave={handleSaveDraft}
              onCancel={cancelDraft}
            />
          ) : (
            <Boot />
          )
        ) : !course ? (
          <WelcomeScreen onSample={actions.loadSample} />
        ) : route === "gaps" ? (
          <GapsScreen
            course={course}
            missed={entries(gapList.filter((t) => t.status === "missed"))}
            shaky={entries(gapList.filter((t) => t.status === "shaky"))}
            onPlan={() => navigate("plan")}
          />
        ) : route === "plan" ? (
          <PlanScreen course={course} gapList={gapList} onStart={startSession} />
        ) : route === "syllabus" ? (
          <SyllabusScreen course={course} covered={counts?.covered ?? 0} />
        ) : route === "recap" ? (
          <RecapScreen course={course} recap={buildRecap(course)} />
        ) : route === "session" && sessionTopic ? (
          <SessionScreen course={course} topic={sessionTopic} onDone={handleCheckIn} />
        ) : (
          <TodayScreen
            course={course}
            topic={topic}
            counts={counts ?? progress([])}
            topicNumber={course.topics.findIndex((t) => t.id === topic?.id) + 1}
            gapCount={gapList.length}
            onStart={() => startSession()}
          />
        )}
      </main>

      {showNav && <BottomNav route={route} gapCount={gapList.length} />}
    </>
  );
}
