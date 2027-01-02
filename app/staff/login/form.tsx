"use client";

import { useActionState, useState } from "react";

import { staffLoginAction, type LoginState } from "./actions.ts";

export function StaffLoginForm({ next, jobs }: { next: string; jobs: { value: string; name: string }[] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(staffLoginAction, {});
  // Kept here because a failed sign-in clears the form.
  const [job, setJob] = useState("");
  const [name, setName] = useState("");
  return (
    <form action={action} className="form">
      <input type="hidden" name="next" value={next} />
      <label>
        Booth or role
        <select name="job" value={job} onChange={(e) => setJob(e.target.value)} required>
          <option value="">Choose one</option>
          {jobs.map((j) => (
            <option key={j.value} value={j.value}>
              {j.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Name
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required maxLength={40} />
      </label>
      <label>
        Password
        <input name="passcode" type="password" autoComplete="off" required />
      </label>
      {state.error ? (
        <p className="error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="btn end" type="submit" disabled={pending}>
        Log in
      </button>
    </form>
  );
}
