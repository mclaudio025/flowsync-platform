"use client";

import { useEffect } from "react";

export function PwaRegistrar({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Service worker registration failure should never block storefront rendering.
    });
  }, [enabled]);

  return null;
}
