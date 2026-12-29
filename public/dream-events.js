import { eventText } from "./event-actions.js";
import { styleOf } from "./event-styles.js";

// Events the board might hold. Members vote each idea up or down and the list ranks itself.
const esc = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21.500 13H16.500v8h-9v-8H2.500Z"/></svg>`;

export function dreamsHtml(dreams, lang, title, intro, picture) {
  if (!dreams.length) return "";
  const zh = lang === "zh";
  return `<section class="dream-events" aria-labelledby="dream-title"><div class="wrap">
    <div class="dream-head"><h2 id="dream-title">${title}</h2><span class="dream-live">${zh ? "实时排名" : "Live ranking"}</span>${intro ? `<p>${intro}</p>` : ""}</div>
    <ol class="dream-list">${dreams.map((dream, i) => {
      const name = esc(eventText(dream.title, zh)), body = esc(eventText(dream.body, zh)), key = styleOf(dream), photo = picture(dream);
      const button = (vote, en, cn) => `<button type="button" data-vote="${vote}" aria-pressed="false" aria-label="${zh ? cn : en} · ${name}">${arrow}</button>`;
      return `<li class="ev ev-card" data-style="${key}" data-dream="${esc(dream.key)}"><i class="dream-heat"></i><b class="dream-rank">${i + 1}</b>
        <div class="dream-art">${photo || `<img class="dream-drawing" src="/art/event-${key}.webp" width="280" height="280" alt="" loading="lazy">`}</div>
        <div class="dream-words"><h3>${name}</h3>${body ? `<p>${body}</p>` : ""}<small class="dream-share">&nbsp;</small></div>
        <div class="dream-votes">${button(1, "Vote up", "支持")}<b class="dream-score">0</b>${button(-1, "Vote down", "不感兴趣")}</div></li>`;
    }).join("")}</ol>
    <p class="dream-status" role="status"></p></div></section>`;
}

export function bindDreams(root, lang) {
  const section = root.querySelector(".dream-events");
  if (!section) return () => {};
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en, list = section.querySelector("ol"), status = section.querySelector(".dream-status");
  const cards = [...list.children], still = matchMedia("(prefers-reduced-motion: reduce)");
  // Loaded here because the server renders this file too.
  const members = import("./members.js");
  let votes = {}, mine = {}, later, gone = false, casts = 0, waiting = false;
  const count = (card) => votes[card.dataset.dream] || [0, 0];

  // Votes up less votes down, which also decides the order.
  const score = (card) => { const [up, down] = count(card); return up - down; };
  const short = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

  function draw() {
    const most = Math.max(1, ...cards.map(score));
    for (const card of cards) {
      const [up, down] = count(card), all = up + down, share = all ? Math.round(up / all * 100) : 0;
      card.querySelector(".dream-heat").style.width = Math.max(0, score(card)) / most * 100 + "%";
      card.querySelector(".dream-score").textContent = short.format(score(card)).replace("-", "\u2212");
      card.querySelector(".dream-share").innerHTML = all ? t(`${share}% want this<span> · ${short.format(all)} ${all === 1 ? "vote" : "votes"}</span>`, `${share}% 想要<span> · ${short.format(all)} 票</span>`) : t("Cast the first vote", "快来投票");
      for (const button of card.querySelectorAll("[data-vote]")) button.setAttribute("aria-pressed", String(mine[card.dataset.dream] === Number(button.dataset.vote)));
    }
  }
  // The most wanted first. Rows slide to their new places.
  function rank() {
    waiting = false;
    const order = [...cards].sort((a, b) => score(b) - score(a) || count(b)[0] - count(a)[0] || cards.indexOf(a) - cards.indexOf(b));
    const before = new Map(cards.map((card) => [card, card.getBoundingClientRect()])), focus = document.activeElement;
    if (order.some((card, i) => list.children[i] !== card)) {
      list.append(...order);
      if (list.contains(focus)) focus.focus({ preventScroll: true });
    }
    order.forEach((card, i) => {
      const badge = card.querySelector(".dream-rank"), from = before.get(card), to = card.getBoundingClientRect();
      badge.textContent = i + 1;
      card.toggleAttribute("data-top", i < 3 && score(card) > 0);
      const x = from.left - to.left, y = from.top - to.top;
      if (!still.matches && (x || y)) card.animate([{ translate: `${x}px ${y}px` }, { translate: "0 0" }], { duration: 550, easing: "cubic-bezier(.3,.9,.3,1)" });
    });
  }
  const pointed = () => matchMedia("(hover: hover)").matches && list.matches(":hover");
  const load = async () => {
    const { api } = await members, before = casts, result = await api("dreams");
    // A vote cast meanwhile is newer than this answer.
    if (gone || before !== casts || cards.some((card) => card.dataset.busy)) return;
    ({ votes, mine } = result);
    draw();
    // Rows don't move away from under a mouse. They wait until it leaves.
    if (pointed()) waiting = true;
    else rank();
  };
  const fail = (error, again) => {
    const words = { muted: t("Voting is disabled for your account.", "您的账号无法投票。"), limit: t("That’s a lot at once. Wait a minute and try again.", "操作太频繁，请稍候一分钟再试。"),
      missing: t("This idea has been taken off the list. Reload the page.", "这个点子已下架，请刷新页面。") };
    if (["login", "profile", "unauthorized"].includes(error.message)) {
      status.textContent = t("Sign in to vote.", "登录后即可投票。");
      // script.js opens the sign-in window and calls back once the member is ready.
      document.dispatchEvent(new CustomEvent("ufcsa:sign-in", { detail: () => load().then(again).catch(() => {}) }));
    } else status.textContent = words[error.message] || t("Something went wrong. Please try again.", "操作失败，请重试。");
  };
  async function cast(card, vote) {
    const { api, sessionKey } = await members;
    const dream = card.dataset.dream, earlier = [votes[dream], mine[dream]], old = mine[dream] || 0, next = old === vote ? 0 : vote;
    if (!sessionStorage.getItem(sessionKey)) return fail(new Error("login"), () => mine[dream] === vote || cast(card, vote));
    if (card.dataset.busy) return;
    card.dataset.busy = "true";
    casts++;
    const [up, down] = count(card);
    votes[dream] = [up + (next === 1) - (old === 1), down + (next === -1) - (old === -1)];
    mine[dream] = next;
    status.textContent = "";
    draw();
    try {
      ({ votes: votes[dream], mine: mine[dream] } = await api("dreams", { dream, vote: next }));
      draw();
      // Wait until the visitor has seen the number change before anything moves.
      clearTimeout(later);
      later = setTimeout(() => { if (!gone) rank(); }, 900);
    } catch (error) {
      [votes[dream], mine[dream]] = earlier;
      draw();
      fail(error, () => {});
    } finally { delete card.dataset.busy; }
  }
  list.onclick = (event) => {
    const button = event.target.closest("[data-vote]");
    if (button) cast(button.closest("li"), Number(button.dataset.vote));
  };
  draw();
  load().catch(() => { if (!gone) status.textContent = t("Votes can’t be loaded right now.", "暂时无法加载投票。"); });
  list.onpointerleave = () => { if (waiting) rank(); };
  // Other people's votes arrive while the list is on screen.
  let shown = false;
  const seen = new IntersectionObserver((entries) => { shown = entries.at(-1).isIntersecting; });
  seen.observe(list);
  const refresh = setInterval(() => { if (shown && !document.hidden) load().catch(() => {}); }, 10000);
  return () => { gone = true; clearTimeout(later); clearInterval(refresh); seen.disconnect(); };
}
