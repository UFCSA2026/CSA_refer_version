import { ufLocalMinute } from "./event-calendar.js";

// The Events page follows the time of day in Gainesville by itself: 凌晨, 早上, 中午, 下午, 晚上.
// Each look starts at this hour. event-styles.css has the colours.
export const phases = { dawn: 0, morning: 6, noon: 11, afternoon: 14, evening: 18 };
export function phaseAt(now = new Date()) {
  const hour = Number(ufLocalMinute(new Date(now)).slice(11, 13));
  return Object.keys(phases).findLast((name) => phases[name] <= hour);
}
