"use client";

import { useActionState, useEffect, useState } from "react";

import { t, type Lang } from "@/lib/i18n.ts";

import { registerAction, type RegisterState } from "./actions.ts";

/** Reads (or creates) this browser's device id for the soft device check. */
export function useDeviceId(): string {
  const [did, setDid] = useState("");
  useEffect(() => {
    try {
      let v = localStorage.getItem("did");
      if (!v) {
        v = crypto.randomUUID();
        localStorage.setItem("did", v);
      }
      setDid(v);
    } catch {
      // Private mode: no device id. Not needed to register.
    }
  }, []);
  return did;
}

/** Test mode only (SHOW_LOGIN_LINKS=1): the login link, so nobody waits for email. */
export function TestModeLink({ href }: { href: string | null }) {
  return (
    <div className="test-mode">
      <strong>Test mode</strong>
      {href ? (
        <>
          <span>No email needed. This button only shows in test mode.</span>
          <a className="btn small" href={href}>
            Open the passport
          </a>
        </>
      ) : (
        <span>No passport uses that email.</span>
      )}
    </div>
  );
}

export function RegisterForm({ lang }: { lang: Lang }) {
  const s = t(lang);
  const did = useDeviceId();
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerAction, {});

  if (state.sentTo) {
    return (
      <div className="notice">
        <h2>{s.alreadyTitle}</h2>
        <p>{s.alreadyBody(state.sentTo)}</p>
        {state.devLink ? <TestModeLink href={state.devLink} /> : null}
      </div>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="did" value={did} />
      <label>
        {s.name}
        <input name="name" autoComplete="name" required maxLength={80} />
      </label>
      <label>
        {s.email}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        {s.interest}
        <select name="interest" defaultValue="">
          <option value="">—</option>
          {Object.entries(s.interests).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="check">
        <input type="checkbox" name="consent" value="yes" required />
        <span>{s.consent}</span>
      </label>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? s.submitting : s.submit}
      </button>
    </form>
  );
}
