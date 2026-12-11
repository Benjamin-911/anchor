"use client";

import { useEffect, useState } from "react";
import { IconWifiOff } from "@/components/icons";

/**
 * Registers the service worker and shows one honest line when the connection
 * drops. The banner only appears once a worker is actually in control, so it
 * never promises offline behaviour that has not been installed yet.
 */
export default function Pwa() {
  const [offline, setOffline] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined") return;

    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);

    if (!("serviceWorker" in navigator)) return () => window.removeEventListener("online", sync);

    if (navigator.serviceWorker.controller) setReady(true);
    const onController = () => setReady(true);
    navigator.serviceWorker.addEventListener("controllerchange", onController);

    // Dev keeps its own cache-busting story; the worker is for the built app.
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // No worker is a degraded app, not a broken one.
      });
    }

    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      navigator.serviceWorker.removeEventListener("controllerchange", onController);
    };
  }, []);

  if (!offline || !ready) return null;

  return (
    <div
      role="status"
      className="mb-5 flex items-start gap-2.5 rounded-card border border-line bg-neutralTint px-4 py-3"
    >
      <span className="mt-0.5 shrink-0 text-muted">
        <IconWifiOff size={16} />
      </span>
      <p className="text-[13px] leading-relaxed text-ink">
        <span className="font-medium">Offline.</span> Anchor still works here — check-ins stay on this
        device until you are back.
      </p>
    </div>
  );
}
