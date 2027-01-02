"use client";

import { useRef, useState } from "react";

import { stockAction } from "./actions.ts";

/** The stock number, with a pencil that opens an editor. */
export function Stock({ id, name, left }: { id: number; name: string; left: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [was, setWas] = useState(left);
  const [draft, setDraft] = useState(String(left));
  const n = Number.parseInt(draft, 10) || 0;
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className="stock-btn"
        aria-label={`Edit ${name} stock`}
        onClick={() => {
          setWas(left);
          setDraft(String(left));
          dialog.current?.showModal();
        }}
      >
        {left}
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12l.8-3L9.5 2.3l2.2 2.2L5 11.2z" />
        </svg>
      </button>
      <dialog ref={dialog} className="stock-dialog" aria-label={`${name} stock`}>
        <form
          className="form"
          action={async (form) => {
            await stockAction(form);
            close();
          }}
        >
          <h2>{name}</h2>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="was" value={was} />
          <label>
            Stock left
            <span className="stepper">
              <button type="button" aria-label="One less" onClick={() => setDraft(String(Math.max(0, n - 1)))}>
                −
              </button>
              <input
                name="left"
                inputMode="numeric"
                value={draft}
                onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 5))}
                required
              />
              <button type="button" aria-label="One more" onClick={() => setDraft(String(n + 1))}>
                +
              </button>
            </span>
          </label>
          <div className="stack tight">
            <button className="btn" type="submit">
              Save stock
            </button>
            <button className="btn light" type="button" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
