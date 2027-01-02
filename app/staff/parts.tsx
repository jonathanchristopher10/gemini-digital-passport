import { Check, Cross } from "../ui.tsx";
import { signOutAction } from "./login/actions.ts";

/** Top line of every crew screen: who or where, and the way out. */
export function CrewBar({ label, back }: { label: string; back?: string }) {
  return (
    <div className="bar">
      <span>{label}</span>
      {back ? (
        <a className="text-btn" href={back}>
          Back
        </a>
      ) : (
        <form action={signOutAction}>
          <button type="submit" className="text-btn">
            Log out
          </button>
        </form>
      )}
    </div>
  );
}

const NOTES: Record<string, [ok: boolean, title: string, text: string]> = {
  created: [true, "Stamp added", ""],
  duplicate: [false, "Already stamped here", "Nothing was added."],
  ok: [true, "Redeemed", "Hand over the gift."],
  already: [false, "Already redeemed", "Don't give a second one."],
  not_eligible: [false, "Not enough stamps yet", "Nothing was redeemed."],
  out_of_stock: [false, "Out of stock", "Nothing was redeemed."],
  tier_closed: [false, "Turned off by admin", "Nothing was redeemed."],
  off: [false, "Turned off by admin", "Nothing was added."],
  forbidden: [false, "Not your booth or prize", "Nothing was changed."],
  expired: [false, "QR code expired", "Ask the guest to show it live, not a screenshot."],
  unknown: [false, "Guest not found", "Nothing was changed."],
};

/** What just happened, in green or red. */
export function Note({ result, guest }: { result?: string; guest?: string }) {
  const note = result ? NOTES[result] : undefined;
  if (!note) return null;
  const [ok, title, text] = note;
  return (
    <div className={`note ${ok ? "ok" : "stop"}`} role="status">
      <i>{ok ? <Check size={16} /> : <Cross size={16} />}</i>
      <span>
        <b>{title}</b>
        {[guest && /^[A-Z0-9]{6}$/.test(guest) ? `Guest ${guest}.` : "", text].filter(Boolean).join(" ")}
      </span>
    </div>
  );
}
