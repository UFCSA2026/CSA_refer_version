import { showNewStudentPreview } from "./new-student-preview.js";

// These indices are shared with the original four-item checklist in both languages.
const key = "ufcsa-first-week-v1";
const tasks = [
  {
    title: ["Check in", "新生报到"],
    description: [
      "Verify your UF email to check in. If you’re living on campus, look up your residence hall and move-in information.",
      "用 UF 邮箱完成学生会报到。住校的同学还可以提前查好宿舍和入住安排。",
    ],
    links: [
      ["Start check-in", "开始报到", null],
      ["UF Housing", "校内住宿", "https://housing.ufl.edu/"],
    ],
  },
  {
    title: ["Find your first class", "熟悉校园"],
    description: [
      "Find your classroom building on the map, then plan your walk or bus ride before classes start.",
      "在地图上找到第一节课的教学楼，提前走一遍，或者查好去学校的公交路线。",
    ],
    links: [
      ["Campus map", "校园地图", "https://campusmap.ufl.edu/"],
      ["RTS buses", "RTS 公交", "https://taps.ufl.edu/alternative-transportation/rts/"],
      ["Campus Connector", "校园接驳车", "https://taps.ufl.edu/alternative-transportation/campus-connector/"],
    ],
  },
  {
    title: ["Meet other students", "认识同学"],
    description: [
      "Pick a UFCSA event to attend or find a mentor to ask about classes and life in Gainesville.",
      "挑一场感兴趣的活动加入日历，也可以找学长学姐聊聊选课和在盖城的生活。",
    ],
    links: [
      ["Upcoming events", "近期活动", "/events"],
      ["Find a mentor", "导师项目", "/resources#mentor-mentee"],
    ],
  },
  {
    title: ["Find a place to eat", "校园用餐"],
    description: [
      "Find a dining hall or café near your next class. Check today’s hours on the UF Dining page before you go.",
      "在教室附近找一家食堂或咖啡馆。出发前，记得到 UF 餐饮页面查看当天的营业时间。",
    ],
    links: [["UF Dining", "餐厅与营业时间", "https://businessservices.ufl.edu/services/dining/"]],
  },
];

const $ = id => document.getElementById(id);
let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
const t = (en, zh) => lang === "zh" ? zh : en;
let saved, canSave = true;
try { saved = localStorage.getItem(key); } catch { canSave = false; }
const done = new Set();
try {
  const list = JSON.parse(saved || "[]");
  if (Array.isArray(list)) {
    for (const i of list) if (Number.isInteger(i) && i >= 0 && i < tasks.length) done.add(i);
  }
} catch { /* Ignore a damaged entry. The next check will replace it. */ }

function updateProgress() {
  $("progress").max = tasks.length;
  $("progress").value = done.size;
  $("count").textContent = t(`${done.size} of ${tasks.length} complete`, `已完成 ${done.size} / ${tasks.length} 项`);
  $("storage-note").textContent = canSave
    ? t("Check off each task as you go. Your progress stays in this browser.", "完成一项，勾选一项。进度保存在当前浏览器。")
    : t("Storage is unavailable. Your checks will last until you leave this page.", "浏览器无法保存进度，离开此页后勾选将丢失。");
}

function action([en, zh, url]) {
  const link = document.createElement(url ? "a" : "button");
  const external = url?.startsWith("https://");
  if (external) {
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else if (url) {
    link.href = "/" + lang + url;
  } else {
    link.type = "button";
    link.setAttribute("aria-haspopup", "dialog");
    link.onclick = () => showNewStudentPreview(lang, { inGuide: true });
  }
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = external ? "↗" : "→";
  link.append(t(en, zh), arrow);
  return link;
}

function render() {
  document.documentElement.lang = t("en", "zh-Hans");
  $("language").lang = t("zh-Hans", "en");
  $("language").textContent = t("中文", "English");
  $("home").href = "/" + lang;
  $("resources-link").href = "/" + lang + "/resources";
  $("resources-link").textContent = t("Resources", "学生资源");
  $("guide-label").textContent = t("New student guide", "UFCSA 新生资源");
  $("heading").textContent = t("First Week at UF", "新生第一周指南");
  document.title = $("heading").textContent + " | UFCSA";
  $("intro").textContent = t("Four things to do as you settle into campus life.", "刚到佛大？从这四件小事开始，慢慢熟悉校园。");
  $("progress-title").textContent = t("Your checklist", "我的清单");
  $("tasks").replaceChildren(...tasks.map((task, index) => {
    const row = document.createElement("li");
    row.innerHTML = `<label><input type="checkbox"><strong></strong></label><p></p><div></div>`;
    const input = row.querySelector("input");
    row.querySelector("strong").textContent = t(...task.title);
    row.querySelector("p").textContent = t(...task.description);
    row.querySelector("div").append(...task.links.map(action));
    input.checked = done.has(index);
    input.onchange = () => {
      if (input.checked) done.add(index);
      else done.delete(index);
      try {
        localStorage.setItem(key, JSON.stringify([...done]));
        canSave = true;
      } catch { canSave = false; }
      updateProgress();
    };
    return row;
  }));
  updateProgress();
}

$("language").onclick = () => {
  lang = t("zh", "en");
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  render();
};
render();
