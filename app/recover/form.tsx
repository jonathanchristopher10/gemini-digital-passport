"use client";

import { useActionState } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { TestModeLink, useDeviceId } from "../register/form.tsx";
import { recoverAction, type RecoverState } from "./actions.ts";

export function RecoverForm({ lang }: { lang: Lang }) {
  const s = t(lang);
  const did = useDeviceId();
  const [state, action, pending] = useActionState<RecoverState, FormData>(recoverAction, {});

  if (state.sent) {
    return (
      <>
        <p className="notice">{s.recoverSent}</p>
        {state.devLink !== undefined ? <TestModeLink href={state.devLink} /> : null}
      </>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="did" value={did} />
      <label>
        {s.email}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={pending}>
        {s.recoverSend}
      </button>
    </form>
  );
}
