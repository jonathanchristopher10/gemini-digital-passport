"use client";

import { useActionState } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { TestModeLink, useDeviceId } from "../register/form.tsx";
import { ArrowIcon } from "../ui.tsx";
import { recoverAction, type RecoverState } from "./actions.ts";

export function RecoverForm({ lang }: { lang: Lang }) {
  const s = t(lang);
  const did = useDeviceId();
  const [state, action, pending] = useActionState<RecoverState, FormData>(recoverAction, {});

  if (state.sent) {
    return (
      <div className="form-card">
        <p>{s.recoverSent}</p>
        {state.devLink !== undefined ? <TestModeLink href={state.devLink} /> : null}
      </div>
    );
  }

  return (
    <form action={action} className="form-card">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="did" value={did} />
      <label className="field">
        <span className="field-label">{s.email}</span>
        <input name="email" type="email" inputMode="email" autoComplete="email" required placeholder={s.emailPh} />
      </label>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn-pill" type="submit" disabled={pending}>
        {s.recoverSend}
        {pending ? null : <ArrowIcon />}
      </button>
    </form>
  );
}
