"use client";

/** Test mode only: forget this guest on this browser and register a new one. */
export function StartOver() {
  return (
    <div className="test-mode">
      <strong>Test mode</strong>
      <span>Start again at 0/5 as a new guest on this browser.</span>
      <button
        type="button"
        className="btn small secondary"
        onClick={() => {
          try {
            localStorage.removeItem("pid");
          } catch {
            // private mode: nothing stored
          }
          window.location.href = "/api/dev/forget";
        }}
      >
        Start over as a new guest
      </button>
    </div>
  );
}
