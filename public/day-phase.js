import { ufLocalMinute } from "./event-calendar.js";

// The Events page changes between day and night by itself, with the time in Gainesville.
// Day runs from 6 am to 6 pm. event-styles.css has the colours.
export function phaseAt(now = new Date()) {
  const hour = Number(ufLocalMinute(new Date(now)).slice(11, 13));
  return hour >= 6 && hour < 18 ? "day" : "night";
}
