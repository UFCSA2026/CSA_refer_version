import { ufLocalMinute } from "./event-calendar.js";

// The Events page changes its sky with the time of day in Gainesville. event-styles.css has the colours.
export const phases = {
  dawn: { from: 0, name: ["Before dawn", "凌晨"], icon: `<path d="M16 4a8 8 0 1 0 5 13A9 9 0 0 1 16 4Z"/><path d="m5 3 .8 1.7L7.5 5.5l-1.7.8L5 8l-.8-1.7L2.5 5.5l1.7-.8Z"/>` },
  morning: { from: 6, name: ["Morning", "早上"], icon: `<path d="M6 17a6 6 0 0 1 12 0Z"/><path d="M2 20h20M12 4v4M4 9l2.5 2M20 9l-2.5 2" fill="none"/>` },
  noon: { from: 11, name: ["Noon", "中午"], icon: `<circle cx="12" cy="12" r="5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2 2M17.4 17.4l2 2M4.6 19.4l2-2M17.4 6.6l2-2" fill="none"/>` },
  afternoon: { from: 14, name: ["Afternoon", "下午"], icon: `<circle cx="9" cy="9" r="4.5"/><path d="M9 1v1.5M1 9h1.5M3.3 3.3l1 1M14.7 3.3l-1 1" fill="none"/><path d="M8 20a3.5 3.5 0 0 1 .5-7 5 5 0 0 1 9.3 1.5A2.8 2.8 0 0 1 18 20Z"/>` },
  evening: { from: 18, name: ["Evening", "晚上"], icon: `<path d="M12 1v3M12 17v5M8.5 4h7M8.5 17h7" fill="none"/><ellipse cx="12" cy="10.5" rx="8" ry="6.5"/>` },
};
const names = Object.keys(phases);
export function phaseAt(now = new Date()) {
  const hour = Number(ufLocalMinute(new Date(now)).slice(11, 13));
  return names.findLast((name) => phases[name].from <= hour);
}

export function phasePicker(lang, phase) {
  const zh = lang === "zh";
  return `<div class="wrap day-picker" role="group" aria-label="${zh ? "页面时段" : "Time of day"}">${names.map((name) => `<button type="button" data-phase-choice="${name}" aria-pressed="${name === phase}">
    <svg viewBox="0 0 24 24" aria-hidden="true">${phases[name].icon}</svg><span>${phases[name].name[+zh]}</span></button>`).join("")}</div>`;
}

// A visitor's choice lasts until they leave the page. Choosing the present time follows the clock again.
let chosen;
export function showPhase(container, now = new Date()) {
  const real = phaseAt(now), phase = chosen || real;
  container.dataset.phase = phase;
  for (const button of container.querySelectorAll("[data-phase-choice]")) {
    button.setAttribute("aria-pressed", String(button.dataset.phaseChoice === phase));
    button.toggleAttribute("data-now", button.dataset.phaseChoice === real);
    button.onclick = () => {
      chosen = button.dataset.phaseChoice === phaseAt() ? undefined : button.dataset.phaseChoice;
      showPhase(container);
    };
  }
}
