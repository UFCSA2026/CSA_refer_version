// The Student Hub's stage and dressing room. Whatever is picked goes onto the 3D mascot right away, here and in the corner.
import { loadGator, savedLook, saveLook } from "./gator.js";
import { choice, pictureColumns, pictures, plainLook, sets, slots, tidyLook, wardrobe } from "./gator-wardrobe.js";
import { icon } from "./hub-art.js";
import { sceneArt } from "./hub-scenes.js";
import { el } from "./hub-ui.js";

const lines = {
  wuxia: ["The road is long, but the sword is sharp.", "路见不平，拔刀相助！"], wanderer: ["Rain or shine, I walk alone.", "一蓑烟雨任平生。"], emperor: ["Rise, my dear classmates.", "众同学平身！"],
  opera: ["Let the show begin!", "好戏开场咯！"], newyear: ["Happy New Year!", "恭喜发财，红包拿来！"], scholar: ["Cum laude, of course.", "金榜题名！"], gameday: ["It’s great to be a Florida Gator!", "Go Gators！冲！"],
  idol: ["This one’s for the back row!", "后排的朋友，让我听到你们的声音！"], boba: ["Less ice, 50% sugar, please.", "少冰五分糖，谢谢！"], spring: ["The flowers are out. Shall we?", "春天来啦，去踏青吧！"],
  cyber: ["System online. Homework: not found.", "系统上线，未检测到作业。"], superidol: ["I love you all, Gainesville!", "甘村的朋友们，我爱你们！"], beach: ["The beach is only two hours away!", "去海边只要两小时！"], swim: ["Cannonball!", "我要跳啦，小心水花！"],
  sport: ["Pass me the ball!", "把球传给我！"], angel: ["I’ll watch over your finals.", "期末考试，我来保佑你。"], money: ["Dinner is on me tonight.", "今晚全场由我买单！"], queen: ["You may approach the throne.", "平身，本宫今日心情不错。"],
  ballet: ["One, two, three, and turn!", "一二三，转圈圈！"], sweet: ["Sweet as a strawberry!", "今天也是甜甜的！"], magical: ["In the name of the Swamp!", "代表沼泽消灭你！"], qipao: ["Shall we take a stroll?", "陪我去园子里走走？"], panda: ["Is it bamboo time yet?", "到吃竹子的时间了吗？"],
  cs: ["It works on my machine!", "在我电脑上明明能跑！"], econ: ["Buy low, sell high.", "低买高卖，稳住别慌。"], doctor: ["Get some sleep. Doctor’s orders!", "多喝热水，早点睡觉！"], nurse: ["This won’t hurt a bit!", "放轻松，一点都不疼！"],
  engineer: ["Measure twice, build once.", "先量两遍，再动手！"], architect: ["Less is more.", "少即是多。"], chemist: ["Oops… it was supposed to be blue.", "咦……它本来应该是蓝色的。"], law: ["Order! Order in the court!", "肃静！肃静！"],
  pilot: ["This is your captain speaking.", "各位旅客，这里是机长广播。"], professor: ["Yes, this will be on the exam.", "这道题，考试要考。"], art: ["It’s not a mess, it’s art.", "这不是乱，这是艺术。"], agriculture: ["Fresh from the field!", "刚从地里摘的，新鲜！"],
  dj: ["Hands up, Gainesville!", "甘村的朋友，把手举起来！"], photo: ["Say cheese!", "三、二、一，茄子！"],
  cowboy: ["Howdy, partner!", "嘿，伙计！欢迎来到西部！"], amish: ["Many hands make light work.", "人多力量大，一起动手吧！"],
  pirate: ["All aboard!", "出海咯！"], wizard: ["I foresee… an A.", "我预见到……你会拿 A。"], chef: ["Dumplings are ready!", "饺子出锅咯！"], classic: ["Classic never goes out of style.", "经典永不过时。"],
};
const cheers = [["How do I look?", "好看吗？"], ["Ooh, I like this one!", "哇，这个我喜欢！"], ["Is this my color?", "这个颜色衬我吗？"], ["Fits perfectly!", "尺寸刚刚好！"], ["Take a picture of me!", "快给我拍一张！"]];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const tricks = ["wave", "jump", "dance", "laugh", "twirl", "wag", "shy"];
const asLink = (look) => { const plain = plainLook(); return Object.entries(look).filter(([slot, value]) => value !== plain[slot]).map((pair) => pair.join("-")).join("~"); };
const fromLink = (text) => Object.fromEntries(text.split("~").map((part) => part.split("-")).filter((pair) => pair.length === 2));

export async function mountDresser(root, lang, tips = []) {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en;
  const spot = root.querySelector(".hub-spot"), scene = root.querySelector(".hub-scene"), line = root.querySelector(".hub-line"), panel = root.querySelector(".hub-dresser"), controls = root.querySelector(".hub-controls"), opener = root.querySelector(".hub-dress");
  const shared = new URLSearchParams(location.search).get("gator");
  let look = tidyLook(shared ? fromLink(shared) : savedLook()), quiet;
  const setScene = () => {
    const { key } = choice("scene", look.scene);
    if (spot.dataset.scene === key) return;
    spot.dataset.scene = key;
    // The campus has a sun of its own; other backdrops show in its place.
    scene.innerHTML = key === "moon" ? "" : sceneArt(key);
  };
  setScene();
  const gator = await loadGator();
  if (!root.isConnected) return;
  if (!gator) {
    controls.hidden = false;
    controls.replaceChildren(el("p", {}, t("Dressing up needs 3D graphics, which this browser has turned off.", "换装需要 3D 图形，当前浏览器未开启。")));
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

  /* The buttons under the mascot. */
  const buttons = {
    hanger: () => showRoom(panel.hidden),
    dance: () => act(pick(tricks)),
    camera: () => souvenir().catch(() => say(["The camera jammed. Try again.", "相机卡住了，再试一次。"])),
    async share() {
      const url = `${location.origin}/${lang}/forum?gator=${asLink(look)}`;
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: t("My UFCSA gator", "我的学联小鳄鱼"), url });
        else { await navigator.clipboard.writeText(url); say(["Link copied!", "链接已复制！"]); }
      } catch (error) { if (error.name !== "AbortError") prompt(t("Copy this link:", "复制这个链接："), url); }
    },
  };
  for (const button of controls.children) button.onclick = buttons[button.dataset.act];
  controls.hidden = false;
  function randomLook() {
    const next = {};
    for (const [slot] of slots) {
      const keys = Object.keys(wardrobe[slot]), key = Math.random() < { skin: .55, face: .6, neck: .5, back: .5, eyes: .4 }[slot] ? keys[0] : pick(keys);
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
    ink.fillStyle = "#fff";
    ink.fillRect(0, 0, width, 48); ink.fillRect(0, 1056, width, 144); ink.fillRect(0, 0, 48, height); ink.fillRect(1152, 0, 48, height);
    ink.fillStyle = "#1b2b4b"; ink.textAlign = "center"; ink.font = 'bold 44px "Huiwen ZhengKai", "Kaiti SC", Arial, sans-serif';
    ink.fillText(t("UFCSA Student Hub · University of Florida", "佛大中国学生会 · 学生中心"), 600, 1142);
    const url = URL.createObjectURL(await new Promise((done) => card.toBlob(done, "image/png")));
    el("a", { href: url, download: "ufcsa-gator.png" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    say(["Got it! Check your downloads.", "拍好啦，已经保存！"]);
  }

  /* The dressing room: a tab for each part, pictures of the items and their colours. */
  const order = pictures(), tabs = [["looks", ["Outfits", "整套"]], ["majors", ["Majors", "专业"]], ...slots];
  let tab = "looks";
  const tabList = el("div", { class: "hub-tabs", role: "tablist", "aria-label": t("Parts to dress", "换装部位") }), items = el("div", { class: "hub-items", role: "tabpanel", id: "hub-items" }), colours = el("div", { class: "hub-colours" });
  const tool = (name, label, onclick, words = true) => { const node = el("button", { type: "button", class: "hub-tool", onclick, "aria-label": label, title: label }); node.innerHTML = icon(name) + (words ? label : ""); return node; };
  panel.append(
    el("div", { class: "hub-dresser-head" }, el("h2", { tabindex: "-1" }, t("Dressing room", "更衣间")),
      tool("random", t("Random", "随机"), () => wear(randomLook(), { words: pick(cheers), trick: "twirl" })), tool("reset", t("Reset", "还原"), () => wear({}, { words: lines.classic }), false), tool("close", t("Close", "关闭"), () => showRoom(false), false)),
    tabList, items, colours);
  function showRoom(open) {
    panel.hidden = !open;
    root.classList.toggle("is-dressing", open);
    opener.setAttribute("aria-expanded", String(open));
    if (!open) return opener.focus({ preventScroll: true });
    // The mascot stays in view beside the panel, or above it on small screens.
    draw(true);
    scrollTo({ top: innerWidth > 1080 ? 0 : Math.max(0, spot.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) - 12), behavior: moving ? "smooth" : "auto" });
    panel.querySelector("h2").focus({ preventScroll: true });
  }
  root.addEventListener("keydown", (event) => { if (event.key === "Escape" && !panel.hidden) showRoom(false); });
  tabList.append(...tabs.map(([key, name]) => el("button", { type: "button", role: "tab", "data-tab": key, "aria-controls": "hub-items", onclick: () => { tab = key; draw(true); } }, t(...name))));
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
    const set = sets[tab], all = set || wardrobe[tab], current = set ? Object.keys(set).find((key) => asLink(tidyLook(set[key].wear)) === asLink(look)) : choice(tab, look[tab]).key;
    if (items.dataset.tab !== tab) {
      items.dataset.tab = tab;
      items.scrollLeft = 0;
      items.replaceChildren(...Object.entries(all).map(([key, { name }]) => el("button", {
        type: "button", "data-item": key,
        onclick: () => set ? wear(set[key].wear, { words: lines[key], trick: "twirl" })
          : wear({ ...look, [tab]: key }, { words: key !== "none" && Math.random() < .3 && pick(cheers), trick: tab === "hand" || tab === "top" ? "twirl" : "" }),
      }, thumb(tab, key), el("span", {}, t(...name)))));
    }
    for (const button of items.children) button.setAttribute("aria-pressed", String(button.dataset.item === current));
    const picked = set ? null : choice(tab, look[tab]), dyes = picked?.item.colours || [];
    colours.replaceChildren(...(dyes.length > 1 ? [el("span", {}, t("Color", "颜色")), ...dyes.map(([one, two], i) => el("button", {
      type: "button", "aria-pressed": String(i === picked.colour), "aria-label": t(`Color ${i + 1}`, `颜色 ${i + 1}`), style: `--one:${one};--two:${two || one}`,
      onclick: () => wear({ ...look, [tab]: picked.key + "." + i }),
    }))] : [el("span", {}, set ? t("Pick an outfit, then change any part of it.", "先选一套，再随意混搭。") : t("Drag the gator to turn it around.", "拖动小鳄鱼可以转圈看。"))]));
  }
  draw();
  // A look that came with a link is shown, and only kept once something is changed or it is worn as an outfit.
  if (shared) wear(look, { keep: false, words: ["A friend dressed me up. Like it?", "这是朋友帮我搭的，好看吗？"], trick: "wave" });
  else setTimeout(() => { if (root.isConnected) { act("wave"); say(["Welcome to the Student Hub!", "欢迎来到学生中心！"], 4500); } }, 900);
  // Between other things, the mascot points out what is new around campus.
  let next = 0;
  const guide = setInterval(() => {
    if (!root.isConnected) return clearInterval(guide);
    if (!tips.length || !onStage || !panel.hidden || document.hidden || line.classList.contains("show") || root.dataset.view === "stall") return;
    const [key, words] = tips[next++ % tips.length], place = root.querySelector(`.hub-place[data-stall="${key}"]`);
    say([words, words], 5200);
    if (root.dataset.view !== "home") return;
    place.classList.add("is-told");
    setTimeout(() => place.classList.remove("is-told"), 5200);
  }, 8000);
}
