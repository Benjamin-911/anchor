"use client";

import { useEffect } from "react";
import { IconCheck, IconClose } from "./icons";

/**
 * Inline confirmation, announced politely to screen readers and dismissible.
 * No toasts that vanish before they are read.
 */
export default function Notice({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 7000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-5 flex animate-rise-in items-start gap-3 rounded-card border border-primary/20 bg-primary-tint px-4 py-3"
    >
      <span className="mt-0.5 text-primary">
        <IconCheck size={18} />
      </span>
      <p className="flex-1 text-[14px] leading-snug text-primary">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="-m-2 grid h-9 w-9 place-items-center rounded-full text-primary/70 transition-colors hover:bg-white/60 hover:text-primary"
      >
        <IconClose size={16} />
        <span className="sr-only">Dismiss</span>
      </button>
    </div>
  );
}
