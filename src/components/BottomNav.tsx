"use client";

import { serializeRoute, type Route } from "@/lib/route";
import { IconGaps, IconSyllabus, IconToday } from "./icons";

const ITEMS = [
  { route: "today" as Route, label: "Today", Icon: IconToday },
  { route: "gaps" as Route, label: "Gaps", Icon: IconGaps },
  { route: "syllabus" as Route, label: "Syllabus", Icon: IconSyllabus },
];

export default function BottomNav({ route, gapCount }: { route: Route; gapCount: number }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur"
    >
      <ul className="mx-auto grid max-w-app grid-cols-3 gap-1 px-3 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2">
        {ITEMS.map(({ route: itemRoute, label, Icon }) => {
          const active = route === itemRoute;
          const badge = itemRoute === "gaps" ? gapCount : 0;

          return (
            <li key={itemRoute}>
              <a
                href={serializeRoute(itemRoute)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-control py-1.5 text-[11px] font-medium transition-colors ${
                  active ? "bg-primary-tint text-primary" : "text-muted hover:text-ink"
                }`}
              >
                <span className="relative">
                  <Icon size={22} />
                  {badge > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-1.5 min-w-[16px] rounded-full border border-white bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-white"
                    >
                      {badge}
                    </span>
                  )}
                </span>
                <span>
                  {label}
                  {badge > 0 && <span className="sr-only">, {badge} to recover</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
