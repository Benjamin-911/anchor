"use client";

import { useMemo, useState, type ReactNode } from "react";
import ScreenHeader from "@/components/ScreenHeader";
import {
  IconArrowLeft,
  IconArrowDown,
  IconArrowUp,
  IconCheck,
  IconPlus,
  IconTrash,
} from "@/components/icons";
import { makeId } from "@/lib/logic";
import type { Course, Draft } from "@/lib/types";

function RowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-neutralTint hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

export default function ReviewTopicsScreen({
  draft,
  existing,
  onSave,
  onCancel,
}: {
  draft: Draft;
  existing: Course | null;
  onSave: (title: string, topics: string[]) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(draft.title);
  const [rows, setRows] = useState(draft.topics);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filled = useMemo(() => rows.filter((row) => row.title.trim().length > 0), [rows]);

  const replacing =
    existing !== null &&
    (existing.sessions.length > 0 ||
      existing.topics.some((topic) => topic.status !== "not_started"));

  function update(id: string, value: string) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, title: value } : row)));
  }

  function move(index: number, direction: -1 | 1) {
    setRows((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function remove(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
    if (editingId === id) setEditingId(null);
  }

  function addRow() {
    const id = makeId();
    setRows((current) => [...current, { id, title: "" }]);
    setEditingId(id);
  }

  function save() {
    const titles = rows.map((row) => row.title.trim()).filter(Boolean);
    if (titles.length === 0) {
      setError("Add at least one topic before saving.");
      return;
    }
    onSave(title.trim() || "My syllabus", titles);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="animate-rise-in"
    >
      <button
        type="button"
        onClick={onCancel}
        className="mb-5 inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-muted hover:text-ink"
      >
        <IconArrowLeft size={16} />
        Back
      </button>

      <ScreenHeader
        title="Review topics"
        intro={
          draft.source === "local"
            ? "Read on this device. Fix anything that does not look like a topic."
            : "Read with AI. Check that nothing was invented or missed."
        }
      />

      <section className="card p-4">
        <label htmlFor="course-title" className="block text-[13px] font-medium text-muted">
          Course name
        </label>
        <input
          id="course-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={80}
          placeholder="e.g. WASSCE Biology"
          className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2.5 font-serif text-[19px] leading-snug"
        />
      </section>

      <div className="mt-5 flex items-baseline justify-between">
        <h2 className="eyebrow">Topics · {filled.length}</h2>
        <p className="text-[12px] text-muted">Tap a topic to edit it</p>
      </div>

      <ol className="mt-3 space-y-2">
        {rows.map((row, index) => {
          const editing = editingId === row.id;
          const position = index + 1;

          return (
            <li key={row.id} className="card px-2 py-2">
              <div className="flex items-start gap-1">
                <span
                  aria-hidden="true"
                  className="mt-2.5 w-5 shrink-0 text-right text-[12px] tabular-nums text-muted"
                >
                  {position}
                </span>

                {editing ? (
                  <>
                    <label htmlFor={`topic-${row.id}`} className="sr-only">
                      Topic {position}
                    </label>
                    <input
                      id={`topic-${row.id}`}
                      value={row.title}
                      onChange={(event) => update(row.id, event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          setEditingId(null);
                        }
                      }}
                      autoFocus
                      maxLength={160}
                      placeholder="Type the topic"
                      className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-line bg-white px-1.5 py-1.5 text-[15px] leading-snug"
                    />
                    <RowButton
                      label={`Done editing topic ${position}`}
                      onClick={() => setEditingId(null)}
                    >
                      <IconCheck size={16} />
                    </RowButton>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditingId(row.id)}
                      aria-label={`Edit topic ${position}: ${row.title || "empty"}`}
                      className="min-h-[40px] min-w-0 flex-1 rounded-lg px-1.5 py-2 text-left text-[15px] leading-snug transition-colors hover:bg-neutralTint/60"
                    >
                      {row.title.trim() ? (
                        row.title
                      ) : (
                        <span className="text-muted">Tap to type a topic</span>
                      )}
                    </button>
                    <RowButton
                      label={`Move topic ${position} up`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <IconArrowUp size={16} />
                    </RowButton>
                    <RowButton
                      label={`Move topic ${position} down`}
                      disabled={index === rows.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <IconArrowDown size={16} />
                    </RowButton>
                    <RowButton label={`Delete topic ${position}`} onClick={() => remove(row.id)}>
                      <IconTrash size={16} />
                    </RowButton>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={addRow}
        className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-control border border-dashed border-muted/40 px-4 py-2.5 text-[14px] font-medium text-muted transition-colors hover:border-primary hover:text-primary"
      >
        <IconPlus size={16} />
        Add a topic
      </button>

      {replacing && (
        <div className="mt-5 rounded-card border border-shaky/25 bg-shakyTint px-4 py-3">
          <p className="text-[13px] leading-relaxed text-shaky">
            Saving replaces your current syllabus and its check-in history. That cannot be undone.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-[13.5px] font-medium text-missed">
          {error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto max-w-app px-5 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
          <button type="submit" disabled={filled.length === 0} className="btn-primary">
            {replacing
              ? "Replace and save"
              : `Save ${filled.length} topic${filled.length === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </form>
  );
}
