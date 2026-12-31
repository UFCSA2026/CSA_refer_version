// The games stall: Red Envelope Rain, a Chinese New Year game. In the last minute before midnight the visitor's own
// dressed-up mascot catches red envelopes, gold ingots and 福 while firecrackers fall in between.
import { loadGator } from "./gator.js";
import { scoreLimit } from "./hub-fields.js";
import { el, errorText, read, send } from "./hub-ui.js";

const round = 60, lastCall = 10, prizes = { envelope: 1, ingot: 3, fu: 5 };
const serif = '"Huiwen ZhengKai", "Kaiti SC", KaiTi, serif';
const blessings = [["May all go as you wish", "万事如意"], ["May you prosper", "财源滚滚"], ["Good luck all year", "大吉大利"], ["Straight A’s this year", "学业进步"], ["Health and happiness", "身体健康"]];
const canvasOf = (width, height, draw) => { const canvas = el("canvas", { width, height }); draw(canvas.getContext("2d"), width, height); return canvas; };
const plate = (ink, x, y, w, h, r, fill) => { ink.beginPath(); ink.roundRect(x, y, w, h, r); ink.fillStyle = fill; ink.fill(); };

/* What falls, drawn once at twice its size. */
function falling() {
  const envelope = canvasOf(108, 148, (ink) => {
    plate(ink, 6, 6, 96, 136, 10, "#d8232a");
    ink.strokeStyle = "#f2c14e"; ink.lineWidth = 3; ink.beginPath(); ink.roundRect(12, 12, 84, 124, 7); ink.stroke();
    ink.fillStyle = "#b5161f"; ink.beginPath(); ink.moveTo(7, 14); ink.quadraticCurveTo(54, 78, 101, 14); ink.lineTo(98, 7); ink.lineTo(10, 7); ink.fill();
    ink.beginPath(); ink.moveTo(8, 15); ink.quadraticCurveTo(54, 78, 100, 15); ink.stroke();
    ink.fillStyle = "#f7cf5f"; ink.beginPath(); ink.arc(54, 58, 21, 0, 7); ink.fill();
    ink.fillStyle = "#b5161f"; ink.font = `700 27px ${serif}`; ink.textAlign = "center"; ink.textBaseline = "middle"; ink.fillText("吉", 54, 59);
  });
  const ingot = canvasOf(156, 104, (ink) => {
    const gold = ink.createLinearGradient(0, 14, 0, 98); gold.addColorStop(0, "#ffe79a"); gold.addColorStop(.55, "#f3b73a"); gold.addColorStop(1, "#c98415");
    ink.fillStyle = gold; ink.strokeStyle = "#a9690c"; ink.lineWidth = 3;
    ink.beginPath(); ink.moveTo(6, 26); ink.quadraticCurveTo(78, 62, 150, 26); ink.quadraticCurveTo(146, 92, 112, 98); ink.lineTo(44, 98); ink.quadraticCurveTo(10, 92, 6, 26); ink.fill(); ink.stroke();
    ink.beginPath(); ink.ellipse(78, 38, 40, 28, 0, 0, 7); ink.fill(); ink.stroke();
    ink.fillStyle = "#fff6d3"; ink.beginPath(); ink.ellipse(66, 27, 14, 6, -.4, 0, 7); ink.fill();
  });
  const fu = canvasOf(148, 148, (ink) => {
    ink.translate(74, 74); ink.rotate(Math.PI / 4);
    plate(ink, -50, -50, 100, 100, 6, "#f6c64b"); plate(ink, -44, -44, 88, 88, 4, "#d8232a");
    ink.rotate(-Math.PI / 4); ink.fillStyle = "#ffe08a"; ink.font = `700 66px ${serif}`; ink.textAlign = "center"; ink.textBaseline = "middle"; ink.fillText("福", 0, 3);
  });
  // A lit string of firecrackers. Dark blue, so that nobody takes it for an envelope.
  const cracker = canvasOf(112, 170, (ink) => {
    ink.strokeStyle = "#f3e3c0"; ink.lineWidth = 5; ink.beginPath(); ink.moveTo(56, 34); ink.lineTo(56, 158); ink.stroke();
    for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
      ink.save(); ink.translate(56, 58 + i * 28); ink.rotate(side * .5);
      plate(ink, side < 0 ? -44 : 4, -10, 40, 20, 5, "#1c2f5c"); plate(ink, side < 0 ? -44 : 36, -10, 8, 20, 3, "#f2c14e"); ink.restore();
    }
    const spark = ink.createRadialGradient(56, 26, 2, 56, 26, 26); spark.addColorStop(0, "#fff"); spark.addColorStop(.35, "#ffe066"); spark.addColorStop(1, "#ff8a1f00");
    ink.fillStyle = spark; ink.beginPath(); ink.arc(56, 26, 26, 0, 7); ink.fill();
    ink.strokeStyle = "#fff3b0"; ink.lineWidth = 3; ink.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ink.moveTo(56 + Math.cos(a) * 9, 26 + Math.sin(a) * 9); ink.lineTo(56 + Math.cos(a) * 23, 26 + Math.sin(a) * 23); } ink.stroke();
  });
  return { envelope, ingot, fu, cracker };
}

/* An old street on New Year's Eve: the moon, two rows of roofs, lanterns on a string and snow on the ground. */
const street = (width, height) => canvasOf(width, height, (ink) => {
  const sky = ink.createLinearGradient(0, 0, 0, height); sky.addColorStop(0, "#4a0f1c"); sky.addColorStop(.5, "#97251f"); sky.addColorStop(1, "#e0713c");
  ink.fillStyle = sky; ink.fillRect(0, 0, width, height);
  ink.fillStyle = "#ffe6b0"; for (let i = 0; i < 46; i++) ink.fillRect((i * 397) % width, (i * 173) % (height * .45), 2, 2);
  ink.globalAlpha = .16; ink.beginPath(); ink.arc(width * .76, height * .3, height * .2, 0, 7); ink.fill(); ink.globalAlpha = 1;
  ink.beginPath(); ink.arc(width * .76, height * .3, height * .14, 0, 7); ink.fillStyle = "#ffdf9c"; ink.fill();
  const roofs = (base, size, colour, window, shift) => {
    for (let x = -shift, i = 0; x < width + size; x += size * 1.16, i++) {
      const y = base - (i % 3) * size * .13, half = size * .62;
      ink.fillStyle = colour; ink.fillRect(x - size * .42, y, size * .84, height);
      ink.beginPath(); ink.moveTo(x - half, y + 5); ink.quadraticCurveTo(x - size * .3, y - 3, x - size * .2, y - size * .3); ink.lineTo(x + size * .2, y - size * .3); ink.quadraticCurveTo(x + size * .3, y - 3, x + half, y + 5); ink.lineTo(x + half * .8, y + 14); ink.lineTo(x - half * .8, y + 14); ink.fill();
      ink.fillStyle = window; for (const at of [-.24, .06]) ink.fillRect(x + size * at, y + size * .2, size * .18, size * .22);
    }
  };
  roofs(height * .7, 120, "#6d1a20", "#f6a94577", 30); roofs(height * .8, 170, "#3c0f1a", "#ffc65c", 90);
  const ground = height * .92; ink.fillStyle = "#fbe9d2"; ink.beginPath(); ink.moveTo(0, ground + 8); ink.quadraticCurveTo(width * .3, ground - 14, width * .6, ground + 4); ink.quadraticCurveTo(width * .82, ground + 14, width, ground - 4); ink.lineTo(width, height); ink.lineTo(0, height); ink.fill();
  ink.strokeStyle = "#2c0a12"; ink.lineWidth = 3; ink.beginPath(); ink.moveTo(0, 58); ink.quadraticCurveTo(width / 2, 118, width, 58); ink.stroke();
  const count = Math.round(width / 130);
  for (let i = 0; i < count; i++) {
    const part = (i + .5) / count, x = width * part, y = 58 + 4 * 30 * part * (1 - part);
    ink.fillStyle = "#f2c14e"; ink.fillRect(x - 9, y, 18, 6); ink.fillRect(x - 9, y + 38, 18, 6); ink.fillRect(x - 1, y + 44, 2, 18);
    ink.fillStyle = "#e5312b"; ink.beginPath(); ink.ellipse(x, y + 22, 24, 18, 0, 0, 7); ink.fill();
    ink.strokeStyle = "#ffb03a"; ink.lineWidth = 1.5; for (const wide of [8, 17]) { ink.beginPath(); ink.ellipse(x, y + 22, wide, 18, 0, 0, 7); ink.stroke(); }
  }
});

export async function games({ lang, t, me, askLogin, fresh }) {
  const load = () => read("games", { lang }), data = await load();
  const tall = matchMedia("(max-width: 720px)").matches, width = tall ? 540 : 960, height = tall ? 680 : 560;
  const canvas = el("canvas", { width, height, tabindex: 0, "aria-label": t("Red Envelope Rain. Move with the left and right arrow keys, or with your finger or mouse.", "抢红包小游戏，用左右方向键、手指或鼠标移动。") }), ink = canvas.getContext("2d");
  const note = el("output", {}), start = el("button", { type: "button", class: "btn" }, t("Start", "开始抢红包")), best = el("p", { class: "hub-facts" }), board = el("div", { class: "hub-game-ranks" });
  let backdrop, pictures, sprite, x = width / 2, aim = x, things = [], sparks = [], words = [], score = 0, lives = 3, clock = 0, last = 0, next = 0, running = false, keys = 0, hurt = 0;
  const floor = height * .95, left = () => Math.max(0, round - clock);
  // The corner assistant steps aside during a round, as it would cover part of the game on a phone.
  const playing = (on) => { running = on; document.documentElement.classList.toggle("is-playing", on); };
  // The characters are drawn in the site's own font, once it has arrived.
  const paint = () => { backdrop = street(width, height); pictures = falling(); };
  function label(text, at, y, size, colour, align = "left") {
    ink.font = `700 ${size}px ${serif}`; ink.textAlign = align; ink.textBaseline = "alphabetic"; ink.lineJoin = "round";
    ink.lineWidth = size / 5; ink.strokeStyle = "#3c0f1acc"; ink.strokeText(text, at, y); ink.fillStyle = colour; ink.fillText(text, at, y);
  }
  function draw() {
    ink.drawImage(backdrop, 0, 0);
    if (sprite) ink.drawImage(sprite, x - 110, floor - 214, 220, 220);
    else { ink.font = "92px sans-serif"; ink.textAlign = "center"; ink.fillText("🐊", x, floor - 8); }
    for (const { kind, x, y, turn } of things) { const picture = pictures[kind]; ink.save(); ink.translate(x, y); ink.rotate(turn); ink.drawImage(picture, -picture.width / 4, -picture.height / 4, picture.width / 2, picture.height / 2); ink.restore(); }
    for (const { x, y, life, colour } of sparks) { ink.globalAlpha = Math.max(0, Math.min(1, life)); ink.fillStyle = colour; ink.beginPath(); ink.arc(x, y, 3.4, 0, 7); ink.fill(); }
    ink.globalAlpha = 1;
    for (const word of words) { ink.globalAlpha = Math.max(0, Math.min(1, word.life * 2)); label(word.text, word.x, word.y, 30, word.colour, "center"); }
    ink.globalAlpha = 1;
    if (hurt > 0) { ink.fillStyle = `rgb(255 236 190 / ${hurt})`; ink.fillRect(0, 0, width, height); }
    if (!running && !score) return;
    label(String(score), 22, 44, 38, "#ffe08a"); label("♥".repeat(Math.max(0, lives)), width - 20, 42, 30, "#ff8f7d", "right");
    const seconds = Math.ceil(left()), final = running && seconds <= lastCall;
    if (final) { label(String(seconds), width / 2, height * .42, 120, "#ffe08a", "center"); label(t("Everything counts double!", "得分翻倍！"), width / 2, height * .42 + 46, 28, "#fff3d6", "center"); }
    else label(seconds ? `11:59:${String(round - seconds).padStart(2, "0")}` : "12:00", width / 2, 42, 30, "#fff3d6", "center");
  }
  const burst = (x, y, count, colours, speed) => { for (let i = 0; i < count; i++) { const way = Math.random() * 7, fast = speed * (.4 + Math.random()); sparks.push({ x, y, dx: Math.cos(way) * fast, dy: Math.sin(way) * fast, life: .5 + Math.random() * .7, colour: colours[i % colours.length] }); } };
  const drift = (dt) => {
    for (const spark of sparks) { spark.x += spark.dx * dt; spark.y += spark.dy * dt; spark.dy += 240 * dt; spark.life -= dt; }
    for (const word of words) { word.y -= 60 * dt; word.life -= dt; }
    sparks = sparks.filter(({ life }) => life > 0); words = words.filter(({ life }) => life > 0); hurt = Math.max(0, hurt - dt * 1.6);
  };
  function step(now) {
    if (!running) return;
    // Leaving the game ends it without a score.
    if (!fresh() || !canvas.isConnected) { playing(false); return; }
    const dt = Math.min(.05, (now - last) / 1000), pace = 1 + clock / 45;
    last = now; clock += dt; next -= dt;
    aim = Math.max(60, Math.min(width - 60, aim + keys * 760 * dt));
    x += (aim - x) * Math.min(1, dt * 14);
    if (next < 0) {
      next = (tall ? .74 : .62) / pace;
      const luck = Math.random(), kind = luck < .2 ? "cracker" : luck < .27 ? "fu" : luck < .43 ? "ingot" : "envelope";
      things.push({ kind, x: 50 + Math.random() * (width - 100), y: -60, speed: (190 + Math.random() * 90) * pace * (kind === "fu" ? 1.25 : 1), turn: Math.random() - .5, spin: kind === "cracker" ? 0 : Math.random() * 2 - 1 });
    }
    things = things.filter((thing) => {
      thing.y += thing.speed * dt; thing.turn += thing.spin * dt;
      if (Math.abs(thing.x - x) > 74 || thing.y < floor - 170 || thing.y > floor - 30) return thing.y < height + 60;
      if (thing.kind === "cracker") { lives--; hurt = .7; burst(thing.x, thing.y, 34, ["#fff", "#ffe066", "#ff8a1f"], 340); words.push({ text: t("Bang!", "啪！"), x: thing.x, y: thing.y, life: 1, colour: "#fff" }); return false; }
      const points = prizes[thing.kind] * (left() <= lastCall ? 2 : 1);
      score = Math.min(scoreLimit, score + points);
      burst(thing.x, thing.y, 6 + points * 2, ["#ffe08a", "#f2c14e", "#ff6a55"], 190);
      words.push({ text: "+" + points, x: thing.x, y: thing.y - 20, life: .8, colour: "#ffe08a" });
      return false;
    });
    drift(dt);
    draw();
    if (lives > 0 && left()) requestAnimationFrame(step); else end();
  }
  async function end() {
    const midnight = lives > 0, still = matchMedia("(prefers-reduced-motion: reduce)").matches, [wish, wishZh] = blessings[score % blessings.length];
    playing(false); things = []; keys = 0;
    start.hidden = false;
    start.textContent = t("Play again", "再来一局");
    note.textContent = midnight ? t(`Happy New Year! ${score} points. ${wish}!`, `新年快乐！本局 ${score} 分，祝你${wishZh}！`) : t(`Three bangs and you’re out, with ${score} points.`, `被鞭炮炸到三次啦，本局 ${score} 分。`);
    // Fireworks at midnight.
    let began = last, shot = 0;
    if (!still) requestAnimationFrame(function show(now) {
      if (running || !canvas.isConnected) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now; shot -= dt;
      if (midnight && shot < 0 && now - began < 4000) { shot = .32; burst(width * (.12 + Math.random() * .76), height * (.18 + Math.random() * .3), 46, [["#ffe08a", "#fff"], ["#ff8f7d", "#ffd1c4"], ["#9be7ff", "#fff"]][Math.floor(Math.random() * 3)], 270); }
      drift(dt); draw();
      if (now - began < 5500) requestAnimationFrame(show);
    });
    if (!me() || !score) return;
    try {
      await send("score", { score });
      if (score > data.best) { if (data.best) note.textContent += t(" A new personal best!", " 刷新个人纪录！"); data.best = score; }
      data.ranking = (await load()).ranking;
      ranks();
    } catch (error) { note.textContent += " " + errorText(error, t); }
  }
  function ranks() {
    best.textContent = data.best ? t(`Your best: ${data.best}`, `个人最高分：${data.best}`) : "";
    board.replaceChildren(el("h3", {}, t("This week’s best", "本周排行榜")), data.ranking.length ? el("ol", {}, data.ranking.map((row) => el("li", { class: row.me ? "is-me" : "" }, el("b", { dir: "auto" }, row.author), el("span", {}, row.score)))) : el("p", { class: "hub-facts" }, t("Nobody yet this week. The top spot is yours to take.", "本周还没有人上榜，第一名等你来拿。")), best);
  }
  start.onclick = () => {
    things = []; sparks = []; words = []; score = 0; lives = 3; clock = 0; hurt = 0; next = .3; last = performance.now(); playing(true);
    start.hidden = true;
    note.textContent = "";
    canvas.focus({ preventScroll: true });
    requestAnimationFrame(step);
  };
  canvas.onpointermove = canvas.onpointerdown = (event) => { const area = canvas.getBoundingClientRect(); aim = (event.clientX - area.left) / area.width * width; };
  canvas.onkeydown = (event) => { const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (way) { event.preventDefault(); keys = way; } };
  canvas.onkeyup = canvas.onblur = () => { keys = 0; };
  paint(); draw(); ranks();
  document.fonts.load(`700 40px ${serif}`, "吉福").then(() => { paint(); if (!running) draw(); }).catch(() => {});
  loadGator().then((gator) => { if (gator) { sprite = gator.photo(440, 440); if (!running) draw(); } });
  const guide = [["envelope", t("Red envelope", "红包"), "+1"], ["ingot", t("Gold ingot", "元宝"), "+3"], ["fu", t("Good fortune", "福字"), "+5"], ["cracker", t("Firecrackers: dodge!", "鞭炮，快躲开！"), "−♥"]];
  return [el("section", { class: "hub-game" },
    el("div", { class: "hub-game-stage" }, el("div", { class: "hub-arcade" }, canvas, start), note),
    el("div", { class: "hub-game-side" }, el("h3", {}, t("Red Envelope Rain", "抢红包")), el("p", {}, t("One minute until Chinese New Year! Move your gator to catch what falls. In the last ten seconds everything counts double.", "离零点只剩一分钟！移动你的小鳄鱼，接住天上掉下来的好运。最后十秒得分翻倍。")),
      el("ul", { class: "hub-game-guide" }, guide.map(([kind, name, points]) => { const picture = pictures[kind]; return el("li", {}, canvasOf(picture.width, picture.height, (ink) => ink.drawImage(picture, 0, 0)), el("span", {}, name), el("b", {}, points)); })),
      board, !me() && askLogin(t("Log in to save your score", "登录后可上榜"))))];
}
