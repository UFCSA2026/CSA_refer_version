// The Student Hub: a painted campus with the mascot, where every landmark is a feature, and a dashboard
// of everything new (?view=board). ?stall= in the address opens a feature.
import { groupEvents, schedule, ufLocalMinute } from "./event-calendar.js";
import { boards, cuisines, heartsEachMonth, itemLimits, postLimits, resultPolicies, say } from "./hub-fields.js";
import { art } from "./hub-art.js";
import { gatorConnect } from "./layout.js";
import { ridge } from "./hub-campus.js";
import { boardUrl, hubUrl, placesOf, stallUrl } from "./hub-page.js";
import { busy, dayText, el, errorText, field, minuteText, read, send, showError, shuffled, timeText } from "./hub-ui.js";

// `me` returns the signed-in student, if any. Without `login` this is a preview in the editor: nothing is loaded.
export function mountHub(main, { lang, me, login, calendar, data }) {
  const root = main.querySelector(".hub");
  if (!root) return null;
  const stalls = placesOf(data);
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en, tr = (pair) => say(pair, zh);
  const panel = root.querySelector(".hub-stall"), tiles = [...root.querySelectorAll(".hub-place")];
  const params = () => new URLSearchParams(location.search);
  // Nothing in the address means the front page. Forum links from before the hub have only a section.
  const stallNow = () => {
    const query = params(), key = query.get("stall");
    return stalls.find(([name]) => name === key) || (query.has("section") || query.has("thread") ? stalls.find(([name]) => name === "forum") : null);
  };
  const pageNow = () => stallNow()?.[0] || (params().get("view") === "board" ? "board" : "");
  // Which front page the way back leads to.
  let wayBack = pageNow() === "board" ? "board" : "", shown = 0;
  // What a stall's code can use. `fresh` is false once another stall has opened.
  const context = () => { const turn = shown; return { lang, zh, t, tr, me, login, params, askLogin, fresh: () => turn === shown && root.isConnected, reload: () => turn === shown && open(false) }; };
  const askLogin = (words) => el("button", { type: "button", class: "btn", onclick: login }, words || t("Log in to join", "登录后参与"));

  function heading() {
    const [key, name, about, landmark] = stallNow();
    const strip = el("div", { class: "hub-strip", role: "navigation", "aria-label": t("Student Hub", "学生中心") }, stalls.map(([other, label]) => el("a", { href: stallUrl(lang, other), "aria-current": other === key && "page" }, t(...label))));
    strip.prepend(el("a", { class: "hub-back", href: wayBack ? boardUrl(lang) : hubUrl(lang) }, el("span", { "aria-hidden": "true" }, "←"), t("Hub", "首页")));
    requestAnimationFrame(() => { const now = strip.querySelector("[aria-current]"); strip.scrollLeft = now.offsetLeft - strip.clientWidth / 2 + now.offsetWidth / 2; });
    const head = el("div", { class: "hub-head", "data-stall": key }, el("div", {}, el("h2", { tabindex: "-1" }, t(...name)), el("p", {}, t(...about)), el("small", {}, t(...landmark))));
    head.insertAdjacentHTML("beforeend", ridge() + art(key));
    return [strip, head];
  }
  async function open(clear = true) {
    shown++;
    const stall = stallNow();
    root.dataset.view = stall ? "stall" : pageNow() || "home";
    if (!stall) { wayBack = pageNow(); drawBoard(); return panel.replaceChildren(); }
    const [key] = stall, here = context(), body = el("div", { class: "hub-body hub-" + key });
    if (clear) body.append(el("p", { class: "hub-wait" }, t("Loading…", "加载中…")));
    if (clear) panel.replaceChildren(...heading(), body);
    if (!login) return body.replaceChildren(el("p", { class: "hub-empty" }, t("Live content is hidden in previews.", "预览模式下不显示实时内容。")));
    const nodes = [];
    try {
      if (key === "forum") {
        body.className = "forum";
        const { mountForum } = await import("./forum.js");
        if (here.fresh()) mountForum(body, lang, me(), login);
        return panel.lastChild.replaceWith(body);
      }
      if (key === "games") nodes.push(...await (await import("./hub-play.js")).games(here));
      else nodes.push(...[await kinds[key](here)].flat());
    } catch (error) {
      nodes.splice(0, Infinity, el("div", { class: "hub-empty" }, el("p", {}, errorText(error, t)), el("button", { type: "button", class: "hub-quiet", onclick: () => open() }, t("Try again", "重试"))));
    }
    if (!here.fresh()) return;
    body.replaceChildren(...nodes.filter(Boolean));
    if (panel.lastChild !== body) panel.lastChild.replaceWith(body);
    const focus = clear && params().get("item") && body.querySelector(`[data-item="${Number(params().get("item"))}"]`);
    if (focus) { focus.classList.add("is-target"); focus.scrollIntoView({ block: "center" }); }
  }
  // Called for every link inside the hub, and for back and forward.
  let place = pageNow(), homeScroll = 0;
  const isFront = (page) => !page || page === "board";
  function go(traverse) {
    const next = pageNow(), from = place;
    // Filters stay where they are on the page. A forum board or post opened from further down starts at its top.
    if (next === from) {
      const past = next === "forum" && panel.lastChild.getBoundingClientRect().top < panel.querySelector(".hub-strip").getBoundingClientRect().bottom;
      open();
      if (past) panel.lastChild.scrollIntoView({ behavior: "instant" });
      return;
    }
    place = next;
    if (isFront(from)) homeScroll = scrollY;
    const change = () => {
      open();
      if (isFront(next)) notices();
      scrollTo({ top: isFront(next) && !isFront(from) && traverse ? homeScroll : 0, behavior: "instant" });
      if (next === "board" || (from === "board" && !next)) drawBoard().then(() => root.querySelector(`.hub-${next || "title"} .hub-switch [aria-current]`)?.focus({ preventScroll: true }));
      else if (next) panel.querySelector("h2")?.focus({ preventScroll: true });
      else tiles.find((tile) => tile.dataset.stall === from)?.focus({ preventScroll: true });
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    if (next === "board" || from === "board") return void document.startViewTransition(change).ready.catch(() => {});
    // The landmark moves into the heading of its page, and back.
    const tile = tiles.find((item) => item.dataset.stall === (next || from)), name = (node, value) => { const drawing = node?.querySelector(".hub-art"); if (drawing) drawing.style.viewTransitionName = value; };
    if (from) name(panel.querySelector(".hub-head"), from && next ? "" : "hub-open"); else name(tile, "hub-open");
    const moving = document.startViewTransition(() => {
      change();
      name(tile, "");
      if (!from) name(panel.querySelector(".hub-head"), "hub-open"); else if (!next) name(tile, "hub-open");
    });
    moving.ready.catch(() => {});
    moving.finished.finally(() => { name(tile, ""); name(panel.querySelector(".hub-head"), ""); }).catch(() => {});
  }
  // After signing in or out.
  const refresh = () => { open(); notices(); };

  /* The next event, and what is new at every landmark. The mascot tells some of it too. */
  let home;
  const drawBoard = async () => { if (pageNow() === "board") await import("./hub-board.js").then(({ board }) => { if (pageNow() === "board") board(root.querySelector(".hub-board"), { lang, t, tr, stalls, home, upcoming: groupEvents(calendar?.items || []).upcoming }); }).catch(() => {}); };
  const tips = [];
  const fetchHome = async () => (home = await read("home", { lang }));
  async function notices() {
    const badge = root.querySelector(".hub-next"), next = groupEvents(calendar?.items || []).upcoming[0];
    if (next) {
      const { start } = schedule(next), clock = /^\d\d:\d\d$/.test(start) ? start : "", away = (Date.parse(next.day + "T" + (clock || "00:00") + "Z") - Date.parse(ufLocalMinute(new Date()) + "Z")) / 36e5;
      const wait = away < 1 ? t("Starting soon", "马上开始") : away < 24 ? t(`In ${Math.round(away)} hours`, `还有 ${Math.round(away)} 小时`) : t(`In ${Math.round(away / 24)} days`, `还有 ${Math.round(away / 24)} 天`);
      badge.href = `/${lang}/events`;
      badge.replaceChildren(el("small", {}, wait), el("b", {}, tr(next.title)), el("time", {}, dayText(next.day, zh) + (clock ? " " + timeText(clock, zh) : "")));
    }
    badge.hidden = !next;
    if (!login) return;
    try { await fetchHome(); } catch { return; }
    if (!root.isConnected) return;
    drawBoard();
    const { counts, latest, news } = home, lines = {
      ...latest, news: news[0] && tr(news[0].title), games: latest.games && t("This week’s best score: ", "本周最高分：") + latest.games, eats: latest.eats && t("This month’s favorite: ", "本月人气：") + tr(latest.eats),
      carpool: latest.carpool && `${latest.carpool.from} → ${latest.carpool.to}, ${dayText(latest.carpool.day, zh)}`,
      ...Object.fromEntries(["vote", "raffle", "survey"].map((key) => [key, latest[key] && tr(latest[key])])),
    }, totals = { ...counts, news: news.length };
    for (const tile of tiles) {
      const key = tile.dataset.stall, line = tile.querySelector(".hub-live > span"), count = tile.querySelector(".hub-count"), total = totals[key] || 0;
      line.textContent = lines[key] || t(...stalls.find(([name]) => name === key)[2]);
      count.hidden = !total;
      count.textContent = total;
      count.title = key === "news" ? t(total + " new", total + " 条") : t(total + " open", total + " 个进行中");
    }
    tips.splice(0, Infinity, ...Object.entries(lines).filter(([, words]) => words));
  }

  const kinds = {
    async news({ t, tr }) {
      const { news } = await fetchHome();
      return news.length ? el("div", { class: "hub-notes" }, news.map(({ title, body, link, created, pinned }) => el("article", { class: "hub-note" + (pinned ? " is-pinned" : "") },
        el("time", {}, pinned && el("b", {}, t("Pinned", "置顶")), new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", { dateStyle: "medium" }).format(created)),
        el("h3", {}, tr(title)), tr(body) && el("p", {}, tr(body)), link && !gatorConnect(link) && el("a", { class: "hub-more", href: link, ...(link[0] !== "/" && { target: "_blank", rel: "noopener" }) }, t("Learn more →", "了解详情 →")))))
        : empty(t("No announcements right now.", "暂时没有公告。"));
    },
    buddy: (here) => board("buddy", here), carpool: (here) => board("carpool", here), market: (here) => board("market", here),
    raffle: raffles, vote: votes, survey: surveys, eats,
  };
  const empty = (words) => el("p", { class: "hub-empty" }, words);
  const who = ({ author, classLabel }) => el("span", { class: "hub-who" }, el("b", { dir: "auto" }, author), classLabel && el("small", {}, classLabel));

  /* Boards: buddies, carpools and the swap market. */
  async function board(kind, here) {
    const { categories } = boards[kind], filter = Object.hasOwn(categories, params().get("type") || "") ? params().get("type") : "";
    const load = (before) => read("board", { kind, lang, ...(filter && { category: filter }), ...(before && { before }) });
    const first = await load(), list = el("div", { class: "hub-cards" }), more = el("button", { type: "button", class: "hub-quiet" }, t("Show older", "加载更多")), form = el("div");
    let before = first.before;
    list.append(...first.items.map((item) => card(kind, item, here)));
    more.hidden = !before;
    more.onclick = () => busy(more, async () => {
      const next = await load(before).catch(() => null);
      if (!next) return;
      list.append(...next.items.map((item) => card(kind, item, here)));
      before = next.before;
      more.hidden = !before;
    });
    const words = { buddy: t("＋ Find a buddy", "＋ 发起"), carpool: t("＋ Post a ride", "＋ 发布拼车"), market: t("＋ Post an item", "＋ 发布") }[kind];
    const write = me() ? el("button", { type: "button", class: "btn", disabled: me().muted, onclick: () => { form.replaceChildren(form.firstChild ? "" : composer(kind, filter, here, () => form.replaceChildren())); form.querySelector("select, input")?.focus(); } }, words) : askLogin(t("Log in to post", "登录后发布"));
    return [
      el("div", { class: "hub-bar" }, el("div", { class: "hub-chips" }, [["", ["All", "全部"]], ...Object.entries(categories)].map(([key, name]) => el("a", { href: stallUrl(lang, kind, key && "&type=" + key), "aria-current": key === filter && "true" }, t(...name)))), write),
      form, list.children.length ? list : empty({ buddy: t("Nobody is looking right now. Be the first to ask!", "暂时没有人发起，来当第一个吧！"), carpool: t("No rides yet. Heading somewhere? Post it here.", "还没有拼车信息。要出门？发一条吧。"), market: t("The market is empty. Got something to pass on?", "市集还空着，有闲置要出吗？") }[kind]), more,
      el("p", { class: "hub-safe" }, t("Contact details are only shown to people who join. Meet in public places, and never send money ahead to someone you don’t know.", "联系方式只有加入的人才能看到。请在公共场所见面，不要提前给陌生人转账。")),
    ];
  }
  function composer(kind, filter, here, cancel) {
    const { categories } = boards[kind], today = ufLocalMinute(new Date()).slice(0, 10), options = Object.entries(categories).map(([key, name]) => [key, t(...name)]);
    const day = field(t("Date", "日期"), "day", { type: "date", min: today, required: kind === "carpool" }), time = field(t("Time", "时间"), "time", { type: "time" });
    const contact = field(t("Your contact", "你的联系方式"), "contact", { maxlength: postLimits.contact, required: true, hint: t("WeChat, phone or email. Only shown to people who join.", "微信、电话或邮箱，只有加入的人能看到。") });
    const form = el("form", { class: "hub-form" },
      field(t("Type", "类型"), "category", { options, value: filter || options[0][0] }),
      ...(kind === "carpool" ? [field(t("From", "出发地"), "from", { maxlength: postLimits.place, required: true, placeholder: "UF Reitz Union" }), field(t("To", "目的地"), "to", { maxlength: postLimits.place, required: true, placeholder: "MCO" }), day, time,
        field(t("Seats free, or people riding", "空位数 / 乘车人数"), "seats", { type: "number", min: 1, max: 7, value: 2, required: true }), field(t("Cost", "费用"), "price", { maxlength: postLimits.price, placeholder: t("$15 or split gas", "$15 或平摊油费") })]
        : [field(t("Title", "标题"), "title", { maxlength: postLimits.title, required: true }),
          ...(kind === "buddy" ? [day, time, field(t("Place", "地点"), "place", { maxlength: postLimits.place }), field(t("Looking for how many?", "还差几人？"), "seats", { type: "number", min: 1, max: 30, value: 1, required: true })] : [field(t("Price", "价格"), "price", { maxlength: postLimits.price, placeholder: "$" })])]),
      field(t("Details", "详情"), "body", { type: "textarea", maxlength: postLimits.body }), contact,
      el("div", { class: "hub-actions" }, el("button", { class: "btn" }, t("Post", "发布")), el("button", { type: "button", class: "hub-quiet", onclick: cancel }, t("Cancel", "取消")), el("output", {})));
    form.onsubmit = (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (data.seats) data.seats = Number(data.seats);
      busy(form.querySelector(".btn"), async () => {
        try { await send("post", { kind, ...data }); here.reload(); notices(); } catch (error) {
          showError(form, error, t, error.message === "full" && t("You already have five open posts here. Close one first.", "您在这里已有五条未结束的信息，请先关闭一条。"));
        }
      });
    };
    return form;
  }
  function card(kind, item, here) {
    const left = item.seats - item.joined, status = el("output", {}), actions = el("div", { class: "hub-actions" });
    const run = (button, work) => busy(button, async () => { try { await work(); here.reload(); } catch (error) { status.textContent = error.message === "full" ? t("Just filled up, sorry!", "刚刚满员了，抱歉！") : errorText(error, t); } });
    const act = (label, work, sure) => el("button", { type: "button", class: "hub-quiet", onclick: (event) => { if (!sure || confirm(sure)) run(event.currentTarget, work); } }, label);
    if (item.mine) actions.append(act(item.closed ? t("Reopen", "重新开放") : t("Mark as done", "标记完成"), () => send("close", { id: item.id, closed: !item.closed })), act(t("Delete", "删除"), async () => { await send("delete", { id: item.id }); notices(); }, t("Delete this post?", "删除这条信息？")));
    else if (item.inside) actions.append(act(t("Leave", "退出"), () => send("leave", { id: item.id })));
    else if (!item.closed && left > 0) {
      const open = me() ? el("button", { type: "button", class: "btn", onclick: () => {
        const form = el("form", { class: "hub-join" }, field(t("How can they reach you?", "怎么联系你？"), "note", { maxlength: postLimits.note, required: true, placeholder: t("WeChat, phone…", "微信号、电话等") }), el("button", { class: "btn" }, t("Send", "发送")));
        form.onsubmit = (event) => { event.preventDefault(); run(form.querySelector("button"), () => send("join", { id: item.id, note: form.elements.note.value })); };
        open.replaceWith(form);
        form.elements.note.focus();
      } }, kind === "market" ? t("Get in touch", "联系 TA") : t("Join", "加入")) : askLogin(t("Log in to join", "登录后加入"));
      actions.append(open);
    }
    actions.append(status);
    const when = item.day && dayText(item.day, zh) + (item.time ? " · " + timeText(item.time, zh) : "");
    return el("article", { class: `hub-card hub-card-${kind}${item.closed || left < 1 ? " is-done" : ""}`, "data-item": item.id },
      el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind" }, t(...boards[kind].categories[item.category])), item.closed ? el("span", {}, t("Done", "已结束")) : kind !== "market" && el("span", { class: "hub-seats" }, left < 1 ? t("Full", "满员") : kind === "carpool" && item.category === "need" ? t(`${item.riders} riding`, `${item.riders} 人乘车`) : t(`${left} open`, `还差 ${left} 人`))),
      kind === "carpool" ? el("h3", { class: "hub-route" }, el("span", { dir: "auto" }, item.from), el("i", { "aria-label": t("to", "到") }, "→"), el("span", { dir: "auto" }, item.to)) : el("h3", { dir: "auto" }, item.title),
      el("p", { class: "hub-facts" }, [when, item.place, item.price].filter(Boolean).map((fact) => el("span", {}, fact))), item.body && el("p", { dir: "auto" }, item.body),
      who(item), item.inside && el("p", { class: "hub-contact" }, t("You’re in! Contact: ", "加入成功！联系方式："), el("b", {}, item.contact)),
      item.people?.length ? el("ul", { class: "hub-people" }, item.people.map((person) => el("li", {}, who(person), el("span", { dir: "auto" }, person.note)))) : item.mine && el("p", { class: "hub-facts" }, t("Nobody has joined yet.", "还没有人加入。")), actions);
  }

  /* Raffles, votes and surveys, which the board opens from the dashboard. */
  const until = ({ state, closes, opens }) => state === "closed" ? t("Closed", "已结束") : state === "soon" ? t("Opens ", "开始时间：") + minuteText(opens, zh) : closes ? t("Open until ", "截止：") + minuteText(closes, zh) : t("Open now", "进行中");
  const top = (item, total) => [el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind is-" + item.state }, until(item)), el("span", {}, total)), el("h3", {}, tr(item.title)), tr(item.body) && el("p", {}, tr(item.body))];
  const bigScreen = (item) => el("a", { class: "hub-more", href: `/${lang}/forum?show=${item.id}`, target: "_blank" }, t("Big screen ↗", "大屏幕 ↗"));
  const itemsOf = (kind) => read("items", { kind, lang }).then(({ items }) => items);

  async function raffles(here) {
    const items = await itemsOf("raffle");
    if (!items.length) return empty(t("No raffle right now. We usually run one at our events!", "暂时没有抽奖，活动现场常有惊喜哦！"));
    return el("div", { class: "hub-cards is-wide" }, items.map((item) => {
      const status = el("output", {}), won = item.winners.find((winner) => winner.me);
      const toggle = el("button", { type: "button", class: item.entered ? "hub-quiet" : "btn", onclick: () => busy(toggle, async () => { try { await send("enter", { id: item.id, on: !item.entered }); here.reload(); } catch (error) { status.textContent = errorText(error, t); } }) }, item.entered ? t("Take my name out", "取消报名") : t("Put my name in", "报名抽奖"));
      return el("article", { class: "hub-card hub-ticket", "data-item": item.id }, top(item, t(item.total === 1 ? "1 entry" : item.total + " entries", item.total + " 人参与")),
        el("ul", { class: "hub-prizes" }, item.prizes.map((prize, i) => el("li", {}, el("span", {}, "🎁 " + tr(prize.name)), el("b", {}, "× " + prize.count),
          item.winners.filter((winner) => winner.prize === i).map((winner) => el("p", { class: "hub-winner" + (winner.me ? " is-me" : "") }, "🏆 ", who(winner)))))),
        won && el("p", { class: "hub-contact" }, t("You won! Show this code to claim your prize: ", "恭喜中奖！领奖时请出示："), el("b", {}, won.code)),
        item.state === "open" && item.entered && el("p", { class: "hub-in" }, t("✓ You’re in. Good luck!", "✓ 已报名，祝你好运！")),
        el("div", { class: "hub-actions" }, item.state === "open" && (me() ? toggle : askLogin(t("Log in to enter", "登录后报名"))), bigScreen(item), status));
    }));
  }

  async function votes(here) {
    const items = await itemsOf("vote");
    if (!items.length) return empty(t("No competition is open for votes. Check back at the next event.", "目前没有评选，下次活动再来吧。"));
    return items.map((item) => {
      const picks = new Set(item.picks || []), status = el("output", {}), open = item.state === "open" && me(), sum = item.tally ? Math.max(1, ...Object.values(item.tally)) : 0;
      const cast = el("button", { type: "button", class: "btn", onclick: () => busy(cast, async () => { try { await send("vote", { id: item.id, picks: [...picks] }); here.reload(); } catch (error) { status.textContent = errorText(error, t); } }) });
      const options = item.options.map((option) => {
        const total = item.tally?.[option.id] || 0;
        return el(open ? "button" : "div", { class: "hub-option", ...(open && { type: "button", onclick: () => {
          if (picks.has(option.id)) picks.delete(option.id);
          else { if (item.max === 1) picks.clear(); if (picks.size < item.max) picks.add(option.id); else status.textContent = t(`You can pick up to ${item.max}.`, `最多选 ${item.max} 个。`); }
          update();
        } }) }, option.image && el("img", { src: option.image, alt: "", loading: "lazy", onerror: (event) => event.target.remove() }), el("strong", {}, tr(option.title)), tr(option.body) && el("small", {}, tr(option.body)),
          item.tally && el("span", { class: "hub-meter", style: `--share:${total / sum}` }, el("b", {}, total)));
      });
      const update = () => {
        options.forEach((node, i) => { const on = picks.has(item.options[i].id); node.classList.toggle("is-picked", on); if (open) node.setAttribute("aria-pressed", String(on)); });
        cast.textContent = item.entered ? t("Update my vote", "修改投票") : t("Vote", "投票");
        cast.disabled = !picks.size || (item.entered && [...picks].sort().join() === [...item.picks].sort().join());
      };
      update();
      return el("article", { class: "hub-card hub-vote", "data-item": item.id }, top(item, t(item.total === 1 ? "1 voter" : item.total + " voters", item.total + " 人已投票")),
        el("p", { class: "hub-facts" }, el("span", {}, t(item.max === 1 ? "Pick one" : `Pick up to ${item.max}`, item.max === 1 ? "单选" : `最多选 ${item.max} 个`)), !item.tally && el("span", {}, t("Results: ", "结果：") + t(...resultPolicies[item.policy]).toLowerCase())),
        el("div", { class: "hub-options" }, options), el("div", { class: "hub-actions" }, item.state === "open" && (me() ? cast : askLogin(t("Log in to vote", "登录后投票"))), bigScreen(item), item.entered && el("span", { class: "hub-in" }, t("✓ Your vote is in", "✓ 已投票")), status));
    });
  }

  async function surveys(here) {
    const items = await itemsOf("survey");
    if (!items.length) return empty(t("No surveys right now. Thanks for checking!", "暂时没有问卷，谢谢关注！"));
    return items.map((item) => {
      const form = el("form", { class: "hub-questions" }, item.questions.map(({ type, title, choices, required }, i) => {
        const name = "q" + i, legend = el("legend", {}, `${i + 1}. ${tr(title)}`, required && el("i", { title: t("Required", "必填") }, " *"));
        if (type === "text") return el("fieldset", {}, legend, el("textarea", { name, rows: 3, maxlength: itemLimits.answer, required, "aria-label": tr(title) }));
        const list = type === "stars" ? [1, 2, 3, 4, 5].map((n) => [n, "★"]) : choices.map((choice, at) => [at, tr(choice)]);
        return el("fieldset", { class: type === "stars" ? "is-stars" : "" }, legend, el("div", {}, list.map(([value, label]) => el("label", {}, el("input", { type: type === "many" ? "checkbox" : "radio", name, value, required: required && type !== "many", ...(type === "stars" && { "aria-label": t(value + " stars", value + " 星") }) }), el("span", {}, label)))));
      }), el("div", { class: "hub-actions" }, el("button", { class: "btn" }, item.entered ? t("Send again", "重新提交") : t("Send", "提交")), el("output", {})));
      form.onsubmit = (event) => {
        event.preventDefault();
        const data = new FormData(form), answers = item.questions.map(({ type }, i) => { const all = data.getAll("q" + i); return type === "many" ? all.map(Number) : type === "text" ? all[0].trim() : all.length ? Number(all[0]) : null; });
        busy(form.querySelector(".btn"), async () => {
          try { await send("answer", { id: item.id, answers }); here.reload(); notices(); } catch (error) { showError(form, error, t, error.result?.question >= 0 && t(`Question ${error.result.question + 1} needs an answer.`, `请回答第 ${error.result.question + 1} 题。`)); }
        });
      };
      const open = item.state === "open", again = el("button", { type: "button", class: "hub-quiet", onclick: () => again.parentElement.replaceWith(form) }, t("Change my answers", "修改答案"));
      return el("article", { class: "hub-card hub-survey", "data-item": item.id }, top(item, t(item.total === 1 ? "1 reply" : item.total + " replies", item.total + " 份回答")), !item.entered && open && el("p", { class: "hub-facts" }, el("span", {}, t("The board sees answers without names.", "理事会看到的答案不带姓名。"))),
        item.entered ? el("div", { class: "hub-actions" }, el("span", { class: "hub-in" }, t("✓ Sent. Thank you!", "✓ 已提交，谢谢！")), open && again) : open && (me() ? form : askLogin(t("Log in to answer", "登录后作答"))));
    });
  }

  /* Restaurants. Everybody has three hearts a month. */
  async function eats(here) {
    const { items, left } = await read("eats", { lang }), filter = Object.hasOwn(cuisines, params().get("type") || "") ? params().get("type") : "", form = el("div"), status = el("output", {});
    const shown = items.filter((item) => !filter || item.cuisine === filter), used = Object.keys(cuisines).filter((key) => items.some((item) => item.cuisine === key));
    const name = (item) => tr(item.name), run = (button, work) => busy(button, async () => { try { await work(); here.reload(); } catch (error) { status.textContent = error.message === "full" ? t(`You’ve used all ${heartsEachMonth} hearts this month. Take one back to move it.`, `本月 ${heartsEachMonth} 颗心已用完，可以先收回一颗。`) : errorText(error, t); } });
    const compose = () => {
      const node = el("form", { class: "hub-form" }, field(t("Name in English", "英文名"), "en", { maxlength: 60 }), field(t("Name in Chinese", "中文名"), "zh", { maxlength: 60 }), field(t("Cuisine", "菜系"), "cuisine", { options: Object.entries(cuisines).map(([key, pair]) => [key, t(...pair)]) }),
        field(t("Price", "价位"), "price", { options: [1, 2, 3, 4].map((n) => [n, "$".repeat(n)]), value: 2 }), field(t("Order this", "推荐菜"), "dish", { maxlength: 80 }), field(t("Address", "地址"), "address", { maxlength: 120 }),
        el("div", { class: "hub-actions" }, el("button", { class: "btn" }, t("Add it", "添加")), el("button", { type: "button", class: "hub-quiet", onclick: () => form.replaceChildren() }, t("Cancel", "取消")), el("output", {})));
      node.onsubmit = (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(node));
        busy(node.querySelector(".btn"), async () => {
          try { await send("eat", { ...data, name: [data.en, data.zh], price: Number(data.price) }); here.reload(); } catch (error) {
            showError(node, error, t, { taken: t("That one is already on the list.", "这家已经在榜上了。"), full: t("You can add up to five places.", "每人最多添加五家。") }[error.message] || (error.result?.field === "name" && t("Give it a name in English or Chinese.", "请填写英文名或中文名。")));
          }
        });
      };
      return node;
    };
    // Can't decide? It flips through the list and stops somewhere, more often at places with more hearts.
    const answer = el("strong", { "aria-live": "polite" }, "?"), decide = el("button", { type: "button", class: "btn", disabled: !shown.length, onclick: () => busy(decide, async () => {
      const bag = shown.flatMap((item) => new Array(1 + Math.min(item.recent, 4)).fill(item)), final = bag[Math.floor(Math.random() * bag.length)], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      answer.setAttribute("aria-live", "off");
      for (let i = 0; !calm && i < 16 && here.fresh(); i++) { answer.textContent = name(shuffled(shown)[0]); await new Promise((done) => setTimeout(done, 40 + i * i * .9)); }
      answer.setAttribute("aria-live", "polite");
      answer.textContent = `${name(final)}${t("!", "！")}`;
    }) }, t("Decide for me", "帮我决定"));
    return [
      el("div", { class: "hub-decide" }, el("span", {}, t("What should I eat today?", "今天吃什么？")), answer, decide),
      el("div", { class: "hub-bar" }, el("div", { class: "hub-chips" }, [["", ["All", "全部"]], ...used.map((key) => [key, cuisines[key]])].map(([key, pair]) => el("a", { href: stallUrl(lang, "eats", key && "&type=" + key), "aria-current": key === filter && "true" }, t(...pair)))),
        me() ? el("button", { type: "button", class: "btn", disabled: me().muted, onclick: () => { form.replaceChildren(form.firstChild ? "" : compose()); form.querySelector("input")?.focus(); } }, t("＋ Add a place", "＋ 添加餐厅")) : askLogin(t("Log in to vote", "登录后投票"))),
      form, me() && el("p", { class: "hub-facts" }, el("span", {}, t(`${left} of ${heartsEachMonth} hearts left this month`, `本月还剩 ${left} / ${heartsEachMonth} 颗心`)), status),
      shown.length ? el("ol", { class: "hub-ranks" }, shown.map((item) => el("li", {},
        el("div", {}, el("h3", {}, name(item), el("small", {}, item.name[+!zh] !== name(item) ? item.name[+!zh] : "")), el("p", { class: "hub-facts" }, el("span", {}, t(...cuisines[item.cuisine])), el("span", {}, "$".repeat(item.price)), item.dish && el("span", {}, t("Try: ", "推荐：") + item.dish),
          el("a", { href: "https://www.google.com/maps/search/?" + new URLSearchParams({ api: 1, query: `${item.name[0] || item.name[1]} ${item.address || "Gainesville FL"}` }), target: "_blank", rel: "noopener" }, t("Map ↗", "地图 ↗")),
          item.mine && el("button", { type: "button", class: "hub-plain", onclick: (event) => confirm(t("Remove this place and its hearts?", "删除这家餐厅和它的投票？")) && run(event.currentTarget, () => send("uneat", { id: item.id })) }, t("Remove", "删除")))),
        el("button", { type: "button", class: "hub-heart", "aria-pressed": String(item.hearted), "aria-label": t(`Heart ${name(item)}`, `给${name(item)}投票`), title: t(`${item.total} hearts in all`, `累计 ${item.total} 颗心`), onclick: (event) => me() ? run(event.currentTarget, () => send("heart", { id: item.id, on: !item.hearted })) : login() }, el("span", { "aria-hidden": "true" }, item.hearted ? "♥" : "♡"), item.recent))))
        : empty(t("The list is empty. Add your favorite place!", "榜单还是空的，推荐一家你爱吃的吧！")),
    ];
  }

  const query = params();
  if (login && query.has("show")) {
    import("./hub-show.js").then(({ show }) => root.isConnected && show(Number(query.get("show")), lang)).catch(() => {});
    return { root, go, refresh };
  }
  open();
  notices();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, front = root.querySelector(".hub-home");
  // The layers of the picture move a little with the pointer.
  if (!calm && matchMedia("(hover: hover)").matches) front.onpointermove = ({ clientX }) => front.style.setProperty("--look", (clientX / innerWidth - .5).toFixed(3));
  if (login) {
    import("./hub-dresser.js").then(({ mountDresser }) => root.isConnected && mountDresser(root, lang, tips)).catch(() => { /* The picture stays on the stage. */ });
  }
  return { root, go, refresh };
}
