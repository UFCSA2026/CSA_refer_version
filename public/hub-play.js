// The games stall: the daily riddle, a catching game, fortune sticks, event stamps, and tools for hosts.
import { loadGator } from "./gator.js";
import { catchLimit } from "./hub-fields.js";
import { busy, el, errorText, field, read, send, shuffled } from "./hub-ui.js";

const fortunes = [
  ["上上签", "Great luck", "长风破浪会有时，直挂云帆济沧海。", "The wind is behind you. Start the big thing today."], ["上上签", "Great luck", "好雨知时节，当春乃发生。", "Good news arrives right when you need it."],
  ["上签", "Good luck", "山重水复疑无路，柳暗花明又一村。", "That stuck problem set has a way out. Try another angle."], ["上签", "Good luck", "海内存知己，天涯若比邻。", "Text an old friend. They were thinking of you too."],
  ["上签", "Good luck", "春风得意马蹄疾，一日看尽长安花。", "Your hard work is about to pay off."], ["上签", "Good luck", "莫愁前路无知己，天下谁人不识君。", "Say hi to someone new this week."],
  ["中签", "Fair luck", "欲穷千里目，更上一层楼。", "One more floor of Marston, one more page. Keep going."], ["中签", "Fair luck", "纸上得来终觉浅，绝知此事要躬行。", "Go to office hours. Really."],
  ["中签", "Fair luck", "采菊东篱下，悠然见南山。", "Take a slow walk around Lake Alice."], ["中签", "Fair luck", "劝君更尽一杯酒，西出阳关无故人。", "Boba counts. Share one with a friend."],
  ["小签", "Take it easy", "谁知盘中餐，粒粒皆辛苦。", "Eat a proper meal before you study."], ["小签", "Take it easy", "留得青山在，不怕没柴烧。", "Sleep first. The assignment can wait until morning."],
];

export async function games(here) {
  const { lang, zh, t, tr, me, params, askLogin, reload } = here, data = await read("games", { lang });
  const box = (key, mark, title, ...children) => el("section", { class: "hub-card hub-game hub-game-" + key }, el("h3", {}, el("span", { "aria-hidden": "true" }, mark), title), ...children);
  const ranks = (title, rows, unit) => rows.length > 0 && el("details", {}, el("summary", {}, title), el("ol", {}, rows.map((row) => el("li", { class: row.me ? "is-me" : "" }, el("b", { dir: "auto" }, row.author), el("span", {}, row.score + unit)))));

  /* Riddle */
  const note = el("output", {}), { riddle } = data;
  const guess = el("form", { class: "hub-guess" }, el("input", { name: "guess", maxlength: 60, required: true, autocomplete: "off", "aria-label": t("Your answer", "你的谜底"), placeholder: riddle.size ? `${riddle.size} 个字` : t("Your answer", "你的谜底") }), el("button", { class: "btn" }, t("Guess", "猜！")));
  guess.onsubmit = (event) => {
    event.preventDefault();
    busy(guess.querySelector("button"), async () => {
      try {
        const { solved, answer } = await send("riddle", { lang, guess: guess.elements.guess.value });
        if (!solved) { note.textContent = shuffled([t("Not quite. Try again!", "不对哦，再想想！"), t("Close? Maybe. Correct? No.", "差一点点，再猜猜！"), t("The lantern stays lit. One more guess!", "灯笼还亮着，再来！")])[0]; guess.elements.guess.select(); return; }
        guess.replaceWith(el("p", { class: "hub-in" }, t(`✓ Yes! It’s “${answer}”.`, `✓ 猜对啦！谜底是“${answer}”。`)));
        note.textContent = t("A new riddle hangs up at midnight.", "明天零点换新灯谜。");
        loadGator().then((gator) => gator?.play("dance"));
      } catch (error) { note.textContent = errorText(error, t); }
    });
  };
  const riddleBox = box("riddle", "🏮", t("Riddle of the day", "今日灯谜"), el("p", { class: "hub-puzzle" }, riddle.question),
    riddle.solved ? el("p", { class: "hub-in" }, t(`✓ Solved: “${riddle.answer}”. Come back tomorrow!`, `✓ 已猜中：“${riddle.answer}”。明天再来！`)) : me() ? guess : askLogin(t("Log in to answer", "登录后猜谜")), note,
    riddle.days > 0 && el("p", { class: "hub-facts" }, t(`You’ve solved ${riddle.days} so far.`, `你已猜中 ${riddle.days} 道。`)), ranks(t("This month’s best guessers", "本月猜谜榜"), data.solvers, t(" solved", " 道")));

  /* Fortune sticks */
  const slip = el("div", { class: "hub-slip", "aria-live": "polite" }, el("p", {}, t("Think of a question, then shake.", "心里默念一个问题，再摇一摇。")));
  const tube = el("div", { class: "hub-tube", "aria-hidden": "true" }, Array.from({ length: 7 }, () => el("i")), el("b", { lang: "zh-Hans" }, "签"));
  const shake = el("button", { type: "button", class: "btn", onclick: () => busy(shake, async () => {
    tube.classList.add("is-shaking");
    await new Promise((done) => setTimeout(done, 1100));
    tube.classList.remove("is-shaking");
    const [rank, rankEn, poem, meaning] = fortunes[Math.floor(Math.random() * fortunes.length)];
    slip.replaceChildren(el("strong", {}, t(rankEn, rank)), el("p", { lang: "zh-Hans" }, poem), !zh && el("p", {}, meaning));
  }) }, t("Shake the sticks", "摇签"));
  const fortuneBox = box("fortune", "🎋", t("Fortune sticks", "求签"), el("div", { class: "hub-draw" }, tube, slip), shake);

  /* Stamps */
  const stampNote = el("output", {}), stampForm = el("form", { class: "hub-guess" }, el("input", { name: "code", maxlength: 20, required: true, autocomplete: "off", autocapitalize: "characters", value: params().get("stamp") || "", "aria-label": t("Event code", "活动口令"), placeholder: t("Event code", "活动口令") }), el("button", { class: "btn" }, t("Stamp it", "盖章")));
  stampForm.onsubmit = (event) => {
    event.preventDefault();
    busy(stampForm.querySelector("button"), async () => {
      try { await send("stamp", { code: stampForm.elements.code.value }); history.replaceState(null, "", location.pathname + "?stall=games"); reload(); } catch (error) { stampNote.textContent = error.message === "missing" ? t("That code isn’t open right now.", "口令不正确，或活动已结束。") : errorText(error, t); }
    });
  };
  const got = data.stamps.filter((stamp) => stamp.got).length;
  const stampBox = box("stamps", "📖", t("Event passport", "集章护照"), el("p", { class: "hub-facts" }, t("Get a code at each event and collect the stamps.", "每次参加活动，用现场口令盖一个章。"), got > 0 && el("b", {}, t(` ${got} collected`, ` 已集 ${got} 枚`))),
    data.stamps.length > 0 && el("ul", { class: "hub-stamps" }, data.stamps.map((stamp) => el("li", { class: stamp.got ? "is-got" : "", title: tr(stamp.title) }, el("span", { "aria-hidden": "true" }, stamp.got ? stamp.icon : "?"), el("small", {}, tr(stamp.title), !stamp.got && el("span", { class: "hub-hidden" }, t(" (not collected)", "（未集）")))))),
    me() ? stampForm : askLogin(t("Log in to collect", "登录后集章")), stampNote);

  return [catcher(here, data, box, ranks), riddleBox, fortuneBox, stampBox, wheel(here, box), teams(here, box)];
}

/* Catch the snacks. The visitor's own dressed-up mascot does the catching. */
function catcher({ t, me, askLogin, reload, fresh }, data, box, ranks) {
  const width = 640, height = 400, canvas = el("canvas", { width, height, tabindex: 0, "aria-label": t("Catching game. Move with the arrow keys or your finger.", "接零食小游戏，用方向键或手指移动。") }), ink = canvas.getContext("2d");
  const good = ["🥟", "🧋", "🍊", "🥮", "🍡", "🥠"], note = el("output", {}), start = el("button", { type: "button", class: "btn" }, t("Play", "开始"));
  let sprite, x = width / 2, aim = x, things = [], score = 0, lives = 3, clock = 0, last = 0, next = 0, running = false, keys = 0, flash = 0;
  const lead = () => 1 + clock / 28;
  function draw() {
    const sky = ink.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#fdeccb"); sky.addColorStop(1, "#f7c9a0");
    ink.fillStyle = sky; ink.fillRect(0, 0, width, height);
    ink.fillStyle = "#8e2015"; ink.fillRect(0, height - 22, width, 22); ink.fillStyle = "#f0c04f"; ink.fillRect(0, height - 25, width, 4);
    if (sprite) ink.drawImage(sprite, x - 96, height - 206, 192, 192);
    else { ink.font = "76px sans-serif"; ink.textAlign = "center"; ink.fillText("🐊", x, height - 42); }
    ink.font = "34px sans-serif"; ink.textAlign = "center";
    for (const thing of things) ink.fillText(thing.face, thing.x, thing.y);
    ink.font = 'bold 22px "Huiwen ZhengKai", Arial, sans-serif'; ink.fillStyle = flash > 0 ? "#c8321f" : "#5d1e0e";
    ink.textAlign = "left"; ink.fillText(t("Score ", "得分 ") + score, 16, 32);
    ink.textAlign = "right"; ink.fillText("❤️".repeat(Math.max(0, lives)), width - 14, 32);
  }
  function step(now) {
    if (!running) return;
    // Leaving the stall ends the game without a score.
    if (!fresh() || !canvas.isConnected) { running = false; return; }
    const dt = Math.min(.05, (now - last) / 1000);
    last = now; clock += dt; next -= dt; flash -= dt;
    aim = Math.max(50, Math.min(width - 50, aim + keys * 520 * dt));
    x += (aim - x) * Math.min(1, dt * 14);
    if (next < 0) { next = .85 / lead(); things.push({ face: Math.random() < .22 ? "📚" : good[Math.floor(Math.random() * good.length)], x: 40 + Math.random() * (width - 80), y: -10, speed: (120 + Math.random() * 60) * lead() }); }
    things = things.filter((thing) => {
      thing.y += thing.speed * dt;
      const caught = Math.abs(thing.x - x) < 56 && thing.y > height - 130 && thing.y < height - 40, homework = thing.face === "📚";
      if (caught && homework) { lives--; flash = .5; } else if (caught) score = Math.min(catchLimit, score + 1);
      if (thing.y > height + 20 && !homework) { lives--; flash = .5; }
      return !caught && thing.y <= height + 20;
    });
    draw();
    if (lives > 0) requestAnimationFrame(step); else end();
  }
  async function end() {
    running = false;
    start.hidden = false;
    start.textContent = t("Play again", "再来一局");
    note.textContent = t(`You caught ${score}!`, `接到了 ${score} 个！`);
    if (me() && score > data.best) {
      try { await send("score", { score }); data.best = score; note.textContent += t(" A new personal best!", " 刷新个人纪录！"); } catch (error) { note.textContent += " " + errorText(error, t); }
    }
  }
  start.onclick = () => {
    things = []; score = 0; lives = 3; clock = 0; next = .4; last = performance.now(); running = true;
    start.hidden = true;
    note.textContent = "";
    canvas.focus({ preventScroll: true });
    requestAnimationFrame(step);
  };
  const point = (event) => { const area = canvas.getBoundingClientRect(); aim = (event.clientX - area.left) / area.width * width; };
  canvas.onpointermove = canvas.onpointerdown = point;
  canvas.onkeydown = (event) => { const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (way) { event.preventDefault(); keys = way; } };
  canvas.onkeyup = canvas.onblur = () => { keys = 0; };
  draw();
  loadGator().then((gator) => { if (gator) { sprite = gator.photo(384, 384); if (!running) draw(); } });
  return box("catch", "🥟", t("Snack catch", "接零食"), el("p", { class: "hub-facts" }, t("Catch the snacks, dodge the homework. Your gator wears what you picked.", "接住零食，躲开作业！出场的就是你打扮的小鳄鱼。")), el("div", { class: "hub-arcade" }, canvas, start),
    note, data.best > 0 && el("p", { class: "hub-facts" }, t(`Your best: ${data.best}`, `个人最高：${data.best}`)), !me() && askLogin(t("Log in to save your score", "登录后可上榜")), ranks(t("This week’s best", "本周排行榜"), data.catchers, ""));
}

const linesOf = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);
/* A wheel for hosts: prizes, dares or names, one per line. Kept in this browser only. */
function wheel({ t }, box) {
  const size = 440, canvas = el("canvas", { width: size, height: size, "aria-hidden": "true" }), ink = canvas.getContext("2d"), result = el("output", {}), key = "ufcsa.wheel";
  let saved = "";
  try { saved = localStorage.getItem(key) || ""; } catch { /* Nothing kept. */ }
  const input = field(t("One choice per line", "每行一个选项"), "wheel", { type: "textarea", maxlength: 2000, value: saved || t("Sing a song\nBoba\nTell a joke\nSticker\nDance\nTry again", "唱首歌\n奶茶一杯\n讲个笑话\n贴纸\n跳支舞\n再来一次") }), text = input.querySelector("textarea");
  const choices = () => linesOf(text.value).slice(0, 40), colours = ["#c8321f", "#f0c04f", "#2f7a72", "#f58220", "#175b9b", "#f3e2c0"];
  let angle = 0;
  function draw() {
    const list = choices(), slice = 2 * Math.PI / Math.max(1, list.length), middle = size / 2;
    ink.clearRect(0, 0, size, size);
    ink.font = `bold ${Math.max(12, Math.min(22, 300 / list.length + 6))}px "Huiwen ZhengKai", Arial, sans-serif`;
    ink.textAlign = "right"; ink.textBaseline = "middle";
    list.forEach((choice, i) => {
      const from = angle + i * slice, tone = i % colours.length === 0 && i === list.length - 1 && list.length > 1 ? 1 : i % colours.length;
      ink.beginPath(); ink.moveTo(middle, middle); ink.arc(middle, middle, middle - 10, from, from + slice); ink.fillStyle = colours[tone]; ink.fill();
      ink.save(); ink.translate(middle, middle); ink.rotate(from + slice / 2); ink.fillStyle = tone === 1 || tone === 5 ? "#5d1e0e" : "#fff"; ink.fillText(choice.length > 14 ? choice.slice(0, 13) + "…" : choice, middle - 24, 0, middle - 62); ink.restore();
    });
    ink.lineWidth = 8; ink.strokeStyle = "#8e2015"; ink.beginPath(); ink.arc(middle, middle, middle - 9, 0, 7); ink.stroke();
    ink.fillStyle = "#8e2015"; ink.beginPath(); ink.arc(middle, middle, 26, 0, 7); ink.fill();
  }
  text.oninput = () => { draw(); try { localStorage.setItem(key, text.value); } catch { /* Fine. */ } };
  const spin = el("button", { type: "button", class: "btn", onclick: () => busy(spin, async () => {
    const list = choices();
    if (list.length < 2) { result.textContent = t("Add at least two choices.", "至少写两个选项。"); return; }
    result.textContent = "";
    text.disabled = true;
    // The winner is chosen fairly first; the wheel then turns until the pointer at the top reaches it.
    const winner = Math.floor(Math.random() * list.length), slice = 2 * Math.PI / list.length, from = angle % (2 * Math.PI);
    let to = -Math.PI / 2 - (winner + .15 + Math.random() * .7) * slice;
    while (to < from + 10 * Math.PI) to += 2 * Math.PI;
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 4200, began = performance.now();
    await new Promise((done) => requestAnimationFrame(function turn(now) {
      const part = Math.min(1, Math.max(0, (now - began) / time));
      angle = from + (to - from) * (1 - (1 - part) ** 3.4);
      draw();
      if (part < 1 && canvas.isConnected) requestAnimationFrame(turn); else done();
    }));
    text.disabled = false;
    result.textContent = "🎉 " + list[winner];
  }) }, t("Spin", "转！"));
  draw();
  return box("wheel", "🎡", t("Lucky wheel", "幸运转盘"), el("p", { class: "hub-facts" }, t("For hosts: fill in prizes, dares or names.", "活动主持小工具：写上奖品、挑战或名字。")), el("div", { class: "hub-wheel" }, canvas), el("div", { class: "hub-actions" }, spin, result), el("details", {}, el("summary", {}, t("Edit the choices", "编辑选项")), input));
}
/* Random teams from a list of names. The names never leave this page. */
function teams({ t }, box) {
  const names = field(t("One name per line", "每行一个名字"), "names", { type: "textarea", maxlength: 6000 }), count = field(t("Teams", "队伍数"), "teams", { type: "number", min: 2, max: 30, value: 2 }), out = el("div", { class: "hub-teams", "aria-live": "polite" });
  const split = () => {
    const list = shuffled(linesOf(names.querySelector("textarea").value)), size = Math.max(2, Math.min(30, Math.floor(Number(count.querySelector("input").value)) || 2));
    out.replaceChildren(...(list.length < size ? [el("p", {}, t("Add at least one name for each team.", "名字不够分，请多写几个。"))] : Array.from({ length: size }, (_, i) => el("div", {}, el("b", {}, t(`Team ${i + 1}`, `第 ${i + 1} 队`)), list.filter((_, at) => at % size === i).map((name) => el("span", { dir: "auto" }, name))))));
  };
  return box("teams", "🎲", t("Team splitter", "随机分组"), el("p", { class: "hub-facts" }, t("For hosts: paste the names and shuffle.", "活动主持小工具：粘贴名单，一键分组。")), names, count, el("button", { type: "button", class: "btn", onclick: split }, t("Shuffle", "分组")), out);
}
