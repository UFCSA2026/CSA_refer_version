// The Student Hub page before its scripts arrive: the mascot on a bridge in a painted campus, where every feature is a UF landmark.
// The server renders this too.
import { art, icon, landmarkSize } from "./hub-art.js";
import { cardsOf, textOf } from "./site-content.js";
import { stalls } from "./hub-places.js";
import { farCampus, groundLife, nearCampus, skyLife, stream } from "./hub-campus.js";

// The features with the names and descriptions the editors gave them.
export const placesOf = (data) => stalls.map(([key, , , , spot], i) => {
  const { title, body, action } = cardsOf(data, "hubPlaces")[i];
  return [key, title, body || ["", ""], action || ["", ""], spot];
});
const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export const hubUrl = (lang) => `/${lang}/forum`;
export const stallUrl = (lang, key, more = "") => `${hubUrl(lang)}?stall=${key}${more}`;

export function hubHtml(lang, title, photo = "", data = {}) {
  const zh = lang === "zh", t = (en, cn) => zh ? cn : en;
  const tr = (pair) => esc(pair[+zh]);
  const place = ([key, name, about, landmark, [x, y, scale = 1]], i) => {
    const [width, height] = landmarkSize(key).map((side) => Math.round(side * scale * .92));
    return `<a class="hub-place" href="${stallUrl(lang, key)}" data-stall="${key}" data-builder-item="hubPlaces-${i}" style="--x:${x};--y:${y};--w:${width};--h:${height}">${art(key)}
      <span class="hub-plaque"><span>${tr(name)}</span> <small lang="${zh ? "en" : "zh-Hans"}">${esc(name[+!zh])}</small><b class="hub-count" hidden></b></span>
      <span class="hub-live"><em>${tr(landmark)}</em> <span>${tr(about)}</span></span></a>`;
  };
  const round = (key, label) => `<button type="button" data-act="${key}" aria-label="${label}" title="${label}">${icon(key)}</button>`;
  // Links straight to a feature don't show the front page first, and the picture follows the time of day in Gainesville.
  return `<section class="hub" data-view="home"><script>{ const hub = document.currentScript.parentNode, hour = new Date().toLocaleString("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" });
      if (/[?&](stall|section|thread)=/.test(location.search)) hub.dataset.view = "stall"; if (hour < 7 || hour > 18) hub.dataset.night = "";
      if (!/[?&]show=/.test(location.search) && !sessionStorage.getItem("ufcsa.student")) hub.dataset.locked = ""; }</script>
    <div class="hub-home${photo && " has-photo"}" data-builder-page>
      ${photo ? `<div class="hub-photo">${photo}</div>` : farCampus()}<div class="hub-scene"></div><div class="hub-life">${skyLife()}</div>${nearCampus()}<div class="hub-life">${groundLife()}</div>
      <div class="hub-spot" data-scene="moon"><img src="/ask-gator.webp" alt="${t("Our gator mascot", "我们的吉祥物小鳄鱼")}" width="168" height="200"><p class="hub-line"></p></div>
      <div class="hub-title"><h1>${title}</h1><span class="hub-stamp" lang="zh-Hans" aria-hidden="true">佛大<br>学联</span><p data-builder-section="hub" data-builder-item="hub-texts">${tr(textOf(data, "hubTagline"))}</p></div>
      <a class="hub-next" hidden></a>
      <div class="hub-controls" hidden>
        <button type="button" class="hub-dress" data-act="hanger" aria-expanded="false" aria-controls="hub-dresser">${icon("hanger")}${t("Dress up", "换装")}</button>
        ${round("dance", t("Perform", "表演"))}${round("camera", t("Take a photo", "拍照"))}${round("share", t("Share this look", "分享造型"))}<button type="button" data-act="time" aria-label="${t("Switch day and night", "切换白天黑夜")}" title="${t("Switch day and night", "切换白天黑夜")}">${icon("night")}${icon("day")}</button>
      </div>
      <div class="hub-places" data-builder-section="hub">${stream()}${placesOf(data).map(place).join("")}</div>
    </div>
    <div class="hub-stall wrap"></div>
    <aside class="hub-dresser" id="hub-dresser" aria-label="${t("Dressing room", "更衣间")}" hidden></aside>
  </section>`;
}
