"use client";

/** Clears this browser's copy of the card too, so the next tap can't restore it. */
export function SignOut({ label }: { label: string }) {
  return (
    <form
      method="post"
      action="/auth/signout"
      onSubmit={() => {
        try {
          localStorage.removeItem("pid");
        } catch {
          // private mode: nothing stored
        }
      }}
    >
      <button type="submit" className="text-btn quiet">
        {label}
      </button>
    </form>
  );
}
