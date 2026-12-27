// The Student Hub page before its scripts arrive: the mascot on a bridge in a painted campus, where every feature is a UF landmark.
// The server renders this too.
import { art, icon, landmarkSize } from "./hub-art.js";
import { farCampus, groundLife, nearCampus, skyLife, stream } from "./hub-campus.js";

// key, name, what it is for, its landmark, and where that stands in the picture (its middle, its foot and its scale)
export const stalls = [
  ["news", ["News", "公告栏"], ["The latest from the UFCSA board.", "学联最新消息。"], ["Century Tower", "世纪塔"], [298, 428, .95]],
  ["games", ["Games", "游戏"], ["Riddles, fortune sticks, event stamps and party tools.", "灯谜、求签、集章，还有活动小工具。"], ["The old live oak", "老橡树"], [112, 692, .86]],
  ["buddy", ["Buddies", "找搭子"], ["Events, meals, study or sports. Go together.", "活动、约饭、学习、运动，找个人一起。"], ["Lake Alice", "爱丽丝湖"], [952, 722, .88]],
  ["eats", ["Gator Eats", "美食榜"], ["Gainesville restaurants, ranked by students.", "同学们投出来的甘村餐厅榜。"], ["Archer Road", "阿彻路"], [1050, 626, .9]],
  ["carpool", ["Carpool", "拼车"], ["Share a ride to the airport, a show or Orlando.", "去机场、看演出、逛奥兰多，一起拼车。"], ["Museum Road", "博物馆路"], [326, 730, .96]],
  ["vote", ["Vote", "评选投票"], ["Pick your favorites in our competitions.", "给喜欢的选手和作品投票。"], ["The Swamp", "沼泽体育场"], [1172, 428, .94]],
  ["raffle", ["Raffles", "抽奖"], ["Put your name in and win something.", "报名抽奖，试试手气。"], ["The Bat House", "蝙蝠屋"], [1362, 498, .92]],
  ["forum", ["Forum", "论坛"], ["Ask, share and chat with other students.", "提问、分享、聊聊校园生活。"], ["Plaza of the Americas", "美洲广场"], [410, 606, .82]],
  ["market", ["Market", "跳蚤市场"], ["Used goods, housing, lost and found.", "二手闲置、租房转租、失物招领。"], ["Turlington Plaza", "特灵顿广场"], [1256, 676]],
  ["survey", ["Surveys", "问卷"], ["Tell the board what you’d like to see.", "你的意见，学联想听。"], ["Smathers Library", "斯马瑟斯图书馆"], [114, 460, .82]],
];
export const hubUrl = (lang) => `/${lang}/forum`;
export const stallUrl = (lang, key, more = "") => `${hubUrl(lang)}?stall=${key}${more}`;

export function hubHtml(lang, title, photo = "") {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en;
  const place = ([key, name, about, landmark, [x, y, scale = 1]]) => {
    const [width, height] = landmarkSize(key).map((side) => Math.round(side * scale * .92));
    return `<a class="hub-place" href="${stallUrl(lang, key)}" data-stall="${key}" style="--x:${x};--y:${y};--w:${width};--h:${height}">${art(key)}
      <span class="hub-plaque"><span>${t(...name)}</span> <small lang="${zh ? "en" : "zh-Hans"}">${name[+!zh]}</small><b class="hub-count" hidden></b></span>
      <span class="hub-live"><em>${t(...landmark)}</em> <span>${t(...about)}</span></span></a>`;
  };
  const round = (key, label) => `<button type="button" data-act="${key}" aria-label="${label}" title="${label}">${icon(key)}</button>`;
  // Links straight to a feature don't show the front page first, and the picture follows the time of day in Gainesville.
  return `<section class="hub" data-view="home"><script>{ const hub = document.currentScript.parentNode, hour = new Date().toLocaleString("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" });
      if (/[?&](stall|section|thread)=/.test(location.search)) hub.dataset.view = "stall"; if (hour < 7 || hour > 18) hub.dataset.night = "";
      if (!/[?&]show=/.test(location.search) && !sessionStorage.getItem("ufcsa.student")) hub.dataset.locked = ""; }</script>
    <div class="hub-home${photo && " has-photo"}" data-builder-page>
      ${photo ? `<div class="hub-photo">${photo}</div>` : farCampus()}<div class="hub-scene"></div><div class="hub-life">${skyLife()}</div>${nearCampus()}<div class="hub-life">${groundLife()}</div>
      <div class="hub-spot" data-scene="moon"><img src="/ask-gator.webp" alt="${t("Our gator mascot", "我们的吉祥物小鳄鱼")}" width="168" height="200"><p class="hub-line"></p></div>
      <div class="hub-title"><h1>${title}</h1><span class="hub-stamp" lang="zh-Hans" aria-hidden="true">佛大<br>学联</span><p>${t("Pick a place on campus and step inside.", "甘村上河图，点一处，逛一逛。")}</p></div>
      <a class="hub-next" hidden></a>
      <div class="hub-controls" hidden>
        <button type="button" class="hub-dress" data-act="hanger" aria-expanded="false" aria-controls="hub-dresser">${icon("hanger")}${t("Dress up", "换装")}</button>
        ${round("dance", t("Perform", "表演"))}${round("camera", t("Take a photo", "拍照"))}${round("share", t("Share this look", "分享造型"))}<button type="button" data-act="time" aria-label="${t("Switch day and night", "切换白天黑夜")}" title="${t("Switch day and night", "切换白天黑夜")}">${icon("night")}${icon("day")}</button>
      </div>
      <div class="hub-places">${stream()}${stalls.map(place).join("")}</div>
    </div>
    <div class="hub-stall wrap"></div>
    <aside class="hub-dresser" id="hub-dresser" aria-label="${t("Dressing room", "更衣间")}" hidden></aside>
  </section>`;
}
