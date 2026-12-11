"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Hash routes in one document.
 *
 * Why not file routes: Anchor must work offline on a cheap Android phone. A
 * single cached document plus static assets makes airplane mode reliable, and
 * hash navigation still gives real back/forward, real links (`<a href="#/gaps">`)
 * and reload-to-screen.
 */
export type Route =
  | "today"
  | "gaps"
  | "syllabus"
  | "session"
  | "recap"
  | "plan"
  | "add"
  | "review";

const ROUTES: readonly Route[] = [
  "today",
  "gaps",
  "syllabus",
  "session",
  "recap",
  "plan",
  "add",
  "review",
];

/** Routes where the bottom navigation is hidden to keep the task focused. */
export const FOCUSED_ROUTES: readonly Route[] = ["session", "add", "review"];

export function serializeRoute(route: Route): string {
  return `#/${route}`;
}

export function parseRoute(hash: string): Route {
  const clean = hash.replace(/^#\/?/, "").split("?")[0].trim();
  return (ROUTES as readonly string[]).includes(clean) ? (clean as Route) : "today";
}

export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>("today");

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const navigate = useCallback((next: Route) => {
    const target = serializeRoute(next);
    if (window.location.hash === target) {
      // Same hash does not fire an event; make sure the screen is showing.
      setRoute(next);
      return;
    }
    window.location.hash = target;
  }, []);

  return [route, navigate];
}
