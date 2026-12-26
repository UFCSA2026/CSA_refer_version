// The Student Hub's stage and dressing room. Whatever is picked goes onto the 3D mascot right away, here and in the corner.
import { loadGator, savedLook, saveLook } from "./gator.js";
import { choice, looks, pictureColumns, pictures, plainLook, slots, tidyLook, wardrobe } from "./gator-wardrobe.js";
import { sceneArt } from "./hub-scenes.js";
import { el } from "./hub-ui.js";

const lines = {
  wuxia: ["The road is long, but the sword is sharp.", "路见不平，拔刀相助！"], wanderer: ["Rain or shine, I walk alone.", "一蓑烟雨任平生。"], emperor: ["Rise, my dear classmates.", "众同学平身！"],
  opera: ["Let the show begin!", "好戏开场咯！"], newyear: ["Happy New Year!", "恭喜发财，红包拿来！"], scholar: ["Cum laude, of course.", "金榜题名！"], gameday: ["It’s great to be a Florida Gator!", "Go Gators！冲！"],
  idol: ["This one’s for the back row!", "后排的朋友，让我听到你们的声音！"], boba: ["Less ice, 50% sugar, please.", "少冰五分糖，谢谢！"], spring: ["The flowers are out. Shall we?", "春天来啦，去踏青吧！"],
  pirate: ["All aboard!", "出海咯！"], wizard: ["I foresee… an A.", "我预见到……你会拿 A。"], chef: ["Dumplings are ready!", "饺子出锅咯！"], classic: ["Classic never goes out of style.", "经典永不过时。"],
};
const cheers = [["How do I look?", "好看吗？"], ["Ooh, I like this one!", "哇，这个我喜欢！"], ["Is this my color?", "这个颜色衬我吗？"], ["Fits perfectly!", "尺寸刚刚好！"], ["Take a picture of me!", "快给我拍一张！"]];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const tricks = ["wave", "jump", "dance", "laugh", "twirl", "wag", "shy"];
const asLink = (look) => { const plain = plainLook(); return Object.entries(look).filter(([slot, value]) => value !== plain[slot]).map((pair) => pair.join("-")).join("~"); };
const fromLink = (text) => Object.fromEntries(text.split("~").map((part) => part.split("-")).filter((pair) => pair.length === 2));

export async function mountDresser(root, lang) {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en;
  const spot = root.querySelector(".hub-spot"), scene = root.querySelector(".hub-scene"), line = root.querySelector(".hub-line"), panel = root.querySelector(".hub-dresser"), steps = root.querySelector(".hub-steps");
  const shared = new URLSearchParams(location.search).get("gator");
  let look = tidyLook(shared ? fromLink(shared) : savedLook()), quiet;
  const setScene = () => {
    const { key } = choice("scene", look.scene);
    if (spot.dataset.scene === key) return;
    spot.dataset.scene = key;
    scene.innerHTML = sceneArt(key);
  };
  setScene();
  const gator = await loadGator();
  if (!root.isConnected) return;
  if (!gator) {
    steps.append(el("p", {}, t("Dressing up needs 3D graphics, which this browser has turned off.", "换装需要 3D 图形，当前浏览器未开启。")));
    return;
  }
  const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const say = (words, time = 3600) => {
    clearTimeout(quiet);
    line.textContent = words ? t(...words) : "";
    line.classList.toggle("show", Boolean(words));
    if (words) quiet = setTimeout(say, time);
  };
  const act = (name) => { if (moving) gator.play(name); };

  // Only one mascot is ever drawn: here while the stage is in view, otherwise in the corner.
  let onStage = false;
  const place = (inside) => {
    if (!root.isConnected) return watcher.disconnect();
    const corner = document.querySelector(".ask-launcher");
    if (inside === onStage || (!inside && !corner)) return;
    onStage = inside;
    if (inside) gator.enter(spot, moving, true);
    else gator.enter(corner, moving);
  };
  const watcher = new IntersectionObserver(([entry]) => place(entry.intersectionRatio > .25), { threshold: [0, .25, .5] });
  watcher.observe(spot);

  let dressing = 0;
  async function wear(next, { words, trick, keep = true } = {}) {
    look = tidyLook(next);
    if (keep) saveLook(look);
    setScene();
    draw();
    const turn = ++dressing;
    const slow = setTimeout(() => spot.classList.add("is-busy"), 250);
    try { await gator.dress(look); } catch { say(["That one got lost in the wardrobe. Try again.", "这件衣服找不到了，再试一次吧。"]); }
    clearTimeout(slow);
    if (turn !== dressing) return;
    spot.classList.remove("is-busy");
    if (words) say(words);
    if (trick && !gator.busy) act(trick);
  }

  /* Turning and poking the mascot. */
  let drag;
  spot.onpointerdown = (event) => {
    if (event.button) return;
    drag = { x: event.clientX, from: gator.turned, moved: false };
    spot.setPointerCapture(event.pointerId);
  };
  spot.onpointermove = (event) => {
    if (!drag) return;
    const way = event.clientX - drag.x;
    if (Math.abs(way) > 6) drag.moved = true;
    if (drag.moved) gator.turned = drag.from + way / spot.clientWidth * 7;
  };
  spot.onpointerup = () => {
    if (drag && !drag.moved) { act(pick(tricks)); if (Math.random() < .4) say(pick(cheers)); }
    drag = null;
  };
  spot.onpointercancel = () => { drag = null; };
  const turnBy = (angle) => { gator.turned += angle; };

  /* The buttons on the stage steps. */
  const button = (mark, label, onclick) => el("button", { type: "button", onclick, title: label }, el("span", { "aria-hidden": "true" }, mark), label);
  const share = button("🔗", t("Share", "分享"), async () => {
    const url = `${location.origin}/${lang}/forum?gator=${asLink(look)}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: t("My UFCSA gator", "我的学联小鳄鱼"), url });
      else { await navigator.clipboard.writeText(url); say(["Link copied!", "链接已复制！"]); }
    } catch (error) { if (error.name !== "AbortError") prompt(t("Copy this link:", "复制这个链接："), url); }
  });
  steps.append(
    button("↺", t("Turn left", "左转"), () => turnBy(-.7)),
    button("🎲", t("Random", "随机搭配"), () => wear(randomLook(), { words: pick(cheers), trick: "twirl" })),
    button("💃", t("Perform", "表演"), () => act(pick(tricks))),
    button("📷", t("Photo", "拍照"), () => souvenir().catch(() => say(["The camera jammed. Try again.", "相机卡住了，再试一次。"]))),
    share,
    button("↻", t("Turn right", "右转"), () => turnBy(.7)),
  );
  steps.firstChild.classList.add("is-turn");
  steps.lastChild.classList.add("is-turn");
  function randomLook() {
    const next = {};
    for (const [slot] of slots) {
      const keys = Object.keys(wardrobe[slot]), key = Math.random() < { skin: .55, face: .6, neck: .5, back: .5, friend: .4, eyes: .4 }[slot] ? keys[0] : pick(keys);
      next[slot] = key + "." + Math.floor(Math.random() * (wardrobe[slot][key].colours?.length || 1));
    }
    return next;
  }

  // The stage as a picture: backdrop, mascot and a caption.
  async function souvenir() {
    act("wave");
    if (moving) await new Promise((done) => setTimeout(done, 700));
    const back = new Image();
    back.src = "data:image/svg+xml," + encodeURIComponent(sceneArt(choice("scene", look.scene).key));
    await back.decode();
    const width = 1200, height = 1200, card = el("canvas", { width, height }), ink = card.getContext("2d");
    ink.drawImage(back, (width - 1440) / 2, 60, 1440, 1008);
    ink.drawImage(gator.photo(1200, 1008), 0, 60);
    ink.fillStyle = "#8e2015";
    ink.fillRect(0, 0, width, 60); ink.fillRect(0, 1068, width, 132); ink.fillRect(0, 0, 40, height); ink.fillRect(1160, 0, 40, height);
    ink.strokeStyle = "#f0c04f"; ink.lineWidth = 6; ink.strokeRect(20, 20, 1160, 1160); ink.strokeRect(43, 63, 1114, 1002);
    ink.fillStyle = "#ffe9b5"; ink.textAlign = "center"; ink.font = '52px "Huiwen ZhengKai", "Kaiti SC", serif';
    ink.fillText(t("UFCSA Student Hub · University of Florida", "佛大中国学生会 · 学生中心"), 600, 1142);
    const url = URL.createObjectURL(await new Promise((done) => card.toBlob(done, "image/png")));
    el("a", { href: url, download: "ufcsa-gator.png" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    say(["Got it! Check your downloads.", "拍好啦，已经保存！"]);
  }

  /* The dressing room: a tab for each part, pictures of the items and their colours. */
  const order = pictures(), tabs = [["looks", ["Outfits", "整套"]], ...slots];
  const marks = { looks: "🎭", skin: "🐊", face: "🎨", hat: "👑", eyes: "🕶️", top: "🧥", neck: "🧣", back: "🪽", hand: "🪭", friend: "🐼", scene: "🏮" };
  let tab = "looks";
  const tabList = el("div", { class: "hub-tabs", role: "tablist", "aria-label": t("Parts to dress", "换装部位") }), items = el("div", { class: "hub-items", role: "tabpanel", id: "hub-items" }), colours = el("div", { class: "hub-colours" });
  panel.append(el("div", { class: "hub-dresser-head" }, el("h2", {}, t("Dressing room", "更衣间")), el("button", { type: "button", class: "hub-plain", onclick: () => wear({}, { words: lines.classic }) }, t("Take it all off", "全部脱下"))), tabList, items, colours);
  panel.hidden = false;
  tabList.append(...tabs.map(([key, name]) => el("button", { type: "button", role: "tab", "data-tab": key, "aria-controls": "hub-items", onclick: () => { tab = key; draw(true); } }, el("span", { "aria-hidden": "true" }, marks[key]), t(...name))));
  tabList.onkeydown = (event) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!way) return;
    event.preventDefault();
    tab = tabs[(tabs.findIndex(([key]) => key === tab) + way + tabs.length) % tabs.length][0];
    draw(true);
    tabList.querySelector('[aria-selected="true"]').focus();
  };
  function thumb(slot, key) {
    if (slot === "scene") return el("span", { class: "hub-thumb", style: `background-image:url("data:image/svg+xml,${encodeURIComponent(sceneArt(key)).replace(/'/g, "%27")}")` });
    const at = order.indexOf(slot + " " + key), rows = Math.ceil(order.length / pictureColumns);
    if (at < 0) return el("span", { class: "hub-thumb is-none", "aria-hidden": "true" }, "∅");
    return el("span", { class: "hub-thumb is-item", style: `background-position:${at % pictureColumns / (pictureColumns - 1) * 100}% ${Math.floor(at / pictureColumns) / (rows - 1) * 100}%;background-size:${pictureColumns * 100}% ${rows * 100}%` });
  }
  function draw(fresh = false) {
    for (const button of tabList.children) {
      const on = button.dataset.tab === tab;
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
      // Only the tab strip scrolls, never the page.
      if (on && fresh) tabList.scrollTo({ left: button.offsetLeft - tabList.clientWidth / 2 + button.offsetWidth / 2, behavior: "smooth" });
    }
    const all = tab === "looks" ? looks : wardrobe[tab], current = tab === "looks" ? Object.keys(looks).find((key) => asLink(tidyLook(looks[key].wear)) === asLink(look)) : choice(tab, look[tab]).key;
    if (items.dataset.tab !== tab) {
      items.dataset.tab = tab;
      items.scrollLeft = 0;
      items.replaceChildren(...Object.entries(all).map(([key, { name }]) => el("button", {
        type: "button", "data-item": key,
        onclick: () => tab === "looks" ? wear(looks[key].wear, { words: lines[key], trick: "twirl" })
          : wear({ ...look, [tab]: key }, { words: key !== "none" && Math.random() < .3 && pick(cheers), trick: tab === "hand" || tab === "top" ? "twirl" : "" }),
      }, thumb(tab, key), el("span", {}, t(...name)))));
    }
    for (const button of items.children) button.setAttribute("aria-pressed", String(button.dataset.item === current));
    const picked = tab === "looks" ? null : choice(tab, look[tab]), dyes = picked?.item.colours || [];
    colours.replaceChildren(...(dyes.length > 1 ? [el("span", {}, t("Color", "颜色")), ...dyes.map(([one, two], i) => el("button", {
      type: "button", "aria-pressed": String(i === picked.colour), "aria-label": t(`Color ${i + 1}`, `颜色 ${i + 1}`), style: `--one:${one};--two:${two || one}`,
      onclick: () => wear({ ...look, [tab]: picked.key + "." + i }),
    }))] : [el("span", {}, tab === "looks" ? t("Pick an outfit, then change any part of it.", "先选一套，再随意混搭。") : t("Drag the gator to turn it around.", "拖动小鳄鱼可以转圈看。"))]));
  }
  draw();
  // A look that came with a link is shown, and only kept once something is changed or it is worn as an outfit.
  if (shared) wear(look, { keep: false, words: ["A friend dressed me up. Like it?", "这是朋友帮我搭的，好看吗？"], trick: "wave" });
  else setTimeout(() => { if (root.isConnected) { act("wave"); say(["Welcome to the Student Hub!", "欢迎来到学生中心！"], 4500); } }, 900);
}
