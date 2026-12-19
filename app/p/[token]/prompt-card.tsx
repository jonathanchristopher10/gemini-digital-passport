"use client";

import { useRef, useState } from "react";

/**
 * One prompt. Every view, copy and "open in Gemini" is counted: this is the
 * client's key metric. sendBeacon survives the page switching to Gemini.
 *
 * Gemini is opened at its normal address with the prompt on the clipboard.
 * Whether a link can pre-fill the prompt is still to be confirmed.
 */
const GEMINI_URL = "https://gemini.google.com/app";

function track(promptId: number, kind: "view" | "copy" | "open") {
  const body = JSON.stringify({ promptId, kind });
  try {
    if (navigator.sendBeacon?.("/api/prompt-event", body)) return;
  } catch {
    // fall through to fetch
  }
  void fetch("/api/prompt-event", { method: "POST", body, keepalive: true }).catch(() => {});
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function PromptCard({
  id,
  title,
  body,
  labels,
}: {
  id: number;
  title: string;
  body: string;
  labels: { copy: string; copied: string; open: string };
}) {
  const [copied, setCopied] = useState(false);
  const viewed = useRef(false);

  return (
    <details
      className="prompt"
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open && !viewed.current) {
          viewed.current = true;
          track(id, "view");
        }
      }}
    >
      <summary>{title}</summary>
      <p>{body}</p>
      <div className="row">
        <button
          type="button"
          className="btn small secondary"
          onClick={async () => {
            if (await copyText(body)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }
            track(id, "copy");
          }}
        >
          {copied ? labels.copied : labels.copy}
        </button>
        <a
          className="btn small"
          href={GEMINI_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            void copyText(body);
            track(id, "open");
          }}
        >
          {labels.open}
        </a>
      </div>
    </details>
  );
}
