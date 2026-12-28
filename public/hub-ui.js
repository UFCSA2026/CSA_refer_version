// Small helpers shared by the Student Hub's modules.
import { api, sessionKey } from "./members.js";

// Builds an element. Children are always added as text or nodes, never as HTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith("on")) node[key] = value;
    else if (key === "class") node.className = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat(3).filter((child) => child !== null && child !== undefined && child !== false && child !== ""));
  return node;
}
export const read = (view, more = {}) => api("hub?" + new URLSearchParams({ view, ...more }));
export const send = (action, body = {}) => api("hub", { action, ...body });
export const signedIn = () => Boolean(sessionStorage.getItem(sessionKey));

export const dayText = (day, zh, options = { weekday: "short", month: "short", day: "numeric" }) =>
  new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", { ...options, timeZone: "UTC" }).format(new Date(day + "T00:00Z"));
export const timeText = (time, zh) => new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date("2026-01-01T" + time + "Z"));
// "2026-09-01T18:30" in UF time, as people read it.
export const minuteText = (minute, zh) => dayText(minute.slice(0, 10), zh) + (zh ? " " : ", ") + timeText(minute.slice(11), zh);

export const errorText = (error, t) => ({
  login: t("Log in with your student account first.", "请先登录学生账号。"),
  unauthorized: t("Log in again to continue.", "登录已过期，请重新登录。"),
  profile: t("Finish your profile first, under My profile.", "请先在“我的资料”中完善个人资料。"),
  muted: t("Posting is disabled for your account.", "您的账号已被禁言。"),
  limit: t("That’s a lot at once. Wait a minute and try again.", "操作太频繁，请稍候一分钟再试。"),
  closed: t("This has already closed.", "已经结束了。"),
  soon: t("This hasn’t opened yet.", "还没有开始。"),
  missing: t("This is no longer here.", "内容已不存在。"),
  stale: t("Someone else changed this. Reload and try again.", "内容已被他人修改，请刷新后重试。"),
  invalid: t("Check the highlighted field.", "请检查标出的内容。"),
})[error.message] || t("Something went wrong. Please try again.", "操作失败，请重试。");

// A labelled field. `options` makes it a choice; type "textarea" a longer text.
export function field(label, name, { type = "text", options, hint, value = "", ...props } = {}) {
  const input = options ? el("select", { name, ...props }, options.map(([key, text]) => el("option", { value: key }, text)))
    : type === "textarea" ? el("textarea", { name, rows: 3, ...props }) : el("input", { name, type, ...props });
  if (type === "checkbox") input.checked = Boolean(value);
  else if (value !== "" || !options) input.value = value;
  return el("label", { class: "hub-field" + (type === "checkbox" ? " is-check" : "") }, el("span", {}, label), input, hint && el("small", {}, hint));
}
// Shows what went wrong under a form and marks the field the server names.
export function showError(form, error, t, words) {
  form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
  const bad = error.result?.field && form.elements[error.result.field], input = bad?.length && !bad.tagName ? bad[0] : bad;
  if (input) { input.setAttribute("aria-invalid", "true"); input.focus(); }
  form.querySelector("output").textContent = words || errorText(error, t);
}
// Runs one action at a time from a button.
export async function busy(button, work) {
  if (button.disabled) return;
  button.disabled = true;
  try { return await work(); } finally { button.disabled = false; }
}
export const shuffled = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
