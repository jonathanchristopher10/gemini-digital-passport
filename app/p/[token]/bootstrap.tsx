"use client";

import { useEffect } from "react";

/**
 * Keeps the guest recognisable later (pattern from the earlier prototype):
 *   1. copy the token from the URL into localStorage (the stamp page's backup)
 *   2. make a device id if there isn't one
 *   3. ask the server to (re)set the cookie; Safari caps JS cookies at 7 days
 *   4. register the offline stamp queue
 * Only the token and device id go in localStorage, nothing personal.
 */
export function PassportBootstrap() {
  useEffect(() => {
    const token = window.location.pathname.split("/").filter(Boolean)[1];
    if (!token) return;

    let did: string | null = null;
    try {
      localStorage.setItem("pid", token);
      did = localStorage.getItem("did");
      if (!did) {
        did = crypto.randomUUID();
        localStorage.setItem("did", did);
      }
    } catch {
      // Private mode: the cookie and the URL still work.
    }

    void fetch("/api/session/restore", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pid: token, did }),
    }).catch(() => {});

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => reg.active?.postMessage("drain"))
        .catch(() => {});
    }
  }, []);

  return null;
}
