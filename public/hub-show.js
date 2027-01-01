// The big screen for events: live results of a vote, or a raffle draw. It only reads, so it is safe on a shared computer.
import { say } from "./hub-fields.js";
import { qrSvg } from "./hub-qr.js";
import { el, read, shuffled } from "./hub-ui.js";

export async function show(id, lang) {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en, tr = (pair) => say(pair, zh), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const screen = el("dialog", { class: "hub-screen", "aria-label": t("Big screen", "大屏幕") }), body = el("div", { class: "hub-screen-body" }), side = el("aside", {}), title = el("h1", {}), state = el("p", { class: "hub-screen-state" });
  const full = el("button", { type: "button", onclick: () => document.fullscreenElement ? document.exitFullscreen() : screen.requestFullscreen?.().catch(() => {}) }, t("Full screen", "全屏"));
  screen.append(el("div", { class: "hub-screen-top" }, el("img", { src: "/csa.svg", alt: "UFCSA" }), el("div", {}, title, state), full), el("div", { class: "hub-screen-main" }, body, side));
  screen.onclose = () => location.replace(`/${lang}/forum`);
  document.body.append(screen);
  screen.showModal();

  const wait = (time) => new Promise((done) => setTimeout(done, time));
  let kind, known = null, rows = new Map();
  function vote(item) {
    const order = [...item.options].sort((a, b) => item.tally ? (item.tally[b.id] || 0) - (item.tally[a.id] || 0) : 0), most = Math.max(1, ...Object.values(item.tally || {}));
    body.classList.toggle("is-many", order.length > 8);
    for (const [place, option] of order.entries()) {
      let row = rows.get(option.id);
      if (!row) {
        row = el("div", { class: "hub-bar-row" }, el("i", {}), option.image && el("img", { src: option.image, alt: "" }), el("strong", {}, tr(option.title)), el("span", {}, el("u", {})), el("b", {}));
        rows.set(option.id, row);
      }
      const total = item.tally?.[option.id] || 0;
      row.querySelector("i").textContent = item.tally ? place + 1 : "·";
      row.querySelector("u").style.width = total / most * 100 + "%";
      row.querySelector("b").textContent = item.tally ? total : "";
      row.classList.toggle("is-first", Boolean(item.tally && total && total === most));
      if (body.children[place] !== row) body.insertBefore(row, body.children[place] || null);
    }
    state.textContent = [item.state === "open" ? t("Voting is open", "投票进行中") : item.state === "soon" ? t("Voting opens soon", "即将开始投票") : t("Final results", "最终结果"), t(`${item.total} voted`, `${item.total} 人已投票`), !item.tally && t("Results are hidden for now", "结果暂不公开")].filter(Boolean).join(" · ");
  }
  async function raffle(item) {
    state.textContent = [item.state === "open" ? t("Entries are open", "报名进行中") : item.state === "paused" ? t("Paused", "已暂停") : t("Entries are closed", "报名已截止"), t(`${item.total} in the hat`, `${item.total} 人参与`)].join(" · ");
    const list = item.winners.map(({ prize, author, classLabel }) => ({ key: prize + author + classLabel, prize, author, classLabel }));
    const board = () => el("div", { class: "hub-winners" }, item.prizes.map((prize, i) => el("section", {}, el("h2", {}, "🎁 " + tr(prize.name), el("small", {}, ` × ${prize.count}`)), list.filter((winner) => winner.prize === i && known.has(winner.key)).map((winner) => el("p", {}, "🏆 ", el("b", { dir: "auto" }, winner.author), winner.classLabel && el("small", {}, " " + winner.classLabel))))));
    // Winners from before this screen was opened are listed straight away; new ones get the drum roll.
    known ||= new Set(list.map((winner) => winner.key));
    const fresh = list.filter((winner) => !known.has(winner.key));
    for (const key of known) if (!list.some((winner) => winner.key === key)) known.delete(key);
    for (const winner of fresh) {
      const name = el("strong", { dir: "auto" }), stand = el("div", { class: "hub-roll" }, el("p", {}, t("And the winner of ", "获得“") + tr(item.prizes[winner.prize].name) + t(" is…", "”的是……")), name);
      body.replaceChildren(stand);
      const pool = item.names.length > 1 ? item.names : [winner.author, "🐊", "🧧"];
      for (let i = 0; !calm && i < 34; i++) { name.textContent = shuffled(pool)[0]; await wait(45 + i * i * .28); }
      name.textContent = winner.author;
      stand.classList.add("is-won");
      if (winner.classLabel) stand.append(el("p", {}, winner.classLabel));
      if (!calm) stand.append(...Array.from({ length: 60 }, (_, i) => el("i", { style: `left:${Math.random() * 100}%;animation-delay:${Math.random() * .9}s;background:${["#f0c04f", "#c8321f", "#f58220", "#2f7a72", "#fff"][i % 5]}` })));
      known.add(winner.key);
      await wait(5200);
    }
    if (item.state !== "closed" && !known.size) {
      const names = shuffled(item.names).slice(0, 40);
      body.replaceChildren(board(), el("div", { class: "hub-hat" }, names.map((name) => el("span", { dir: "auto" }, name))));
    } else body.replaceChildren(board());
  }
  for (let first = true; screen.isConnected; first = false) {
    // A lost connection in the hall keeps the last picture up and tries again.
    try {
      const { item } = await read("show", { id, lang });
      if (first || !kind) {
        kind = item.kind;
        title.textContent = tr(item.title);
        document.title = "UFCSA | " + tr(item.title);
        const link = `${location.origin}/${lang}/forum?stall=${kind}&item=${id}`;
        side.append(qrSvg(link, t("QR code to take part", "参与二维码")), el("p", {}, kind === "vote" ? t("Scan to vote", "扫码投票") : t("Scan to enter", "扫码参与")), el("small", {}, t("Log in with your UFCSA student account", "使用学联学生账号登录") + (item.locked ? t(", then enter the passcode", "，再输入口令") : "")));
      }
      side.hidden = item.state !== "open";
      if (kind === "vote") vote(item); else await raffle(item);
    } catch (error) {
      if (error.message === "missing" || error.message === "invalid") { body.replaceChildren(el("p", { class: "hub-roll" }, t("This isn’t open to the public yet.", "内容尚未公开。"))); }
    }
    await wait(document.hidden ? 15000 : 3000);
  }
}
