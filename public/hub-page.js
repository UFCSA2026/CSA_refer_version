// The Student Hub page before its scripts arrive: a temple fair, with a stage in the middle and stalls on both sides.
// The server renders this too.
import { sceneArt } from "./hub-scenes.js";

// key, sign, name, what it is for
export const stalls = [
  ["news", "告", ["News", "公告栏"], ["News from the board, and everything open right now.", "学联最新消息，以及现在正在进行的活动。"]],
  ["forum", "论", ["Forum", "论坛"], ["Ask, share and chat with other students.", "提问、分享、聊聊校园生活。"]],
  ["buddy", "伴", ["Buddies", "找搭子"], ["Events, meals, study sessions, sports: go together.", "活动、约饭、学习、运动，找个人一起。"]],
  ["carpool", "车", ["Carpool", "拼车"], ["Share a ride to the airport, a concert or Orlando.", "去机场、看演出、逛奥兰多，一起拼车。"]],
  ["market", "市", ["Market", "跳蚤市场"], ["Used goods, housing and lost & found.", "二手闲置、租房转租、失物招领。"]],
  ["vote", "赛", ["Vote", "评选投票"], ["Pick your favorites in our competitions.", "给喜欢的选手和作品投票。"]],
  ["raffle", "奖", ["Raffles", "抽奖"], ["Put your name in the hat.", "报名抽奖，试试手气。"]],
  ["eats", "食", ["Gator Eats", "美食榜"], ["Restaurants, ranked by students.", "同学们投出来的盖村餐厅榜。"]],
  ["survey", "问", ["Surveys", "问卷"], ["Tell the board what you think.", "你的意见，学联想听。"]],
  ["games", "玩", ["Games", "游戏"], ["Daily riddle, fortune sticks, event stamps and more.", "每日灯谜、求签、集章等小游戏。"]],
];
export const stallUrl = (lang, key, more = "") => `/${lang}/forum?stall=${key}${more}`;

const roof = `<svg class="hub-roof" viewBox="0 0 640 128" aria-hidden="true">
  <path d="M320 6c-5 6-7 10-7 15s3 8 7 8 7-3 7-8-2-9-7-15Z" fill="#f0c04f"/><path d="M196 34q-16-20 2-30 0 14 18 20h208q18-6 18-20 18 10 2 30l-14 12H210Z" fill="#1f5a55"/><path d="M204 30h232v9H204z" fill="#f0c04f"/>
  <path d="M206 39h228q42 48 150 46 34-2 50-24 2 34-32 46-22 8-60 8H98q-38 0-60-8Q4 95 6 61q16 22 50 24 108 2 150-46Z" fill="#2f7a72"/>
  ${Array.from({ length: 25 }, (_, i) => { const at = (i - 12) / 12; return `<path d="M${320 + at * 108} 42Q${320 + at * 150} 88 ${320 + at * 232} 112" stroke="#1f5a55" stroke-width="3" fill="none"/>`; }).join("")}
  <path d="M6 61q16 22 50 24M634 61q-16 22-50 24" stroke="#f0c04f" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M38 107q22 8 60 8h444q38 0 60-8" stroke="#f0c04f" stroke-width="6" fill="none"/>
  ${Array.from({ length: 19 }, (_, i) => `<circle cx="${104 + i * 24}" cy="116" r="7" fill="#c98a2b"/><circle cx="${104 + i * 24}" cy="116" r="3.4" fill="#8e2a1c"/>`).join("")}
</svg>`;
// Century Tower, palms and a pagoda behind the stalls.
const skyline = `<svg class="hub-skyline" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M0 260v-70q180-90 340-30t330-40 320 30 450-30v140Z" fill="#f3d9bd"/>
  <g fill="#e8b996"><path d="M214 260V92h8V70h6V48l12-26 12 26v22h6v22h8v168Zm20-150v34h12v-34Z"/><path d="M1130 260v-34h-26l14-14h12v-24h-20l14-14h10v-24h-14l14-14h8v-22h-8l28-40 28 40h-8v22h8l14 14h-14v24h10l14 14h-20v24h12l14 14h-26v34Z"/>
    <path d="M70 260q8-70 2-110-32-6-40 18-2-28 26-32-20-12-34 2 10-22 36-14-2-18-20-22 26-6 32 18 8-22 30-14-16 6-18 20 22-8 36 14-16-12-36 2 26 6 22 34-8-22-28-18 6 44 6 102ZM1366 260q-6-60 4-96-26-6-34 14 0-24 22-28-16-10-30 2 10-20 32-12-2-14-16-18 22-6 28 16 6-20 26-12-14 4-16 18 20-8 32 12-14-10-32 2 22 4 18 28-6-18-22-16-6 40-2 90Z"/></g>
  <path d="M0 260v-24q200-44 420-14t420-12 600 14v36Z" fill="#edc7a5"/>
</svg>`;

export function hubHtml(lang, title) {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en;
  const sign = ([key, seal, name, about]) => `<li><a class="hub-sign" href="${stallUrl(lang, key)}" data-stall="${key}" title="${t(...about)}">
    <span class="hub-seal" lang="zh-Hans" aria-hidden="true">${seal}</span><span class="hub-sign-name">${t(...name)}</span><b class="hub-count" hidden></b></a></li>`;
  return `<section class="hub">
    <div class="hub-fair">${skyline}
      <div class="hub-bunting" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
      <div class="hub-notice wrap" aria-live="polite"></div>
      <div class="hub-square wrap">
        <ul class="hub-signs">${stalls.slice(0, 5).map(sign).join("")}</ul>
        <div class="hub-theatre">
          ${roof}
          <div class="hub-plaque"><h1>${title}</h1></div>
          <div class="hub-stage">
            <span class="hub-pillar" lang="zh-Hans" aria-hidden="true">四海同窗来佛大</span>
            <div class="hub-spot" data-scene="opera"><div class="hub-scene">${sceneArt("opera")}</div>
              <img src="/ask-gator.webp" alt="${t("Our gator mascot on stage", "站在戏台上的小鳄鱼")}" width="168" height="200">
              <p class="hub-line" aria-live="polite"></p></div>
            <span class="hub-pillar" lang="zh-Hans" aria-hidden="true">一台好戏聚学联</span>
          </div>
          <div class="hub-steps"></div>
        </div>
        <ul class="hub-signs">${stalls.slice(5).map(sign).join("")}</ul>
      </div>
      <div class="hub-dresser wrap" hidden></div>
    </div>
    <div class="hub-stall wrap" id="hub-stall" tabindex="-1"></div>
  </section>`;
}
