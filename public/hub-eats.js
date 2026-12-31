// Gator Eats: Gainesville's restaurants by cuisine and level, rated by students for taste, service and environment.
import { cuisineGroups, cuisineNames, cuisineOf, cuisines, eatLimits, levels, ratings } from "./hub-fields.js";
import { busy, el, errorText, field, read, send, showError, shuffled } from "./hub-ui.js";

export const mapUrl = (item) => "https://www.google.com/maps/search/?" + new URLSearchParams({ api: 1, query: `${item.name[0] || item.name[1]} ${item.address} Gainesville FL` });
// The fields of a restaurant, for students here and for the board on the dashboard.
export const eatFields = (t, { name = ["", ""], cuisine = "", level = "dinein", price = 0, dish = "", address = "" } = {}) => [
  field(t("Name in English", "英文名"), "en", { maxlength: eatLimits.name, value: name[0] }), field(t("Name in Chinese (optional)", "中文名（选填）"), "zh", { maxlength: eatLimits.name, value: name[1] }),
  field(t("Cuisine", "菜系"), "cuisine", { options: Object.entries(cuisineNames).map(([key, pair]) => [key, t(...pair)]), value: cuisine }), field(t("Level", "类型"), "level", { options: Object.entries(levels).map(([key, pair]) => [key, t(...pair)]), value: level }),
  field(t("Price", "价位"), "price", { options: [[0, t("Not sure", "不确定")], ...[1, 2, 3, 4].map((n) => [n, "$".repeat(n)])], value: String(price) }), field(t("Order this (optional)", "推荐菜（选填）"), "dish", { maxlength: eatLimits.dish, value: dish }),
  field(t("Address (optional)", "地址（选填）"), "address", { maxlength: eatLimits.address, value: address }),
];
export const eatOf = (form) => { const { en, zh, price, ...data } = Object.fromEntries(new FormData(form)); return { ...data, name: [en, zh], price: Number(price) }; };
export const eatError = (error, t) => ({ taken: t("That one is already on the list.", "这家已经在榜上了。"), full: t(`You can add up to ${eatLimits.each} places.`, `每人最多添加 ${eatLimits.each} 家。`), language: t("Please remove this wording: ", "请删除以下不当用语：") + (error.result?.words || []).join(", ") })[error.message]
  || (error.result?.field === "name" && t("Give it a name in English or Chinese.", "请填写英文名或中文名。")) || "";

export async function eats({ lang, zh, t, tr, me, login, params, askLogin, fresh }) {
  let { items } = await read("eats", { lang });
  const asked = params(), pickOf = (list, key) => Object.hasOwn(list, asked.get(key) || "") ? asked.get(key) : "";
  const now = { level: pickOf(levels, "level"), type: cuisineOf(pickOf(cuisines, "type")), sort: "cuisine", words: "", open: Number(asked.get("item")) || 0 };
  const name = (item) => tr(item.name), other = (item) => item.name[+!zh] && item.name[+!zh] !== name(item) ? item.name[+!zh] : "";
  const list = el("div", { class: "eats-list" }), form = el("div"), count = el("p", { class: "eats-count", "aria-live": "polite" });
  const reload = async () => { ({ items } = await read("eats", { lang })); if (fresh()) draw(); };
  const shown = (but = "") => items.filter((item) => (but === "level" || !now.level || item.level === now.level) && (but === "type" || !now.type || cuisineOf(item.cuisine) === now.type)
    && (!now.words || [...item.name, item.dish, item.address, ...cuisineNames[item.cuisine]].join(" ").toLowerCase().includes(now.words)));

  /* One restaurant: a line of the menu that opens into its ratings, comments and the student's own rating. */
  const five = (value) => el("span", { class: "eats-bar", style: `--share:${value / 5}` });
  const starLine = (value) => el("span", { class: "eats-line", style: `--share:${value / 5}`, "aria-hidden": "true" }, "★★★★★");
  const people = (item) => t(item.total === 1 ? "1 rating" : item.total + " ratings", item.total + " 人评分");
  const spoken = (item) => t(`${item.score.toFixed(1)} out of 5 from ${item.total}`, `${item.total} 人评分，平均 ${item.score.toFixed(1)}`);
  const canRate = () => me() && !me().muted;
  // Five stars to tap. They open the full rating with that many stars filled in for each part.
  const tapStars = (item, tapped) => el("span", { class: "eats-tap", role: "group", "aria-label": t("Rate ", "给这家评分：") + name(item) }, [1, 2, 3, 4, 5].map((n) =>
    el("button", { type: "button", "aria-label": t(`${n} of 5`, `${n} 分`), onclick: () => tapped(n) }, "★")));
  let started = 0;
  function openItem(item, stars = 0) {
    Object.assign(now, { open: item.id }); started = stars; draw(false); started = 0;
    const row = list.querySelector(`[data-item="${item.id}"]`);
    row?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    row?.querySelector(stars ? ".eats-rate input:checked" : ".eats-head")?.focus({ preventScroll: true });
  }
  function entry(item) {
    const open = now.open === item.id, detail = el("div", { class: "eats-detail", id: "eat-" + item.id, hidden: !open });
    const head = el("button", { type: "button", class: "eats-head", "aria-expanded": String(open), "aria-controls": "eat-" + item.id, onclick: () => {
      now.open = now.open === item.id ? 0 : item.id;
      for (const button of list.querySelectorAll('.eats-head[aria-expanded="true"]')) if (button !== head) { button.setAttribute("aria-expanded", "false"); button.closest("li").querySelector(".eats-detail").hidden = true; }
      detail.hidden = !now.open;
      head.setAttribute("aria-expanded", String(!detail.hidden));
      if (!detail.hidden && !detail.firstChild) fill(item, detail);
    } },
      el("span", { class: "eats-name" }, el("strong", { dir: "auto" }, name(item)), other(item) && el("small", { dir: "auto" }, other(item)),
        el("span", {}, [t(...levels[item.level]), (cuisineOf(item.cuisine) !== item.cuisine || (now.sort !== "cuisine" && !now.type)) && t(...cuisines[item.cuisine]), "$".repeat(item.price), item.dish && t("Try ", "推荐：") + item.dish].filter(Boolean).join(" · "))),
      item.total ? el("span", { class: "eats-score", role: "img", "aria-label": spoken(item) }, el("b", {}, item.score.toFixed(1)), el("span", {}, starLine(item.score), el("small", {}, people(item)))) : el("span", { class: "eats-score is-new" }, el("small", {}, t("No ratings yet", "还没人评分"))));
    const parts = item.total > 0 && el("dl", { class: "eats-glance" }, Object.entries(ratings).map(([key, pair]) => el("div", {}, el("dt", {}, t(...pair)), el("dd", {}, el("b", {}, item[key].toFixed(1)), five(item[key])))));
    const own = item.mine && Object.keys(ratings).reduce((sum, key) => sum + item.mine[key], 0) / 3;
    const ask = canRate() && el("div", { class: "eats-ask" }, ...(item.mine
      ? [el("span", {}, t("You gave it ", "你打了 "), el("b", {}, own.toFixed(1))), el("button", { type: "button", class: "hub-plain", onclick: () => openItem(item) }, t("Change", "修改"))]
      : [el("span", {}, item.total ? t("Been here? Rate it", "吃过？来打分") : t("Be the first to rate it", "来当第一个打分的人")), tapStars(item, (n) => openItem(item, n))]));
    if (open) fill(item, detail);
    return el("li", { "data-item": item.id }, head, parts, ask, detail);
  }
  function fill(item, detail) {
    const talk = el("ul", { class: "eats-talk" }), status = el("output", {});
    detail.replaceChildren(
      el("div", { class: "eats-facts" }, item.address && el("span", { dir: "auto" }, item.address), el("a", { href: mapUrl(item), target: "_blank", rel: "noopener" }, t("Map ↗", "地图 ↗")),
        item.own && item.total - (item.mine ? 1 : 0) === 0 && el("button", { type: "button", class: "hub-plain", onclick: (event) => confirm(t("Take this place off the list?", "从榜单中删除这家餐厅？")) && busy(event.currentTarget, () => send("uneat", { id: item.id }).then(reload).catch((error) => { status.textContent = errorText(error, t); })) }, t("Remove", "删除"))),
      me() ? rater(item, started) : askLogin(t("Log in to rate", "登录后评分")), status, talk);
    if (item.comments) read("reviews", { id: item.id, lang }).then(({ items: said }) => talk.replaceChildren(...said.map((one) => el("li", {},
      el("p", {}, el("b", { dir: "auto" }, one.author), one.classLabel && el("small", {}, one.classLabel), el("small", {}, Object.entries(ratings).map(([key, pair]) => `${t(...pair)} ${one[key]}`).join(" · ")), el("time", {}, new Intl.DateTimeFormat(zh ? "zh-CN" : "en-US", { dateStyle: "medium" }).format(one.created))),
      el("p", { dir: "auto" }, one.body))))).catch(() => {});
  }
  function rater(item, given, done) {
    if (me().muted) return "";
    const mine = item.mine || (given ? Object.fromEntries(Object.keys(ratings).map((key) => [key, given])) : {});
    const stars = ([key, pair]) => el("fieldset", { class: "eats-stars" }, el("legend", {}, t(...pair)), el("span", {}, [1, 2, 3, 4, 5].map((n) => {
      const input = el("input", { type: "radio", name: key, value: n, required: true, "aria-label": t(`${n} of 5`, `${n} 分`) });
      input.checked = mine[key] === n;
      return el("label", {}, input, el("span", { "aria-hidden": "true" }, "★"));
    })));
    const node = el("form", { class: "eats-rate" }, el("h4", {}, item.mine ? t("Your rating", "你的评分") : given ? t("Adjust each part, then post", "调整每一项，然后提交") : t("Rate it", "来打个分")), el("div", { class: "eats-picks" }, Object.entries(ratings).map(stars)),
      field(t("Comment (optional)", "评论（选填）"), "body", { type: "textarea", maxlength: eatLimits.comment, value: mine.body || "", rows: 2 }),
      el("div", { class: "hub-actions" }, el("button", { class: "btn" }, item.mine ? t("Save changes", "保存修改") : t("Post rating", "提交评分")),
        item.mine && el("button", { type: "button", class: "hub-plain", onclick: (event) => busy(event.currentTarget, () => send("unrate", { id: item.id }).then(reload).catch((error) => showError(node, error, t))) }, t("Delete my rating", "删除我的评分")), el("output", {})));
    node.onsubmit = (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(node));
      busy(node.querySelector(".btn"), async () => {
        try { await send("rate", { id: item.id, body: data.body, ...Object.fromEntries(Object.keys(ratings).map((key) => [key, Number(data[key])])) }); await reload(); if (done) done(); else list.querySelector(`[data-item="${item.id}"] .eats-head`)?.focus({ preventScroll: true }); } catch (error) { showError(node, error, t, eatError(error, t)); }
      });
    };
    return node;
  }

  /* Filters */
  const chip = (key, value, words) => el("button", { type: "button", "aria-pressed": String(now[key] === value), onclick: () => { now[key] = value; now.open = 0; draw(); bar.querySelector(`.is-${key} [aria-pressed="true"]`)?.focus({ preventScroll: true }); } }, words);
  const levelChips = el("div", { class: "eats-tabs is-level", role: "group", "aria-label": t("Level", "类型") }), typeChips = el("div", { class: "eats-types is-type", role: "group", "aria-label": t("Cuisine", "菜系") });
  const search = el("input", { type: "search", placeholder: t("Search a name or dish", "搜索店名或菜名"), "aria-label": t("Search restaurants", "搜索餐厅"), oninput: () => { now.words = search.value.trim().toLowerCase(); draw(false); } });
  const sort = el("select", { "aria-label": t("Sort", "排序"), onchange: () => { now.sort = sort.value; draw(false); } }, [["cuisine", t("By cuisine", "按菜系")], ["score", t("Top rated", "评分最高")], ["total", t("Most rated", "评分最多")], ["name", t("A to Z", "按名称")]].map(([key, label]) => el("option", { value: key }, label)));
  const bar = el("div", { class: "eats-bar-top" }, levelChips, typeChips);
  function draw(chips = true) {
    if (chips) {
      const inType = shown("level"), inLevel = shown("type"), scrolled = typeChips.scrollLeft;
      levelChips.replaceChildren(...[["", ["All", "全部"]], ...Object.entries(levels)].map(([key, pair]) => chip("level", key, [t(...pair), el("small", {}, key ? inType.filter((item) => item.level === key).length : inType.length)])));
      typeChips.replaceChildren(...[["", ["All cuisines", "全部菜系"]], ...Object.entries(cuisineGroups).filter(([key]) => now.type === key || inLevel.some((item) => cuisineOf(item.cuisine) === key))].map(([key, pair]) => chip("type", key, t(...pair))));
      typeChips.scrollLeft = scrolled;
    }
    const found = shown(), rows = (group) => el("ol", {}, group.map(entry));
    count.textContent = t(found.length === 1 ? "1 restaurant" : found.length + " restaurants", found.length + " 家餐厅");
    decide.disabled = !found.length;
    // The server sends the best rated first.
    if (!found.length) list.replaceChildren(el("p", { class: "hub-empty" }, t("Nothing matches. Try another filter, or add the place yourself.", "没有找到，换个筛选条件，或者自己添加一家吧。")));
    else {
      const sorted = (group) => now.sort === "total" ? [...group].sort((a, b) => b.total - a.total) : now.sort === "name" ? [...group].sort((a, b) => name(a).localeCompare(name(b), zh ? "zh-CN" : "en")) : group;
      if (now.sort !== "cuisine" && !now.type) list.replaceChildren(rows(sorted(found)));
      else list.replaceChildren(...Object.keys(cuisineGroups).map((key) => [key, found.filter((item) => cuisineOf(item.cuisine) === key)]).filter(([, group]) => group.length).map(([key, group]) =>
        el("section", {}, el("h3", {}, t(...cuisines[key]), el("small", {}, group.length)), !now.words && topThree(group), rows(sorted(group)))));
    }
    drawPrompt();
  }
  // The three best of a cuisine, in the server's order. A place opens its line in the list below.
  function topThree(group) {
    const best = group.filter((item) => item.total).slice(0, 3), seats = Math.min(3, group.length);
    if (!best.length) return el("p", { class: "eats-top-none" }, el("b", {}, t("Top 3", "前三名")), t("Nobody has rated these yet. Your rating starts the ranking.", "这一类还没人评分，你的评分会开启榜单。"));
    return el("div", { class: "eats-top" }, el("h4", {}, t("Top 3", "前三名")), el("ol", {}, Array.from({ length: seats }, (_, i) => best[i]
      ? el("li", { class: "is-" + (i + 1) }, el("button", { type: "button", onclick: () => openItem(best[i]) }, el("i", {}, i + 1), el("strong", { dir: "auto" }, name(best[i])), el("span", { role: "img", "aria-label": spoken(best[i]) }, el("b", {}, best[i].score.toFixed(1)), starLine(best[i].score), el("small", {}, people(best[i])))))
      : el("li", { class: "is-open" }, el("i", {}, i + 1), el("span", {}, t("Open spot. Rate a place to fill it.", "虚位以待，等你来评"))))));
  }

  /* Asks about one place at a time that the student hasn't rated, from what is shown. */
  const prompt = el("div", { class: "eats-prompt" }), skipped = new Set(), order = new Map(shuffled(items).map((item, i) => [item.id, i]));
  let asking = 0, thanks = false;
  function drawPrompt() {
    if (prompt.querySelector("form")) return;
    const left = shown().filter((item) => !item.mine && !skipped.has(item.id)).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)), rated = items.filter((item) => item.mine).length;
    const item = left.find(({ id }) => id === asking) || left[0];
    prompt.hidden = !canRate() || !item;
    if (prompt.hidden) return;
    asking = item.id;
    prompt.replaceChildren(el("p", { "aria-live": "polite" }, el("small", {}, thanks ? t("Thank you! Next one:", "谢谢！下一家：") : t("Help rank Gainesville’s food", "一起给甘村美食排名")), el("span", {}, t("Have you eaten at ", "你吃过 "), el("strong", { dir: "auto" }, name(item)), t("?", "吗？"))),
      tapStars(item, (n) => {
        const form = rater(item, n, () => { prompt.replaceChildren(); thanks = true; drawPrompt(); prompt.querySelector("button")?.focus({ preventScroll: true }); });
        prompt.append(form);
        prompt.querySelector(".eats-tap").remove();
        prompt.querySelector(".eats-skip").onclick = () => { form.remove(); drawPrompt(); };
        prompt.querySelector(".eats-skip").textContent = t("Cancel", "取消");
        form.querySelector("input:checked").focus({ preventScroll: true });
      }),
      el("button", { type: "button", class: "hub-quiet eats-skip", onclick: () => { skipped.add(item.id); thanks = false; drawPrompt(); prompt.querySelector(".eats-skip")?.focus({ preventScroll: true }); } }, t("Not yet, next", "没吃过，下一家")),
      rated ? el("small", { class: "eats-mine" }, t(`You’ve rated ${rated}`, `你已评 ${rated} 家`)) : "");
  }

  // Can't decide? It flips through what is shown and stops somewhere.
  const answer = el("strong", { "aria-live": "polite" }, "?"), decide = el("button", { type: "button", class: "btn", onclick: () => busy(decide, async () => {
    const bag = shown(), final = bag[Math.floor(Math.random() * bag.length)], calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    answer.setAttribute("aria-live", "off");
    for (let i = 0; !calm && i < 14 && fresh(); i++) { answer.textContent = name(shuffled(bag)[0]); await new Promise((done) => setTimeout(done, 40 + i * i)); }
    answer.setAttribute("aria-live", "polite");
    answer.replaceChildren(el("a", { href: mapUrl(final), target: "_blank", rel: "noopener" }, name(final)));
  }) }, t("Decide for me", "帮我决定"));
  const compose = () => {
    const node = el("form", { class: "hub-form" }, eatFields(t, { cuisine: now.type, level: now.level || "dinein" }), el("div", { class: "hub-actions" }, el("button", { class: "btn" }, t("Add it", "添加")), el("button", { type: "button", class: "hub-quiet", onclick: () => form.replaceChildren() }, t("Cancel", "取消")), el("output", {})));
    node.onsubmit = (event) => {
      event.preventDefault();
      busy(node.querySelector(".btn"), async () => { try { now.open = (await send("eat", eatOf(node))).id; form.replaceChildren(); Object.assign(now, { level: "", type: "", words: "" }); search.value = ""; await reload(); list.querySelector(`[data-item="${now.open}"]`)?.scrollIntoView({ block: "center" }); } catch (error) { showError(node, error, t, eatError(error, t)); } });
    };
    return node;
  };
  draw();
  return [
    el("div", { class: "eats-decide" }, el("span", {}, t("What should I eat today?", "今天吃什么？")), answer, decide), prompt, bar,
    el("div", { class: "eats-tools" }, search, sort, me() ? el("button", { type: "button", class: "hub-quiet", disabled: me().muted, onclick: () => { form.replaceChildren(form.firstChild ? "" : compose()); form.querySelector("input")?.focus(); } }, t("＋ Add a place", "＋ 添加餐厅")) : askLogin(t("Log in to rate", "登录后评分"))),
    form, count, list,
  ];
}
