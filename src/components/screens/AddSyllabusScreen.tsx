"use client";

import { useRef, useState } from "react";
import ScreenHeader from "@/components/ScreenHeader";
import { IconArrowLeft, IconCamera, IconLock } from "@/components/icons";
import { AIError, parseSyllabusPhoto, parseSyllabusText, type ParseSource } from "@/lib/ai";
import { downscaleImage } from "@/lib/image";
import { serializeRoute } from "@/lib/route";

export default function AddSyllabusScreen({
  onParsed,
}: {
  onParsed: (topics: string[], source: ParseSource) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<null | "text" | "photo">(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function buildFromText() {
    const trimmed = text.trim();
    if (trimmed.length < 8) {
      setError("Paste at least a few lines of your syllabus first.");
      textareaRef.current?.focus();
      return;
    }

    setError(null);
    setBusy("text");
    setStatus("Building your topic list…");
    try {
      const result = await parseSyllabusText(trimmed);
      if (result.topics.length === 0) {
        setError("No topics found in that text. Try putting one topic on each line.");
        return;
      }
      onParsed(result.topics, result.source);
    } finally {
      setBusy(null);
      setStatus("");
    }
  }

  async function buildFromPhoto(file: File) {
    setError(null);
    setBusy("photo");
    setStatus("Reading your photo…");

    try {
      const dataUrl = await downscaleImage(file);
      setStatus("Reading your photo… this can take a moment.");
      const result = await parseSyllabusPhoto(dataUrl);
      onParsed(result.topics, result.source);
    } catch (error) {
      const message =
        error instanceof AIError && (error.status === 501 || error.status === 503)
          ? "Photo reading is switched off on this copy of Anchor: it needs the optional AI helper. Paste the text instead — that is read on your device."
          : error instanceof AIError && error.status === 429
            ? "The AI helper is busy right now. Wait a minute and try again, or paste the text."
            : "That photo could not be read. Try a clearer, closer photo of the page — or paste the text instead.";
      setError(message);
      textareaRef.current?.focus();
    } finally {
      setBusy(null);
      setStatus("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="animate-rise-in">
      <a
        href={serializeRoute("syllabus")}
        className="mb-5 inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-muted hover:text-ink"
      >
        <IconArrowLeft size={16} />
        Syllabus
      </a>

      <ScreenHeader
        title="Add your syllabus"
        intro="Paste the topic list, or photograph the page. You will review every topic before anything is saved."
      />

      <section className="card p-4">
        <label htmlFor="syllabus-text" className="block text-[15px] font-medium">
          Paste your syllabus
        </label>
        <p id="syllabus-text-hint" className="mt-1 text-[13px] leading-snug text-muted">
          One topic per line works best. Numbering and bullet points are fine.
        </p>
        <textarea
          id="syllabus-text"
          ref={textareaRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={7}
          aria-describedby="syllabus-text-hint"
          placeholder={"1. Cell structure and organisation\n2. Enzymes\n3. Respiration"}
          className="mt-2 w-full resize-y rounded-control border border-line bg-surface px-3 py-2.5 text-[15px] leading-relaxed placeholder:text-muted/70"
        />
        <button
          type="button"
          onClick={buildFromText}
          disabled={busy !== null}
          className="btn-primary mt-3"
        >
          {busy === "text" ? "Building your list…" : "Build my topic list"}
        </button>
      </section>

      <div className="my-4 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[12px] uppercase tracking-[0.14em] text-muted">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <section className="card p-4">
        <h2 className="text-[16px] font-medium">Use a photo of the page</h2>
        <p className="mt-1 text-[13px] leading-snug text-muted">
          A clear, straight-on photo works best. It is resized on your phone before anything is
          sent.
        </p>
        <label className="btn-secondary mt-3 cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy !== null}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void buildFromPhoto(file);
            }}
          />
          <IconCamera size={18} />
          {busy === "photo" ? "Reading your photo…" : "Choose a photo"}
        </label>
      </section>

      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-[13px] text-muted">
        {status}
      </p>

      {error && (
        <div role="alert" className="rounded-card border border-shaky/25 bg-shakyTint px-4 py-3">
          <p className="text-[13.5px] leading-relaxed text-shaky">{error}</p>
        </div>
      )}

      <div className="mt-6 flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
        <span className="mt-0.5 shrink-0">
          <IconLock size={14} />
        </span>
        <p>
          Reading a photo or messy text uses Google&apos;s Gemini API. Only the text or photo you
          give it here is sent, it is not stored, and no account is involved. Clean text is read on
          the device itself.
        </p>
      </div>
    </div>
  );
}
