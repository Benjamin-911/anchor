"use client";

import { useCallback, useEffect, useState } from "react";
import {
  addTopics as addTopicsToCourse,
  applyCheckIn,
  moveTopic as moveTopicInCourse,
  removeTopic as removeTopicFromCourse,
  renameCourse as renameCourseInCourse,
  renameTopic as renameTopicInCourse,
  type CheckInInput,
} from "./logic";
import { createSampleCourse } from "./sample";
import { clearCourse, loadCourse, saveCourse, type SaveResult } from "./storage";
import type { Course } from "./types";

export type StorageProblem = "corrupt" | "unavailable" | null;

export interface CourseActions {
  checkIn: (input: CheckInInput) => Course | null;
  addTopics: (titles: string[]) => void;
  renameTopic: (id: string, title: string) => void;
  removeTopic: (id: string) => void;
  moveTopic: (from: number, to: number) => void;
  renameCourse: (title: string) => void;
  loadSample: () => void;
  setCourse: (course: Course) => void;
  startOver: () => void;
  dismissProblem: () => void;
}

export interface CourseState {
  hydrated: boolean;
  course: Course | null;
  problem: StorageProblem;
  actions: CourseActions;
}

/**
 * Owns the single course object and keeps localStorage in step with it.
 * Every mutation is written immediately: there is no "save" button to forget,
 * because a half-finished session is exactly what this app is for.
 */
export function useCourse(): CourseState {
  const [course, setCourseState] = useState<Course | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [problem, setProblem] = useState<StorageProblem>(null);

  useEffect(() => {
    const result = loadCourse();
    if (result.status === "ok") {
      setCourseState(result.course);
    } else if (result.status === "corrupt") {
      setProblem("corrupt");
      clearCourse();
    }
    setHydrated(true);
  }, []);

  // Keep a second tab honest if the learner has Anchor open twice.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== "anchor:course") return;
      const result = loadCourse();
      if (result.status === "ok") setCourseState(result.course);
      if (result.status === "empty") setCourseState(null);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const commit = useCallback((next: Course): Course => {
    setCourseState(next);
    const outcome: SaveResult = saveCourse(next);
    setProblem(outcome === "unavailable" ? "unavailable" : null);
    return next;
  }, []);

  const checkIn = useCallback(
    (input: CheckInInput): Course | null => {
      if (!course) return null;
      return commit(applyCheckIn(course, input));
    },
    [course, commit],
  );

  const addTopics = useCallback(
    (titles: string[]) => {
      if (!course) return;
      commit(addTopicsToCourse(course, titles));
    },
    [course, commit],
  );

  const renameTopic = useCallback(
    (id: string, title: string) => {
      if (!course) return;
      commit(renameTopicInCourse(course, id, title));
    },
    [course, commit],
  );

  const removeTopic = useCallback(
    (id: string) => {
      if (!course) return;
      commit(removeTopicFromCourse(course, id));
    },
    [course, commit],
  );

  const moveTopic = useCallback(
    (from: number, to: number) => {
      if (!course) return;
      commit(moveTopicInCourse(course, from, to));
    },
    [course, commit],
  );

  const renameCourse = useCallback(
    (title: string) => {
      if (!course) return;
      commit(renameCourseInCourse(course, title));
    },
    [course, commit],
  );

  const loadSample = useCallback(() => {
    setProblem(null);
    commit(createSampleCourse());
  }, [commit]);

  const startOver = useCallback(() => {
    clearCourse();
    setCourseState(null);
    setProblem(null);
  }, []);

  const dismissProblem = useCallback(() => setProblem(null), []);

  const actions: CourseActions = {
    checkIn,
    addTopics,
    renameTopic,
    removeTopic,
    moveTopic,
    renameCourse,
    loadSample,
    setCourse: commit,
    startOver,
    dismissProblem,
  };

  return { hydrated, course, problem, actions };
}
