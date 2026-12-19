/**
 * Station icons for the progress arc and the stamp page (from the earlier
 * prototype). 24x24 solid paths so they read at small sizes on dark circles.
 *
 * A station gets its icon from a keyword in its name, else its position.
 * Renaming a station in the database is enough to change its icon.
 */

export type IconName = "run" | "strength" | "endurance" | "bolt" | "target" | "star";

export const ICON_PATHS: Record<IconName, string> = {
  run: "M15.2 3.4a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0zM9.9 7.1l3.5-1.2c.9-.3 1.9.1 2.3.9l1.2 2.2 2.6 1a1.1 1.1 0 0 1-.7 2.1l-3-1.1c-.4-.2-.8-.5-1-.9l-.5-.9-1.3 3.4 2.6 2.6c.3.3.5.7.5 1.2l.4 4.1a1.2 1.2 0 0 1-2.3.3l-.9-3.8-3.2-2.9-1.5 3.2-3.2 2.7a1.2 1.2 0 0 1-1.6-1.7l2.8-2.5 2.4-6.1-1.5.5-1.3 2a1.1 1.1 0 1 1-1.9-1.2l1.5-2.4c.3-.4.7-.7 1.1-.9z",
  strength:
    "M4.2 9.1h1.6v5.8H4.2a1.1 1.1 0 0 1-1.1-1.1v-3.6c0-.6.5-1.1 1.1-1.1zm2.9-1.4h1.7c.6 0 1.1.5 1.1 1.1v6.4c0 .6-.5 1.1-1.1 1.1H7.1c-.6 0-1.1-.5-1.1-1.1V8.8c0-.6.5-1.1 1.1-1.1zm3.6 3.2h6.6v2.2h-6.6zm7.7-3.2h1.7c.6 0 1.1.5 1.1 1.1v6.4c0 .6-.5 1.1-1.1 1.1h-1.7c-.6 0-1.1-.5-1.1-1.1V8.8c0-.6.5-1.1 1.1-1.1zm4.5 1.4c.6 0 1.1.5 1.1 1.1v3.6c0 .6-.5 1.1-1.1 1.1h-1.6V9.1z",
  endurance:
    "M12 20.4l-1.3-1.2C6.1 15.1 3.2 12.5 3.2 9.3 3.2 6.7 5.3 4.6 7.9 4.6c1.5 0 2.9.7 3.8 1.8l.3.4.3-.4c.9-1.1 2.3-1.8 3.8-1.8 2.6 0 4.7 2.1 4.7 4.7 0 3.2-2.9 5.8-7.5 9.9z",
  bolt: "M13.4 2L5 13.2h5.2L9.9 22l8.6-11.5h-5.4z",
  target:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6zm0 3.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z",
  star: "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z",
};

const KEYWORDS: [RegExp, IconName][] = [
  [/ski|speed|energy|bolt/i, "bolt"],
  [/sled|push|run|sprint|lari/i, "run"],
  [/row|endur|cardio|heart|stamina/i, "endurance"],
  [/carry|farmer|strength|lift|weight|power/i, "strength"],
  [/wall|ball|aim|target|skill/i, "target"],
];

const DEFAULT_ORDER: IconName[] = ["bolt", "run", "endurance", "strength", "target", "star"];

export function iconForBooth(name: string, index: number): IconName {
  for (const [pattern, icon] of KEYWORDS) if (pattern.test(name)) return icon;
  return DEFAULT_ORDER[index % DEFAULT_ORDER.length];
}
