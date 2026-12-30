// The Resources page: a classroom blackboard whose middle panels slide apart to show the screen behind them.
// The panels share one chalk picture; the screen leads to the sections below the board.
import { cardIcon } from "./student-resources.js";

// Turns clean letters into chalk: crumbly edges and gaps where the board shows through.
const filter = (id, outline) => `<filter id="${id}" x="-4%" y="-8%" width="108%" height="116%" color-interpolation-filters="sRGB">
  ${outline ? `<feMorphology in="SourceGraphic" operator="dilate" radius="${outline}" result="fat"/><feComposite in="fat" in2="SourceGraphic" operator="out" result="line"/>` : `<feOffset in="SourceGraphic" result="line"/>`}<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="3" result="grit"/><feDisplacementMap in="line" in2="grit" scale="3.200" xChannelSelector="G" yChannelSelector="R" result="rough"/>
  <feColorMatrix in="grit" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 0 -2.300" result="holes"/><feComposite in="rough" in2="holes" operator="in" result="top"/>
  <feComponentTransfer in="rough" result="under"><feFuncA type="linear" slope=".6"/></feComponentTransfer><feMerge><feMergeNode in="under"/><feMergeNode in="top"/></feMerge></filter>`;
// The second one draws round solid letters, for Chinese characters.
const chalkFilter = `<svg class="board-filter" width="0" height="0" aria-hidden="true">${filter("chalk-letters")}${filter("chalk-outline-thick", 1.8)}</svg>`;

// An open board stays open when the page is drawn again, such as in the other language.
let opened = false;
export const closeBoard = () => { opened = false; };
export function slideBoard(root, open) {
  const board = root.querySelector(".chalk-board"), screen = board.querySelector(".board-screen"), opener = board.querySelector(".board-opener");
  opened = open;
  board.classList.toggle("is-open", open);
  screen.inert = !open;
  opener.inert = open;
  opener.setAttribute("aria-expanded", String(open));
  (open ? board.querySelector(".board-plan") : opener).focus({ preventScroll: true });
}

export function boardHtml(cards, { title, hint, tap, close, photo, tr, esc, item, still }) {
  const open = still || opened, half = Math.ceil(cards.length / 2);
  let i = 0;
  // The rows curve around the logo: --bow is how far one reaches toward it, from 0 in the middle to 1 at the ends.
  const button = (card, row, list) => {
    const at = i++, bow = list.length > 1 ? Math.abs(row * 2 / (list.length - 1) - 1) * (list.length - 1) / Math.max(half - 1, 1) : 0;
    const attrs = `class="board-button" style="--n:${at};--bow:${(bow * bow).toFixed(2)}" ${item("resourceBoard", at)}`, about = tr(card.body);
    const inner = `<i>${cardIcon(card.icon)}</i><span>${tr(card.title)}</span>${about ? `<small aria-hidden="true">${about}</small>` : ""}`;
    return `<a href="#${esc(encodeURIComponent(card.id))}" ${attrs}>${inner}</a>`;
  };
  const side = (name, list) => `<div class="board-side is-${name}">${list.map(button).join("")}</div>`;
  // Each panel shows its own part of the picture.
  const panel = (name) => `<div class="board-panel is-${name}"><div class="board-picture" data-builder-page>${photo}<div class="board-art"></div><p class="board-title">${title}</p><img class="board-logo" src="/art/board-logo.webp" alt=""></div></div>`;
  return `<section class="chalk-board${photo && " has-photo"}${open ? " is-open" : ""}${still ? " is-still" : ""}${cards.length > 7 ? " is-full" : ""}" data-builder-section="campus">${chalkFilter}<h1 class="board-heading">${title}</h1>
    <div class="board-frame">
      <div class="board-screen"${open ? "" : " inert"}><div class="board-display">
        <div class="board-bar"><p data-builder-item="campus-texts">${hint}</p></div>
        <div class="board-plan" tabindex="-1" style="--rows:${half}">${side("left", cards.slice(0, half))}<div class="board-emblem"><img src="/csa.svg" alt="UFCSA"></div>${side("right", cards.slice(half))}</div></div></div>
      <div class="board-panels" aria-hidden="true">${["one", "four", "two", "three"].map(panel).join("")}</div>
      <button type="button" class="board-opener" data-board="open" aria-expanded="${open}"${open ? " inert" : ""}><span>${tap}</span></button>
      ${["left", "right"].map((side) => `<button type="button" class="board-shut is-${side}" data-board="close" title="${close}" aria-label="${close}"${side === "right" ? ' tabindex="-1" aria-hidden="true"' : ""}></button>`).join("")}
    </div>
    <div class="board-tray" aria-hidden="true"><i></i><i></i><i></i><b></b></div></section>`;
}

// Glides from the board to a section. The browser does the rest, as with any link on a page.
export function glide() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const page = document.documentElement, done = () => { page.style.scrollBehavior = ""; };
  page.style.scrollBehavior = "smooth";
  addEventListener("scrollend", done, { once: true });
  setTimeout(done, 1500);
}
