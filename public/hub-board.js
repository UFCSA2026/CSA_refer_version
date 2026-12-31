// The Student Hub at a glance: the same places as the painted campus, with everything new on one page.
import { schedule } from "./event-calendar.js";
import { art } from "./hub-art.js";
import { stallUrl, viewSwitch } from "./hub-page.js";
import { dayText, el, timeText } from "./hub-ui.js";

// `home` is what the server says is new, or nothing while that is still on its way.
export function board(root, { lang, t, tr, stalls, home, upcoming }) {
  const zh = lang === "zh", { news = [], counts = {}, latest = {} } = home || {}, place = (key) => stalls.find(([name]) => name === key);
  const name = (key) => t(...place(key)[1]), about = (key) => t(...place(key)[2]), more = (href, words) => el("a", { class: "hub-more", href }, words + " →");
  const head = (title, href, words) => el("div", { class: "board-head" }, el("h2", {}, title), href && more(href, words));
  const quiet = (words) => el("p", { class: "board-quiet" }, home ? words : t("Loading…", "加载中…"));
  const day = (day) => el("time", { datetime: day }, el("b", {}, Number(day.slice(8))), dayText(day, zh, { month: "short" }));

  const date = new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", { dateStyle: "medium" });
  const notes = news.slice(0, 4).map(({ title, body, created, pinned }, i) => el("li", { class: i ? "" : "is-first" }, el("a", { href: stallUrl(lang, "news") },
    el("small", {}, pinned && el("b", {}, t("Pinned", "置顶")), date.format(created)), el("strong", { dir: "auto" }, tr(title)), !i && tr(body) && el("span", { dir: "auto" }, tr(body)))));
  const events = upcoming.slice(0, 4).map((event) => {
    const { start } = schedule(event);
    return el("li", {}, el("a", { href: `/${lang}/events` }, day(event.day), el("span", {}, el("strong", {}, tr(event.title)), el("small", {}, dayText(event.day, zh, { weekday: "long" }) + (/^\d\d:\d\d$/.test(start) ? (zh ? " " : ", ") + timeText(start, zh) : "")))));
  });
  // What the board is running, with what to do about it.
  const running = [["vote", t("Cast your vote", "去投票")], ["raffle", t("Enter the raffle", "去抽奖")], ["survey", t("Take the survey", "填问卷")]].map(([key, action]) => {
    const total = counts[key] || 0;
    return el("a", { class: total ? "is-open" : "", href: stallUrl(lang, key) }, el("b", {}, total), el("span", {}, el("small", {}, name(key)),
      el("strong", { dir: "auto" }, total ? tr(latest[key]) : home ? t("Nothing open right now", "暂时没有") : "…"), el("em", {}, (total ? action : t("See past ones", "看看往期")) + " →")));
  });
  const said = { forum: latest.forum, buddy: latest.buddy, market: latest.market, eats: latest.eats && t("This month’s favorite: ", "本月人气：") + tr(latest.eats), carpool: latest.carpool && `${latest.carpool.from} → ${latest.carpool.to}, ${dayText(latest.carpool.day, zh)}` };
  const talk = ["forum", "buddy", "carpool", "market", "eats"].map((key) => {
    const link = el("a", { href: stallUrl(lang, key) }, el("span", {}, el("strong", {}, name(key), counts[key] > 0 && el("b", {}, t(`${counts[key]} open`, `${counts[key]} 条`))), el("small", { dir: "auto" }, said[key] || about(key))));
    link.insertAdjacentHTML("afterbegin", art(key));
    return el("li", {}, link);
  });
  const game = el("a", { class: "board-game", href: stallUrl(lang, "games") }, el("i", { "aria-hidden": "true" }), el("span", {}, el("strong", {}, t("Red Envelope Rain", "抢红包")),
    el("small", {}, latest.games ? t(`This week’s best: ${latest.games}`, `本周最高分：${latest.games}`) : about("games"))), el("em", {}, t("Play", "开始玩")));

  const top = el("div", { class: "board-top" }, el("h1", {}, t("Student Hub", "学生中心")), el("p", {}, dayText(new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()), zh, { weekday: "long", month: "long", day: "numeric" })));
  top.insertAdjacentHTML("beforeend", viewSwitch(lang, true));
  // Keyboard users stay on the switch when the news arrives.
  const held = root.contains(document.activeElement) && document.activeElement.getAttribute("href");
  root.replaceChildren(top, el("div", { class: "board-grid" },
    el("section", { class: "board-news" }, head(name("news"), stallUrl(lang, "news"), t("All news", "全部公告")), notes.length ? el("ol", {}, notes) : quiet(t("No announcements right now.", "暂时没有公告。"))),
    el("section", { class: "board-dates" }, head(t("Coming up", "近期活动"), `/${lang}/events`, t("Calendar", "活动日历")), events.length ? el("ol", {}, events) : el("p", { class: "board-quiet" }, t("New dates are on the way.", "新活动正在筹备中。"))),
    el("section", { class: "board-open" }, head(t("Open now", "正在进行")), el("div", {}, running)),
    el("section", { class: "board-talk" }, head(t("From students", "同学动态")), el("ul", {}, talk)), game));
  if (held) root.querySelector(`a[href="${CSS.escape(held)}"]`)?.focus({ preventScroll: true });
}
