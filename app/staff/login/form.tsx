"use client";

import { useActionState } from "react";

import { staffLoginAction, type LoginState } from "./actions.ts";

export function StaffLoginForm({
  next,
  stations,
}: {
  next: string;
  stations: { id: number; name: string }[];
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(staffLoginAction, {});
  return (
    <form action={action} className="card">
      <input type="hidden" name="next" value={next} />
      <label>
        Your name
        <input name="name" autoComplete="name" placeholder="e.g. Budi" required maxLength={40} />
      </label>
      <label>
        Passcode
        <input name="passcode" type="password" autoComplete="current-password" required />
      </label>
      <label>
        Your station (station crew only)
        <select name="booth" defaultValue="0">
          <option value="0">Not at a station (prize crew or admin)</option>
          {stations.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={pending}>
        Sign in
      </button>
    </form>
  );
}
