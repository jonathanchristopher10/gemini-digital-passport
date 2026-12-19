"use client";

import { useActionState } from "react";

import { staffLoginAction, type LoginState } from "./actions.ts";

export function StaffLoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(staffLoginAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <label>
        Desk or name
        <input name="label" placeholder="Prize desk 1" required />
      </label>
      <label>
        Passcode
        <input name="passcode" type="password" autoComplete="current-password" required />
      </label>
      {state.error ? <p className="error">{state.error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>
        Sign in
      </button>
    </form>
  );
}
