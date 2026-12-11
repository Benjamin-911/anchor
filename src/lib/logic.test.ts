/**
 * Anchor — core logic tests.
 *
 * Run with:  npm test   (npx tsx src/lib/logic.test.ts)
 *
 * Plain node:assert, no test framework: the rules are worth testing, the
 * tooling isn't worth the dependency.
 */

import assert from "node:assert/strict";
import {
  addTopics,
  applyCheckIn,
  applyMissedSweep,
  buildPlan,
  buildRecap,
  createCourse,
  currentTopic,
  gaps,
  matchTopicsLocally,
  moveTopic,
  parseSyllabusLocally,
  progress,
} from "./logic";
import { MIN_SLICE_MINUTES, type Course, type Status, type Topic } from "./types";

let passed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`  FAIL ${name}`);
    console.log(`       ${(error as Error).message.split("\n")[0]}`);
  }
}

function makeCourse(statuses: Status[], driftedIndexes: number[] = []): Course {
  const course = createCourse(
    "WASSCE Biology",
    statuses.map((_, i) => `Topic ${i + 1}`),
  );
  course.topics = course.topics.map((topic, i) => ({
    ...topic,
    status: statuses[i],
    drifted: driftedIndexes.includes(i),
  }));
  return course;
}

function id(course: Course, index: number): string {
  return course.topics[index].id;
}

/* ------------------------------------------------------------------ today --- */

test("Today shows the first topic that is still waiting", () => {
  const course = makeCourse(["covered", "shaky", "not_started", "not_started"]);
  assert.equal(currentTopic(course.topics)?.title, "Topic 3");
});

test("Today shows a drifted topic again, because it was never done", () => {
  const course = makeCourse(["covered", "not_started", "not_started"], [1]);
  assert.equal(currentTopic(course.topics)?.title, "Topic 2");
});

test("Today shows nothing when every topic has been studied", () => {
  const course = makeCourse(["covered", "shaky", "missed"]);
  assert.equal(currentTopic(course.topics), undefined);
});

/* --------------------------------------------------------------- check-in --- */

test("Covered marks the topic covered and leaves the rest untouched", () => {
  const course = makeCourse(["not_started", "not_started", "not_started"]);
  const next = applyCheckIn(course, { topicId: id(course, 0), outcome: "covered" });

  assert.equal(next.topics[0].status, "covered");
  assert.equal(next.topics[1].status, "not_started");
  assert.equal(next.topics[2].status, "not_started");
  assert.equal(next.sessions.length, 1);
  assert.equal(next.sessions[0].outcome, "covered");
});

test("Skipping ahead marks the untouched topics before it as missed", () => {
  const course = makeCourse(["not_started", "not_started", "not_started", "not_started"]);
  const next = applyCheckIn(course, { topicId: id(course, 2), outcome: "covered" });

  assert.equal(next.topics[0].status, "missed");
  assert.equal(next.topics[1].status, "missed");
  assert.equal(next.topics[2].status, "covered");
  assert.equal(next.topics[3].status, "not_started");
});

test("Partly marks the topic shaky", () => {
  const course = makeCourse(["not_started", "not_started"]);
  const next = applyCheckIn(course, { topicId: id(course, 0), outcome: "partly" });

  assert.equal(next.topics[0].status, "shaky");
  assert.equal(next.sessions[0].outcome, "partly");
});

test("Drifted keeps the topic queued and flags it, instead of losing it", () => {
  const course = makeCourse(["not_started", "not_started"]);
  const next = applyCheckIn(course, {
    topicId: id(course, 0),
    outcome: "drifted",
    note: "I ended up reading about enzymes",
  });

  assert.equal(next.topics[0].status, "not_started");
  assert.equal(next.topics[0].drifted, true);
  assert.equal(next.sessions[0].outcome, "drifted");
  assert.equal(next.sessions[0].note, "I ended up reading about enzymes");
});

test("A drifted topic is never swept into missed (regression)", () => {
  let course = makeCourse(["not_started", "not_started", "not_started", "not_started"]);
  course = applyCheckIn(course, { topicId: id(course, 0), outcome: "covered" });
  course = applyCheckIn(course, { topicId: id(course, 1), outcome: "drifted" });
  course = applyCheckIn(course, { topicId: id(course, 2), outcome: "covered" });

  // Topic 2 is now the furthest studied topic, so topic 1 sits before it.
  assert.equal(course.topics[1].status, "not_started");
  assert.equal(course.topics[1].drifted, true);
  assert.equal(currentTopic(course.topics)?.title, "Topic 2");
});

test("Topics named in a drift note become shaky", () => {
  const course = makeCourse(["not_started", "not_started", "not_started"]);
  const next = applyCheckIn(course, {
    topicId: id(course, 0),
    outcome: "drifted",
    note: "Spent the hour on enzymes instead",
    matchedTopicIds: [id(course, 2)],
  });

  assert.equal(next.topics[2].status, "shaky");
  assert.equal(next.topics[0].status, "not_started");
  assert.equal(next.sessions[0].matchedTopicIds.length, 1);
});

test("A drift note never downgrades a topic already covered", () => {
  const course = makeCourse(["covered", "not_started", "not_started"]);
  const next = applyCheckIn(course, {
    topicId: id(course, 1),
    outcome: "drifted",
    note: "Went back over cell structure",
    matchedTopicIds: [id(course, 0)],
  });

  assert.equal(next.topics[0].status, "covered");
});

/* ------------------------------------------------------------------ gaps --- */

test("Gaps lists missed first, then shaky, preserving syllabus order", () => {
  const course = makeCourse(["shaky", "missed", "shaky", "missed"]);
  const result = gaps(course.topics);

  assert.deepEqual(
    result.map((t) => t.title),
    ["Topic 2", "Topic 4", "Topic 1", "Topic 3"],
  );
});

test("Gaps is empty when nothing has been missed or marked shaky", () => {
  const course = makeCourse(["covered", "not_started"]);
  assert.equal(gaps(course.topics).length, 0);
});

/* ---------------------------------------------------------- catch-up plan --- */

test("Every gap gets at least five minutes and the slices sum exactly", () => {
  const course = makeCourse(["missed", "missed", "missed", "shaky", "shaky"]);
  const plan = buildPlan(gaps(course.topics), 30);

  assert.equal(plan.slices.length, 5);
  assert.ok(plan.slices.every((s) => s.minutes >= MIN_SLICE_MINUTES));
  assert.equal(
    plan.slices.reduce((sum, s) => sum + s.minutes, 0),
    30,
  );
});

test("Missed topics receive at least as much spare time as shaky ones", () => {
  const course = makeCourse(["missed", "missed", "missed", "shaky"]);
  const plan = buildPlan(gaps(course.topics), 25);

  const missed = plan.slices.filter((s) => s.status === "missed").map((s) => s.minutes);
  const shaky = plan.slices.filter((s) => s.status === "shaky").map((s) => s.minutes);

  assert.equal(plan.slices.reduce((sum, s) => sum + s.minutes, 0), 25);
  assert.ok(Math.min(...missed) >= Math.max(...shaky));
});

test("Short time drops the lowest-priority gaps instead of squeezing them", () => {
  const course = makeCourse(["missed", "missed", "missed", "shaky", "shaky"]);
  const plan = buildPlan(gaps(course.topics), 15);

  assert.equal(plan.slices.length, 3);
  assert.equal(plan.dropped.length, 2);
  assert.ok(plan.slices.every((s) => s.minutes >= MIN_SLICE_MINUTES));
  assert.deepEqual(
    plan.dropped.map((t) => t.title),
    ["Topic 4", "Topic 5"],
  );
});

test("Under five minutes returns a clean too-short result", () => {
  const course = makeCourse(["missed"]);
  const plan = buildPlan(gaps(course.topics), 4);

  assert.equal(plan.slices.length, 0);
  assert.equal(plan.problem, "too-short");
});

test("No gaps returns a clean no-gaps result", () => {
  const plan = buildPlan([], 30);
  assert.equal(plan.slices.length, 0);
  assert.equal(plan.problem, "no-gaps");
});

test("Custom minutes still sum exactly, including odd numbers", () => {
  const course = makeCourse(["missed", "shaky", "shaky"]);
  for (const minutes of [7, 13, 17, 43, 60, 90]) {
    const plan = buildPlan(gaps(course.topics), minutes);
    assert.equal(
      plan.slices.reduce((sum, s) => sum + s.minutes, 0),
      minutes,
      `plan for ${minutes} minutes should sum to ${minutes}`,
    );
  }
});

/* ------------------------------------------------------- local AI-free bits --- */

test("Local parser strips bullets and numbering, keeps order, drops duplicates", () => {
  const text = [
    "1. Cell structure and organisation",
    "2) Cell cycle and cell division",
    "- Enzymes",
    "• Enzymes",
    "",
    "Nutrition in plants",
  ].join("\n");

  assert.deepEqual(parseSyllabusLocally(text), [
    "Cell structure and organisation",
    "Cell cycle and cell division",
    "Enzymes",
    "Nutrition in plants",
  ]);
});

test("Local parser does not let one giant paragraph become a topic", () => {
  const topics = parseSyllabusLocally("x".repeat(400));
  assert.equal(topics.length, 1);
  assert.ok(topics[0].length <= 160);
});

test("Local matcher finds the topics a drift note actually mentions", () => {
  const course = createCourse("Bio", [
    "Cell structure",
    "Enzymes",
    "Respiration",
    "Genetics and heredity",
  ]);
  const matched = matchTopicsLocally(course.topics, "I spent the time on enzymes and respiration");

  assert.equal(matched.length, 2);
  assert.equal(matched[0], course.topics[1].id);
  assert.equal(matched[1], course.topics[2].id);
});

test("Local matcher returns nothing for a note with no syllabus words", () => {
  const course = createCourse("Bio", ["Enzymes", "Respiration"]);
  assert.deepEqual(matchTopicsLocally(course.topics, "I scrolled my phone the whole time"), []);
});

/* ----------------------------------------------------------------- recap --- */

test("Recap invents nothing when no session has been logged", () => {
  const course = makeCourse(["not_started", "not_started"]);
  const recap = buildRecap(course);

  assert.ok(recap.lines[0].includes("Nothing logged yet"));
  assert.ok(recap.lines.join(" ").includes("Topic 1"));
  assert.equal(recap.lastSession, undefined);
});

test("Recap reports the last session, its note, and the next topic", () => {
  let course = makeCourse(["not_started", "not_started", "not_started"]);
  course = applyCheckIn(course, {
    topicId: id(course, 0),
    outcome: "partly",
    note: "Only got through the diagram",
    at: new Date("2026-12-10T18:00:00Z"),
  });

  const recap = buildRecap(course);
  const text = recap.lines.join(" ");

  assert.ok(text.includes("Topic 1"));
  assert.ok(text.includes("partly covered"));
  assert.ok(text.includes("Only got through the diagram"));
  assert.ok(text.includes("Topic 2"));
});

test("Recap says a drifted topic is waiting, rather than repeating it as new", () => {
  let course = makeCourse(["not_started", "not_started"]);
  course = applyCheckIn(course, { topicId: id(course, 0), outcome: "drifted" });

  const text = buildRecap(course).lines.join(" ");
  assert.ok(text.includes("Back to “Topic 1”"));
  assert.ok(text.includes("waiting, not lost"));
});

/* ----------------------------------------------------------------- misc --- */

test("Progress counts each status", () => {
  const course = makeCourse(["covered", "covered", "shaky", "missed", "not_started"]);
  const p = progress(course.topics);

  assert.equal(p.total, 5);
  assert.equal(p.covered, 2);
  assert.equal(p.shaky, 1);
  assert.equal(p.missed, 1);
  assert.equal(p.notStarted, 1);
  assert.equal(p.ratio, 0.4);
});

test("Reordering keeps each topic's status attached to it", () => {
  const course = makeCourse(["missed", "covered", "not_started"]);
  const moved = moveTopic(course, 2, 0);
  const titles: string[] = moved.topics.map((t: Topic) => t.title);

  assert.deepEqual(titles, ["Topic 3", "Topic 1", "Topic 2"]);
  assert.equal(moved.topics[1].status, "missed");
  assert.equal(moved.topics[2].status, "covered");
});

test("Adding topics appends them as not started", () => {
  const course = addTopics(makeCourse(["covered"]), ["  New topic  "]);
  assert.equal(course.topics[1].title, "New topic");
  assert.equal(course.topics[1].status, "not_started");
});

test("The missed sweep is stable when nothing has been studied", () => {
  const course = makeCourse(["not_started", "not_started"]);
  const swept = applyMissedSweep(course.topics);
  assert.deepEqual(
    swept.map((t) => t.status),
    ["not_started", "not_started"],
  );
});

/* --------------------------------------------------------------- summary --- */

console.log("");
console.log(`${passed} passed, ${failures.length} failed`);
if (failures.length > 0) {
  console.log("");
  process.exitCode = 1;
}
