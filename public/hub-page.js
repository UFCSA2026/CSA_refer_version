// The Student Hub page before its scripts arrive: the mascot's stage with a tile for every feature around it.
// The server renders this too.
import { art, icon } from "./hub-art.js";
import { sceneArt } from "./hub-scenes.js";

// key, name, what it is for
export const stalls = [
  ["news", ["News", "公告栏"], ["The latest from the UFCSA board.", "学联最新消息。"]],
  ["games", ["Games", "游戏"], ["Riddles, fortune sticks, event stamps and party tools.", "灯谜、求签、集章，还有活动小工具。"]],
  ["buddy", ["Buddies", "找搭子"], ["Events, meals, study or sports. Go together.", "活动、约饭、学习、运动，找个人一起。"]],
  ["eats", ["Gator Eats", "美食榜"], ["Gainesville restaurants, ranked by students.", "同学们投出来的盖村餐厅榜。"]],
  ["carpool", ["Carpool", "拼车"], ["Share a ride to the airport, a show or Orlando.", "去机场、看演出、逛奥兰多，一起拼车。"]],
  ["vote", ["Vote", "评选投票"], ["Pick your favorites in our competitions.", "给喜欢的选手和作品投票。"]],
  ["raffle", ["Raffles", "抽奖"], ["Put your name in and win something.", "报名抽奖，试试手气。"]],
  ["forum", ["Forum", "论坛"], ["Ask, share and chat with other students.", "提问、分享、聊聊校园生活。"]],
  ["market", ["Market", "跳蚤市场"], ["Used goods, housing, lost and found.", "二手闲置、租房转租、失物招领。"]],
  ["survey", ["Surveys", "问卷"], ["Tell the board what you’d like to see.", "你的意见，学联想听。"]],
];
export const hubUrl = (lang) => `/${lang}/forum`;
export const stallUrl = (lang, key, more = "") => `${hubUrl(lang)}?stall=${key}${more}`;

export function hubHtml(lang, title) {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en;
  const tile = ([key, name, about]) => `<a class="hub-tile" href="${stallUrl(lang, key)}" data-stall="${key}">
    <span class="hub-tile-name">${t(...name)} <small lang="${zh ? "en" : "zh-Hans"}">${name[+!zh]}</small></span>
    <span class="hub-tile-live">${t(...about)}</span><b class="hub-count" hidden></b>${art(key)}</a>`;
  const round = (key, label) => `<button type="button" data-act="${key}" aria-label="${label}" title="${label}">${icon(key)}</button>`;
  // Links straight to a feature don't show the front page first.
  return `<section class="hub" data-view="home"><script>if (/[?&](stall|section|thread)=/.test(location.search)) document.currentScript.parentNode.dataset.view = "stall";</script>
    <div class="hub-home wrap">
      <div class="hub-hero">
        <div class="hub-spot" data-scene="moon"><div class="hub-scene">${sceneArt("moon")}</div>
          <img src="/ask-gator.webp" alt="${t("Our gator mascot", "我们的吉祥物小鳄鱼")}" width="168" height="200">
          <p class="hub-line" aria-live="polite"></p></div>
        <div class="hub-title"><h1>${title}</h1><p>${t("Everything for Chinese Gators, in one place.", "佛大中国学生的一站式小天地。")}</p></div>
        <a class="hub-next" hidden></a>
        <div class="hub-controls" hidden>
          <button type="button" class="hub-dress" data-act="hanger" aria-expanded="false" aria-controls="hub-dresser">${icon("hanger")}${t("Dress up", "换装")}</button>
          ${round("dance", t("Perform", "表演"))}${round("camera", t("Take a photo", "拍照"))}${round("share", t("Share this look", "分享造型"))}
        </div>
      </div>
      ${stalls.map(tile).join("")}
    </div>
    <div class="hub-stall wrap"></div>
    <aside class="hub-dresser" id="hub-dresser" aria-label="${t("Dressing room", "更衣间")}" hidden></aside>
  </section>`;
}
