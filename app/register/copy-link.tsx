"use client";

import { useState } from "react";

export function CopyLink({ url, label, done }: { url: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <p className="copy-url">{url}</p>
      <button
        type="button"
        className="btn-pill"
        onClick={() => {
          navigator.clipboard?.writeText(url).then(
            () => setCopied(true),
            () => {}, // blocked in some apps: the address above can be copied by hand
          );
        }}
      >
        {copied ? done : label}
      </button>
    </>
  );
}
