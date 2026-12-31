// The Student Hub at a glance: the same places as the painted campus, with everything new on one page and the mascot beside it.
import { schedule } from "./event-calendar.js";
import { art } from "./hub-art.js";
import { ridge } from "./hub-campus.js";
import { stallUrl, viewSwitch } from "./hub-page.js";
import { dayText, el, timeText } from "./hub-ui.js";

// The dashboard's three parts. hub.js puts the mascot into the middle one.
export function boardParts(root) {
  if (!root.firstChild) {
    const stage = el("div", { class: "board-stage" });
    stage.insertAdjacentHTML("afterbegin", ridge());
    root.replaceChildren(el("div", { class: "board-top" }), stage, el("div", { class: "board-main" }));
  }
  return [...root.children];
}
// `home` is what the server says is new, or nothing while that is still on its way.
export function board(root, { lang, t, tr, stalls, home, upcoming }) {
  const zh = lang === "zh", { news = [], counts = {}, latest = {}, open = [] } = home || {}, place = (key) => stalls.find(([name]) => name === key);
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
  // What the board is running: a ticket for each, or one quiet line.
  const kinds = [["vote", t("Vote", "去投票"), (n) => t(n === 1 ? "1 vote" : n + " votes", n + " 人已投")], ["raffle", t("Enter", "去报名"), (n) => t(n === 1 ? "1 entry" : n + " entries", n + " 人已报名")], ["survey", t("Answer", "去填写"), (n) => t(n === 1 ? "1 reply" : n + " replies", n + " 人已填")]];
  const tickets = open.map((item) => {
    const [, action, joined] = kinds.find(([kind]) => kind === item.kind);
    const ticket = el("a", { class: "board-ticket is-" + item.kind, href: stallUrl(lang, item.kind, "&item=" + item.id) }, el("span", {}, el("small", {}, el("b", {}, name(item.kind)), item.closes && t("Closes ", "截止 ") + dayText(item.closes.slice(0, 10), zh, { month: "short", day: "numeric" }), item.total > 0 && joined(item.total)), el("strong", { dir: "auto" }, tr(item.title))), el("em", {}, action));
    ticket.insertAdjacentHTML("afterbegin", art(item.kind));
    return el("li", {}, ticket);
  });
  const past = kinds.map(([kind]) => el("a", { href: stallUrl(lang, kind) }, name(kind)));
  const said = { forum: latest.forum, buddy: latest.buddy, market: latest.market, eats: latest.eats && t("Top rated: ", "评分最高：") + tr(latest.eats), carpool: latest.carpool && `${latest.carpool.from} → ${latest.carpool.to}, ${dayText(latest.carpool.day, zh)}` };
  const talk = ["forum", "buddy", "carpool", "market", "eats"].map((key) => {
    const link = el("a", { href: stallUrl(lang, key) }, el("span", {}, el("strong", {}, name(key), counts[key] > 0 && el("b", { title: t("open now", "条进行中") }, counts[key])), el("small", { dir: "auto" }, said[key] || about(key))));
    link.insertAdjacentHTML("afterbegin", art(key));
    return el("li", {}, link);
  });
  const game = el("a", { class: "board-game", href: stallUrl(lang, "games") }, el("i", { "aria-hidden": "true" }), el("span", {}, el("strong", {}, t("Red Envelope Rain", "抢红包")),
    el("small", {}, latest.games ? t(`This week’s best: ${latest.games}`, `本周最高分：${latest.games}`) : about("games"))), el("em", {}, t("Play", "开始玩")));

  const [top, , main] = boardParts(root);
  // Keyboard users stay on the switch when the news arrives.
  const held = root.contains(document.activeElement) && document.activeElement.getAttribute("href");
  top.replaceChildren(el("h1", {}, t("Student Hub", "学生中心")), el("p", {}, dayText(new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()), zh, { weekday: "long", month: "long", day: "numeric" })));
  top.insertAdjacentHTML("beforeend", viewSwitch(lang, true));
  main.replaceChildren(
    el("section", { class: "board-talk" }, head(t("From students", "同学动态")), el("ul", {}, talk)),
    el("section", { class: "board-open" }, head(t("Open now", "正在进行")), tickets.length ? el("ul", {}, tickets) : el("p", { class: "board-quiet" }, home ? [t("Nothing to vote on or enter today. Look back at ", "今天没有投票、抽奖或问卷。看看往期："), past[0], zh ? "、" : ", ", past[1], zh ? "、" : " and ", past[2], zh ? "。" : "."] : t("Loading…", "加载中…"))),
    el("section", { class: "board-news" }, head(name("news"), stallUrl(lang, "news"), t("All news", "全部公告")), notes.length ? el("ol", {}, notes) : quiet(t("No announcements right now.", "暂时没有公告。"))),
    el("section", { class: "board-dates" }, head(t("Coming up", "近期活动"), `/${lang}/events`, t("Calendar", "活动日历")), events.length ? el("ol", {}, events) : el("p", { class: "board-quiet" }, t("New dates are on the way.", "新活动正在筹备中。"))), game);
  if (held) root.querySelector(`a[href="${CSS.escape(held)}"]`)?.focus({ preventScroll: true });
}
