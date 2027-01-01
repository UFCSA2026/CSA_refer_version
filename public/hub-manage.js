// Dashboard → Student Hub: one tab each for announcements, surveys, votes, raffles and restaurants, and one to look after what members post.
import { boards, cuisineGroups, cuisineNames, cuisineOf, itemKinds, itemLimits, levels, ratings, resultPolicies, say } from "./hub-fields.js";
import { mediaId } from "./layout.js";
import { qrSvg } from "./hub-qr.js";
import { api } from "./members.js";
import { eatError, eatFields, eatOf } from "./hub-eats.js";
import { forumSections } from "./forum-sections.js";
import { busy, el, errorText, field, minuteText, read, send, showError } from "./hub-ui.js";

const marks = { news: "📣", raffle: "🎁", vote: "🏆", survey: "📝" };
// A passcode that is easy to read out.
const claimable = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => "ACDEFGHJKMNPQRTUVWXY3479"[n % 24]).join("");
const fresh = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);

export async function mountHubDesk(root, { tab, access, t, zh }) {
  const lang = zh ? "zh" : "en", tr = (pair) => say(pair, zh), desk = el("div", { class: "hub-desk" }), body = el("div", { class: "hub-body" });
  let items = [], now = "";
  desk.append(el("p", {}, !["posts", "eats"].includes(tab) && t("What you open here appears on the Student Hub page right away. Drafts are only visible to editors.", "在这里发布的内容会立即出现在学生中心页面，草稿只有编辑可见。"), " ", el("a", { class: "hub-more", href: `/${lang}/forum`, target: "_blank" }, t("Open the Student Hub ↗", "打开学生中心 ↗"))), body);
  root.replaceChildren(desk);
  const load = async () => { ({ items, now } = await read("manage", { lang })); };
  const show = () => tab === "posts" ? moderation() : tab === "eats" ? restaurants() : list();
  const refresh = async () => { await load(); show(); };
  const words = (error) => ({
    publish: t("Your role can save drafts. Ask someone who can publish to open this.", "您的角色只能保存草稿，请让有发布权限的成员开放。"), answered: t("People have already answered, so the questions can’t change. Close this survey and make a new one.", "已有人作答，题目不能再改。请结束后新建一份问卷。"),
    drawn: t("Winners have been drawn, so this can’t change any more.", "已经开奖，不能再更改。"), empty: t("Nobody is left in the hat.", "没有可抽的参与者了。"),
    open: t("End the raffle before drawing.", "请先结束抽奖，再开奖。"), "image-unavailable": t("One of the pictures is missing. Choose it again.", "有图片无法使用，请重新选择。"),
  })[error.message] || errorText(error, t);

  function list() {
    const mine = items.filter((item) => item.kind === tab), name = t(...itemKinds[tab]);
    body.replaceChildren(el("div", { class: "hub-actions" }, el("button", { type: "button", class: "btn", onclick: () => edit() }, t(`＋ New ${name.toLowerCase()}`, `＋ 新建${name}`))),
      mine.length ? el("div", { class: "hub-desk-list" }, mine.map(row)) : el("p", { class: "hub-empty" }, { news: t("No announcements yet.", "还没有公告。"), raffle: t("No raffles yet. Create one, then press Start when you’re ready for people to enter.", "还没有抽奖。新建后，准备好时点击“开始”即可报名。"), vote: t("No votes yet. Great for singing contests, photo contests and talent shows.", "还没有评选。适合歌手大赛、摄影比赛、才艺表演。"), survey: t("No surveys yet.", "还没有问卷。") }[tab]));
  }
  function row(item) {
    const status = el("output", {}), detail = el("div", { hidden: true }), live = item.status === "open";
    const act = (label, work, more = {}) => el("button", { type: "button", class: more.main ? "btn" : "hub-quiet" + (more.danger ? " is-danger" : ""), "aria-expanded": more.panel && "false", onclick: (event) => { if (!more.sure || confirm(more.sure)) busy(event.currentTarget, async () => { status.textContent = ""; try { await work(); } catch (error) { status.textContent = words(error); } }); } }, label);
    const change = (action, extra) => async () => { await send(action, { id: item.id, ...extra }); await refresh(); };
    const panel = (build) => async () => { if (!detail.hidden) { detail.hidden = true; return; } detail.replaceChildren(...[await build()].flat()); detail.hidden = false; };
    const count = { raffle: t(item.total === 1 ? "1 entry" : `${item.total} entries`, `${item.total} 人报名`), vote: t(`${item.total} voters`, `${item.total} 人投票`), survey: t(item.total === 1 ? "1 reply" : `${item.total} replies`, `${item.total} 份回答`) }[item.kind];
    const times = [item.opens && item.kind !== "news" && t("Opens ", "开始 ") + minuteText(item.opens, zh), item.kind === "news" && item.opens > now && t("Appears ", "发布 ") + minuteText(item.opens, zh), item.closes && !(item.kind === "raffle" && item.state === "closed") && t(item.kind === "raffle" ? "Ends " : "Closes ", "截止 ") + minuteText(item.closes, zh)].filter(Boolean).join(" · ");
    const may = access.publish, raffle = item.kind === "raffle", state = { draft: raffle ? t("Not started", "未开始") : t("Draft", "草稿"), soon: t("Scheduled", "定时"), paused: t("Paused", "已暂停"), open: item.kind === "news" ? t("Published", "已发布") : raffle ? t("Running", "进行中") : t("Open", "进行中"), closed: item.kind === "news" ? t("Hidden", "已下架") : raffle ? t("Ended", "已结束") : t("Closed", "已结束") }[item.state];
    const sureEnd = item.data.auto ? t("End this raffle and draw the winners now? It can’t be started again.", "现在结束并抽出中奖者？结束后不能重新开始。") : t("End this raffle? Nobody else can enter.", "结束此抽奖？之后将不能再报名。");
    return el("article", { class: "hub-desk-item" },
      el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind is-" + item.state }, state), el("span", {}, [item.pinned && "📌", count, times].filter(Boolean).join(" · "))),
      el("h3", {}, tr(item.data.title)),
      raffle && item.data.passcode && el("p", { class: "hub-facts" }, t("Passcode: ", "口令："), el("code", {}, item.data.passcode)),
      raffle && el("div", { class: "hub-actions raffle-run" },
        may && ["draft", "soon"].includes(item.state) && act(t("▶ Start", "▶ 开始"), change("status", { status: "open" }), { main: true }),
        may && item.state === "paused" && act(t("▶ Resume", "▶ 继续"), change("status", { status: "open" }), { main: true }),
        may && item.state === "open" && act(t("❚❚ Pause", "❚❚ 暂停"), change("status", { status: "paused" })),
        may && ["open", "paused"].includes(item.state) && act(t("■ End", "■ 结束"), change("status", { status: "closed" }), { danger: true, sure: sureEnd }),
        may && item.state === "closed" && !item.drawn && act(t("▶ Start again", "▶ 重新开始"), change("status", { status: "open" })),
        item.state === "closed" && act(t("🏆 Winners", "🏆 中奖名单"), panel(() => draw(item, status)), { panel: true, main: true })),
      el("div", { class: "hub-actions" },
        !raffle && may && item.state !== "open" && act(item.kind === "news" ? t("Publish", "发布") : item.state === "closed" ? t("Reopen", "重新开放") : t("Open now", "立即开放"), change("status", { status: "open" })),
        !raffle && may && live && item.state !== "closed" && act(item.kind === "news" ? t("Take down", "下架") : t("Close", "结束"), change("status", { status: "closed" })),
        (may || item.status === "draft") && act(t("Edit", "编辑"), async () => edit(item)),
        may && act(item.pinned ? t("Unpin", "取消置顶") : t("Pin", "置顶"), change("pin", { pinned: !item.pinned })),
        raffle && ["open", "paused"].includes(item.state) && act(t("Who entered", "报名名单"), panel(() => draw(item, status)), { panel: true }),
        ["vote", "survey"].includes(item.kind) && act(t("Results", "结果"), panel(() => results(item)), { panel: true }),
        item.status !== "draft" && ["raffle", "vote"].includes(item.kind) && el("a", { class: "hub-more", href: `/${lang}/forum?show=${item.id}`, target: "_blank" }, t("Big screen ↗", "大屏幕 ↗")),
        item.status !== "draft" && item.kind !== "news" && act(t("QR code", "二维码"), panel(() => code(item)), { panel: true }),
        (may || item.status === "draft") && act(t("Delete", "删除"), change("discard"), { danger: true, sure: t("Delete this and everything people sent for it? This can’t be undone.", "删除此项及所有参与记录？此操作无法撤销。") }), status),
      detail);
  }
  const code = (item) => {
    const link = `${location.origin}/${lang}/forum?stall=${item.kind}&item=${item.id}`;
    return [qrSvg(link, t("QR code for this", "二维码")), el("p", { class: "hub-facts" }, link)];
  };

  /* Results */
  const csv = (name, rows) => el("button", { type: "button", class: "hub-quiet", onclick: () => {
    // A cell that starts like a formula is kept as text, so spreadsheets don't run it.
    const cell = (value) => `"${String(value ?? "").replace(/^(?=[=+\-@\t\r])/, "'").replaceAll('"', '""')}"`;
    const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    el("a", { href: url, download: name + ".csv" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } }, t("Download CSV", "下载 CSV"));
  const bars = (rows, shown = String) => { const most = Math.max(1, ...rows.map(([, total]) => total)); return el("table", { class: "hub-table" }, el("tbody", {}, rows.map(([label, total]) => el("tr", {}, el("td", {}, label), el("td", { style: "width:55%" }, el("span", { class: "hub-meter", style: `--share:${total / most}` }, el("b", {}, shown(total)))))))); };
  const people = (rows) => el("table", { class: "hub-table" }, el("tbody", {}, rows.map((person) => el("tr", {}, el("td", { dir: "auto" }, person.author), el("td", {}, person.classLabel), el("td", {}, new Date(person.created).toLocaleString(zh ? "zh-CN" : "en-US"))))));
  async function results(item) {
    const { data, tally, answers } = await read("results", { id: item.id, lang });
    if (item.kind === "vote") {
      const rows = data.options.map((option) => [tr(option.title), tally[option.id] || 0]).sort((a, b) => b[1] - a[1]);
      return [bars(rows), csv("votes", [[t("Option", "选项"), t("Votes", "票数")], ...rows])];
    }
    if (!answers.length) return el("p", {}, t("No replies yet.", "还没有回答。"));
    const choice = (question, pick) => typeof pick === "string" ? t("Other: ", "其他：") + pick : tr(question.choices[pick]);
    const text = (question, answer) => answer === null || answer === undefined || answer === "" ? "" : ["one", "menu"].includes(question.type) ? choice(question, answer) : question.type === "many" ? answer.map((pick) => choice(question, pick)).join("; ") : String(answer);
    const share = (rows, replies) => bars(rows, (total) => `${total} (${replies ? Math.round(total / replies * 100) : 0}%)`);
    return [el("p", { class: "hub-facts" }, el("b", {}, t(answers.length === 1 ? "1 reply" : `${answers.length} replies`, `${answers.length} 份回答`)), el("span", {}, t("Names aren’t shown.", "不显示姓名。"))), ...data.questions.map((question, i) => {
      const { type, choices = [], other, scale } = question, given = answers.map((answer) => answer[i]).filter((answer) => answer !== null && answer !== undefined && answer !== "" && !(Array.isArray(answer) && !answer.length));
      const list = (rows) => rows.length > 0 && el("ul", { class: "hub-people survey-said" }, rows.map((answer) => el("li", { dir: "auto" }, answer)));
      const numbers = (low, high, name) => [el("p", { class: "hub-facts" }, t("Average ", "平均 ") + (given.length ? (given.reduce((sum, n) => sum + n, 0) / given.length).toFixed(1) : "–")), share(Array.from({ length: high - low + 1 }, (_, n) => [name(high - n), given.filter((answer) => answer === high - n).length]), given.length)];
      const typed = given.flat().filter((answer) => typeof answer === "string");
      return el("div", { class: "hub-rows survey-result" }, el("b", { dir: "auto" }, `${i + 1}. ${tr(question.title)}`), el("small", {}, t(given.length === 1 ? "1 answer" : `${given.length} answers`, `${given.length} 人回答`)),
        type === "stars" ? numbers(1, 5, (n) => "★".repeat(n)) : type === "scale" ? numbers(scale.low, scale.high, (n) => [n, n === scale.low ? tr(scale.labels[0]) : n === scale.high ? tr(scale.labels[1]) : ""].filter((part) => part !== "").join(" · "))
        : choices.length ? [share([...choices.map((name, at) => [tr(name), given.filter((answer) => answer === at || (Array.isArray(answer) && answer.includes(at))).length]), ...(other ? [[t("Other", "其他"), typed.length]] : [])], given.length), list(typed)]
        : list(type === "date" ? given.sort() : given));
    }), csv("survey", [data.questions.map((question) => tr(question.title)), ...answers.map((answer) => data.questions.map((question, i) => text(question, answer[i])))])];
  }
  async function draw(item, status) {
    const { data, people: list, winners, state } = await read("results", { id: item.id, lang }), box = el("div", { class: "hub-rows" });
    const again = async () => box.replaceWith(await draw(item, status));
    const run = (button, action, extra) => busy(button, async () => { try { await send(action, { id: item.id, lang, ...extra }); await again(); } catch (error) { status.textContent = words(error); } });
    box.append(el("p", { class: "hub-facts" }, state !== "closed" ? item.data.auto ? t("The winners are drawn by themselves when the raffle ends.", "抽奖结束时会自动开奖。") : t("End the raffle first, then draw.", "请先结束抽奖，再开奖。")
        : !list.length ? t("Nobody entered.", "没有人报名。") : t("Everyone can win once. With the big screen open, each new winner is revealed there with a drum roll.", "每人最多中一次。打开大屏幕时，每位新中奖者都会在上面滚动揭晓。")),
      ...data.prizes.map((prize, i) => {
        const won = winners.filter((winner) => winner.prize === i);
        return el("div", { class: "hub-row" }, prize.image && el("img", { class: "raffle-thumb", src: prize.image, alt: "" }), el("b", {}, `🎁 ${tr(prize.name)} (${won.length}/${prize.count})`),
          el("div", { class: "hub-rows" }, won.map((winner) => el("p", { class: "hub-winner" }, "🏆 ", el("b", { dir: "auto" }, winner.author), winner.classLabel, el("code", { title: t("The winner sees the same code", "中奖者会看到同样的领奖码") }, winner.code),
            access.publish && el("button", { type: "button", class: "hub-plain", onclick: (event) => confirm(t("Take this prize back and draw someone else?", "收回这份奖品，改抽其他人？")) && run(event.currentTarget, "undraw", { prize: i, code: winner.code }) }, t("Return", "收回")))),
            access.publish && state === "closed" && won.length < prize.count && won.length + winners.filter((winner) => winner.prize !== i).length < list.length && el("div", {}, el("button", { type: "button", class: "btn", onclick: (event) => run(event.currentTarget, "draw", { prize: i }) }, t("Draw one", "抽一位")))));
      }),
      list.length > 0 && el("details", {}, el("summary", {}, t(`Entries (${list.length})`, `报名名单（${list.length}）`)), people(list)),
      list.length > 0 && csv("raffle", [[t("Name", "姓名"), t("Class", "年级"), t("Prize", "奖品"), t("Code", "领奖码")], ...winners.map((winner) => [winner.author, winner.classLabel, tr(data.prizes[winner.prize].name), winner.code])]));
    return box;
  }

  /* Editor. Every text has an English and a Chinese field; one of them is enough. */
  function edit(item) {
    if ((item?.kind || tab) === "survey") return void import("./survey-editor.js").then(({ editSurvey }) => editSurvey(body, item, { access, t, zh, words, saved: refresh, cancel: list })).catch(() => body.prepend(el("p", {}, errorText({}, t))));
    const kind = item?.kind || tab, data = item?.data || {}, rows = el("div", { class: "hub-rows is-wide" });
    const both = (label, name, pair = ["", ""], more = {}) => [field(`${label} · English`, name + "En", { value: pair[0], ...more }), field(`${label} · 中文`, name + "Zh", { value: pair[1], ...more })];
    const pairOf = (box, name) => ["En", "Zh"].map((end) => box.querySelector(`[name="${name + end}"]`).value);
    const rowOf = (...inside) => { const node = el("div", { class: "hub-row" }, inside, el("button", { type: "button", class: "hub-remove", "aria-label": t("Remove", "移除"), onclick: () => node.remove() }, "×")); return node; };
    const add = (label, make, limit) => el("button", { type: "button", class: "hub-quiet is-wide", onclick: () => { if (rows.children.length < limit) { const node = make(); rows.append(node); node.querySelector("input, select").focus(); } } }, label);
    // A picture kept with one row: shown, changed and removed in `shot`.
    const picture = (node, shot, image = "") => {
      const file = el("input", { type: "file", accept: "image/*", hidden: true });
      node.dataset.image = image;
      const paint = async (words) => {
        const id = mediaId(node.dataset.image), src = id ? await (await import("./post-editor.js")).displayUrl(id) : node.dataset.image;
        shot.replaceChildren(...[src && el("img", { src, alt: "" }), el("button", { type: "button", class: "hub-quiet", disabled: !access.upload, onclick: () => file.click() }, node.dataset.image ? t("Change picture", "更换图片") : t("Add a picture", "添加图片")), node.dataset.image && el("button", { type: "button", class: "hub-plain", onclick: () => { node.dataset.image = ""; paint(); } }, t("Remove", "移除")), words && el("output", {}, words), file].filter(Boolean));
      };
      file.onchange = async () => {
        if (!file.files[0]) return;
        try { node.dataset.image = await (await import("./post-editor.js")).uploadImage(file.files[0], t); paint(); } catch (error) { if (error.name !== "AbortError") paint(t("That picture couldn’t be uploaded.", "图片上传失败。")); }
        file.value = "";
      };
      paint();
    };
    const extra = [];
    let collect = () => ({});
    if (kind === "news") {
      extra.push(field(t("Link (optional)", "链接（选填）"), "link", { value: data.link || "", maxlength: 500, placeholder: "https://… or /en/events" }));
      collect = (form) => ({ link: form.elements.link.value });
    }
    if (kind === "raffle") {
      const make = (prize = { name: ["", ""], count: 1 }) => {
        const shot = el("div", { class: "hub-shot" }), node = rowOf(both(t("Prize", "奖品"), "name", prize.name, { maxlength: itemLimits.option }), field(t("How many winners", "中奖人数"), "count", { type: "number", min: 1, max: 100, value: prize.count, required: true }), shot);
        picture(node, shot, prize.image);
        return node;
      };
      rows.append(...(data.prizes || [undefined]).map(make));
      extra.push(el("h4", { class: "is-wide" }, t("Prizes", "奖品")), rows, add(t("＋ Add a prize", "＋ 添加奖品"), () => make(), itemLimits.prizes), el("h4", { class: "is-wide" }, t("Settings", "设置")),
        field(t("Passcode to enter", "报名口令"), "passcode", { value: item ? data.passcode || "" : claimable(), maxlength: itemLimits.passcode, minlength: 4, autocomplete: "off", hint: t("Students type it to enter. Capitals don’t matter. Leave it empty to let every signed-in student enter.", "学生需输入口令才能报名，不分大小写。留空则所有登录学生都可报名。") }),
        field(t("Winners", "开奖方式"), "auto", { options: [["1", t("Automatic, at the end", "结束时自动开奖")], ["", t("I draw them one by one", "由我逐个抽取")]], value: !item || data.auto ? "1" : "" }));
      collect = (form) => ({ passcode: form.elements.passcode.value, auto: Boolean(form.elements.auto.value), prizes: [...rows.children].map((node) => ({ name: pairOf(node, "name"), count: Number(node.querySelector('[name="count"]').value), image: node.dataset.image })) });
    }
    if (kind === "vote") {
      const make = (option = { id: fresh(), title: ["", ""], body: ["", ""], image: "" }) => {
        const shot = el("div", { class: "hub-shot" });
        const node = rowOf(both(t("Name", "名称"), "title", option.title, { maxlength: itemLimits.option }), both(t("About", "介绍"), "body", option.body, { maxlength: itemLimits.detail }), shot);
        node.dataset.id = option.id;
        picture(node, shot, option.image);
        return node;
      };
      rows.append(...(data.options || [undefined, undefined]).map((option) => make(option)));
      extra.push(field(t("Picks per person", "每人可选几项"), "max", { type: "number", min: 1, max: itemLimits.options, value: data.max || 1 }), field(t("Who sees the results", "谁能看到结果"), "policy", { options: Object.entries(resultPolicies).map(([key, name]) => [key, t(...name)]), value: data.policy || "voted" }), rows, add(t("＋ Add a contestant or option", "＋ 添加选手或选项"), () => make(), itemLimits.options));
      collect = (form) => ({ max: Number(form.elements.max.value), policy: form.elements.policy.value, options: [...rows.children].map((node) => ({ id: node.dataset.id, image: node.dataset.image, title: pairOf(node, "title"), body: pairOf(node, "body") })) });
    }
    const save = (status, label, main) => el("button", { type: "button", class: main ? "btn" : "hub-quiet", onclick: (event) => busy(event.currentTarget, async () => {
      if (!form.reportValidity()) return;
      try {
        await send("save", { id: item?.id, updated: item?.updated, kind, status, opens: form.elements.opens ? form.elements.opens.value : item?.opens, closes: form.elements.closes.value, data: { title: pairOf(form, "title"), body: pairOf(form, "body"), ...collect(form) } });
        await refresh();
      } catch (error) {
        showError(form, error, t, error.message !== "invalid" ? words(error) : { title: t("Add a title in English or Chinese.", "请填写英文或中文标题。"), prizes: t("Each prize needs a name and a number.", "每个奖品都需要名称和数量。"), options: t("Add at least two options, each with a name.", "至少添加两个选项，并填写名称。"), max: t("Picks per person can’t be more than the number of options.", "可选数量不能超过选项数。"), closes: kind === "raffle" ? t("The end time has to be in the future.", "结束时间必须晚于现在。") : t("The closing time must be after the opening time.", "截止时间必须晚于开始时间。"), passcode: t("Use 4 to 30 characters for the passcode, or leave it empty.", "口令需为 4–30 个字符，也可以留空。"), link: t("Use a full https:// link, or a page on this site such as /en/events.", "请填写完整的 https:// 链接，或本站页面，如 /zh/events。") }[error.result?.field]);
      }
    }) }, label);
    // A raffle starts by hand, from the list, so it has no opening time here.
    const status = item?.status || "draft", form = el("form", { class: "hub-form", onsubmit: (event) => event.preventDefault() },
      el("h3", { class: "is-wide" }, `${marks[kind]} ${item ? t("Edit", "编辑") : t("New", "新建")} ${t(...itemKinds[kind]).toLowerCase()}`), both(t("Title", "标题"), "title", data.title, { maxlength: itemLimits.title }), both(t("Details", "说明"), "body", data.body, { type: "textarea", maxlength: itemLimits.body }), extra,
      kind !== "raffle" && field(kind === "news" ? t("Publish at (optional, UF time)", "定时发布（选填，UF 时间）") : t("Opens at (optional, UF time)", "开始时间（选填，UF 时间）"), "opens", { type: "datetime-local", value: item?.opens || "" }), field(kind === "news" ? t("Take down at (optional)", "自动下架（选填）") : kind === "raffle" ? t("Ends at (optional, UF time)", "结束时间（选填，UF 时间）") : t("Closes at (optional)", "截止时间（选填）"), "closes", { type: "datetime-local", value: item?.closes || "", ...(kind === "raffle" && { hint: t("Leave it empty to end it yourself.", "留空则由您手动结束。") }) }),
      el("div", { class: "hub-actions" }, kind === "raffle" ? save(status, item ? t("Save changes", "保存修改") : t("Create raffle", "创建抽奖"), true) : status === "draft" ? [access.publish && save("open", t("Save and publish", "保存并发布"), true), save("draft", t("Save draft", "保存草稿"), !access.publish)] : save(status, t("Save changes", "保存修改"), true), el("button", { type: "button", class: "hub-quiet", onclick: list }, t("Cancel", "取消")), el("output", {})));
    body.replaceChildren(form);
    form.querySelector("input").focus();
  }

  /* Gator Eats: every restaurant, and the comments students leave. */
  async function restaurants(note = "") {
    if (!body.firstChild) body.replaceChildren(el("p", {}, t("Loading…", "加载中…")));
    const { items, reviews, error } = await read("eats-desk", { lang }).catch((error) => ({ error: words(error) }));
    if (!items) return body.replaceChildren(el("p", {}, error));
    items.sort((a, b) => tr(a.name).localeCompare(tr(b.name)));
    const holder = el("div"), rows = el("div", { class: "hub-desk-eats" }), status = el("output", {}, note);
    const act = (label, work, danger) => access.publish && el("button", { type: "button", class: "hub-quiet" + (danger ? " is-danger" : ""), onclick: (event) => busy(event.currentTarget, async () => { try { await work(); } catch (error) { status.textContent = words(error); } }) }, label);
    const remove = (target, id, sure) => act(t("Remove", "删除"), async () => { if (confirm(sure)) { await send("moderate", { target, id }); await restaurants(t("Removed.", "已删除。")); } }, true);
    const change = (item) => {
      const form = el("form", { class: "hub-form" }, el("h3", { class: "is-wide" }, item ? t("Edit restaurant", "编辑餐厅") : t("New restaurant", "新建餐厅")), eatFields(t, item), el("div", { class: "hub-actions" }, el("button", { class: "btn" }, t("Save", "保存")), el("button", { type: "button", class: "hub-quiet", onclick: () => holder.replaceChildren() }, t("Cancel", "取消")), el("output", {})));
      form.onsubmit = (event) => { event.preventDefault(); busy(form.querySelector(".btn"), async () => { try { await send("eat-save", { id: item?.id, ...eatOf(form) }); await restaurants(t("Saved. It’s on the page now.", "已保存，页面已更新。")); } catch (error) { showError(form, error, t, error.message === "full" ? t("The list is full.", "榜单已满。") : eatError(error, t) || words(error)); } }); };
      holder.replaceChildren(form);
      holder.scrollIntoView({ block: "center" });
      form.querySelector("input").focus({ preventScroll: true });
    };
    const search = el("input", { type: "search", placeholder: t("Search by name", "按名称搜索"), "aria-label": t("Search restaurants", "搜索餐厅"), oninput: () => draw() });
    const pick = (label, list) => el("select", { "aria-label": label, onchange: () => draw() }, [["", label], ...Object.entries(list).map(([key, pair]) => [key, t(...pair)])].map(([key, name]) => el("option", { value: key }, name)));
    const type = pick(t("Every cuisine", "全部菜系"), cuisineGroups), level = pick(t("Every level", "全部类型"), levels);
    const draw = () => {
      const found = items.filter((item) => (!type.value || cuisineOf(item.cuisine) === type.value) && (!level.value || item.level === level.value) && item.name.join(" ").toLowerCase().includes(search.value.trim().toLowerCase()));
      rows.replaceChildren(el("p", { class: "hub-facts" }, t(`${found.length} of ${items.length} restaurants`, `${found.length} / ${items.length} 家`)), ...found.map((item) => el("article", {}, el("div", {}, el("b", { dir: "auto" }, item.name.filter(Boolean).join(" · ")),
        el("small", {}, [t(...cuisineNames[item.cuisine]), t(...levels[item.level]), item.address, item.total ? `★ ${item.score.toFixed(1)} (${item.total})` : ""].filter(Boolean).join(" · "))), act(t("Edit", "编辑"), async () => change(item)), remove("eat", item.id, t("Remove this restaurant with its ratings and comments? This can’t be undone.", "删除这家餐厅及其所有评分和评论？此操作无法撤销。")))));
    };
    draw();
    body.replaceChildren(el("p", {}, t("Changes show on Gator Eats right away. The first list came from public listings, so correct anything that has moved or closed.", "修改会立即显示在美食榜上。最初的名单来自公开信息，如有搬迁或停业，请在此更正。")),
      el("div", { class: "eats-tools" }, search, type, level, access.publish && el("button", { type: "button", class: "btn", onclick: () => change() }, t("＋ New restaurant", "＋ 新建餐厅"))), status, holder, rows,
      el("h3", {}, t("Comments", "评论")), reviews.length ? el("div", { class: "hub-desk-list" }, reviews.map((review) => el("article", { class: "hub-desk-item" }, el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind" }, tr(review.name)), el("span", { dir: "auto" }, review.author)),
        el("p", { dir: "auto" }, review.body), el("p", { class: "hub-facts" }, Object.entries(ratings).map(([key, pair]) => el("span", {}, `${t(...pair)} ${review[key]}`))), el("div", { class: "hub-actions" }, remove("review", review.id, t("Remove this rating and comment?", "删除这条评分和评论？")))))) : el("p", { class: "hub-empty" }, t("No comments yet.", "还没有评论。")));
  }

  /* Member posts */
  async function moderation() {
    body.replaceChildren(el("p", {}, t("Loading…", "加载中…")));
    const { posts, error } = await read("moderate", { lang }).catch((error) => ({ error: words(error) }));
    if (!posts) return body.replaceChildren(el("p", {}, error));
    const talk = el("section", { class: "hub-desk-list" });
    // Every board of the forum together, newest first, comments included.
    const forum = async (before) => {
      const page = await api("forum?" + new URLSearchParams({ view: "moderate", lang, ...(before && { before }) })).catch((error) => ({ error }));
      if (page.error) return talk.append(el("p", {}, words(page.error)));
      if (!before && !page.items.length) talk.append(el("p", { class: "hub-empty" }, t("Nothing posted yet.", "还没有内容。")));
      talk.append(...page.items.map((item) => {
        const board = forumSections.find(([key]) => key === item.section);
        return el("article", { class: "hub-desk-item" },
          el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind" }, `${t(board[1], board[2])} · ${item.parent ? t("Comment", "评论") : t("Post", "帖子")}`), el("span", { dir: "auto" }, [item.author, item.classLabel, item.member].filter(Boolean).join(" · ")), el("time", {}, new Date(item.created).toLocaleString(zh ? "zh-CN" : "en-US", { dateStyle: "medium", timeStyle: "short" }))),
          item.title && el("h3", { dir: "auto" }, item.title), item.body && el("p", { dir: "auto" }, item.body),
          item.files.length > 0 && el("div", { class: "hub-desk-files" }, item.files.map((file) => { const src = "/api/forum-media/" + file.id; return file.type.startsWith("video/") ? el("video", { src: src + "#t=0.05", controls: true, playsinline: true, preload: "metadata" }) : el("a", { href: src, target: "_blank" }, el("img", { src, alt: t("Picture in this post", "帖子图片"), loading: "lazy" })); })),
          el("div", { class: "hub-actions" }, access.publish && el("button", { type: "button", class: "hub-quiet is-danger", onclick: (event) => confirm(item.parent ? t("Remove this comment and any replies to it for everyone?", "确定删除这条评论及其回复？所有人都将看不到。") : t("Remove this post and all its comments for everyone?", "确定删除此帖及其所有评论？所有人都将看不到。")) && busy(event.currentTarget, async () => { try { await api("forum", { action: "moderate", id: item.id }); moderation(); } catch (error) { alert(words(error)); } }) }, t("Remove", "删除"))));
      }));
      if (page.before) talk.append(el("button", { type: "button", class: "hub-quiet", onclick: (event) => { event.currentTarget.remove(); forum(page.before); } }, t("Load older", "加载更多")));
    };
    const remove = (target, id) => access.publish && el("button", { type: "button", class: "hub-quiet is-danger", onclick: (event) => confirm(t("Remove this for everyone?", "确定删除？所有人都将看不到。")) && busy(event.currentTarget, async () => { await send("moderate", { target, id }).catch((error) => alert(words(error))); moderation(); }) }, t("Remove", "删除"));
    const kinds = { buddy: t("Buddies", "找搭子"), carpool: t("Carpool", "拼车"), market: t("Market", "跳蚤市场") };
    body.replaceChildren(el("p", {}, t("The latest from the Anonymous Forum and the boards. Restaurants and their comments are under Gator Eats. To mute someone, use People. Forum readers only see the nickname and class. The name beside it is shown here only, so please keep it private.", "匿名论坛和各版块的最新发布。餐厅和评论在“美食榜”中管理。如需禁言，请前往“人员”。论坛里只显示匿名昵称和年级，旁边的名称仅在此处可见，请勿外传。")),
      el("h3", {}, t("Anonymous Forum", "匿名论坛")), talk, el("h3", {}, t("Boards", "版块")),
      posts.length ? el("div", { class: "hub-desk-list" }, posts.map((post) => el("article", { class: "hub-desk-item" }, el("div", { class: "hub-card-top" }, el("span", { class: "hub-kind" }, `${kinds[post.kind]} · ${t(...boards[post.kind].categories[post.category])}`), el("span", { dir: "auto" }, post.author)), el("h3", { dir: "auto" }, post.kind === "carpool" ? `${post.from} → ${post.to}` : post.title), post.body && el("p", { dir: "auto" }, post.body), el("div", { class: "hub-actions" }, remove("post", post.id))))) : el("p", { class: "hub-empty" }, t("Nothing posted yet.", "还没有内容。")));
    forum();
  }
  if (!["posts", "eats"].includes(tab)) await load();
  show();
}
