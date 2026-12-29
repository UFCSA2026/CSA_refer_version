// The Resources page: a classroom blackboard whose middle panels slide apart to show the screen behind them.
// The panels share one chalk picture; the screen has a button for each kind of resource.
import { cardIcon } from "./student-resources.js";
import { resourceGroup } from "./resource-groups.js";

// Turns clean letters into chalk: crumbly edges and gaps where the board shows through.
const filter = (id, outline) => `<filter id="${id}" x="-4%" y="-8%" width="108%" height="116%" color-interpolation-filters="sRGB">
  ${outline ? `<feMorphology in="SourceGraphic" operator="dilate" radius="${outline}" result="fat"/><feComposite in="fat" in2="SourceGraphic" operator="out" result="line"/>` : `<feOffset in="SourceGraphic" result="line"/>`}<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="3" result="grit"/><feDisplacementMap in="line" in2="grit" scale="3.200" xChannelSelector="G" yChannelSelector="R" result="rough"/>
  <feColorMatrix in="grit" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 0 -2.300" result="holes"/><feComposite in="rough" in2="holes" operator="in" result="top"/>
  <feComponentTransfer in="rough" result="under"><feFuncA type="linear" slope=".6"/></feComponentTransfer><feMerge><feMergeNode in="under"/><feMergeNode in="top"/></feMerge></filter>`;
// The second one draws round solid letters, for Chinese characters.
const chalkFilter = `<svg class="board-filter" width="0" height="0" aria-hidden="true">${filter("chalk-letters")}${filter("chalk-outline-thick", 1.8)}</svg>`;

// Links saved before the board point at the entries the page used to list.
const groups = { mentor: "mentor", career: "career", sports: "activities" };
const oldNames = (id, directory) => Object.keys(directory || {}).filter((key) => id === "campus" ? key === "resources" : groups[id] && resourceGroup(key, directory[key]) === groups[id]);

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
  (open ? board.querySelector(".board-close") : opener).focus({ preventScroll: true });
}

export function boardHtml(cards, { title, hint, tap, close, photo, tr, esc, item, linkTag, directory, still }) {
  const open = still || opened, half = Math.ceil(cards.length / 2);
  let i = 0;
  // The rows curve around the logo: --bow is how far one reaches toward it, from 0 in the middle to 1 at the ends.
  const button = (card, row, list) => {
    const at = i++, bow = list.length > 1 ? Math.abs(row * 2 / (list.length - 1) - 1) * (list.length - 1) / Math.max(half - 1, 1) : 0;
    const attrs = `class="board-button" style="--n:${at};--bow:${(bow * bow).toFixed(2)}" ${item("resourceBoard", at)}`, about = tr(card.body);
    const inner = `<i>${cardIcon(card.icon)}</i><span>${tr(card.title)}</span>${about ? `<small aria-hidden="true">${about}</small>` : ""}`;
    return card.link ? linkTag(card.link, card.title, attrs, inner)
      : `<button type="button" ${attrs} aria-haspopup="dialog" id="${esc(card.id)}" data-resource="${at}" data-old="${esc(oldNames(card.id, directory).join(" "))}">${inner}</button>`;
  };
  const side = (name, list) => `<div class="board-side is-${name}">${list.map(button).join("")}</div>`;
  // Each panel shows its own part of the picture.
  const panel = (name) => `<div class="board-panel is-${name}"><div class="board-picture" data-builder-page>${photo}<div class="board-art"></div><p class="board-title">${title}</p><img class="board-logo" src="/art/board-logo.webp" alt=""></div></div>`;
  return `<section class="chalk-board${photo && " has-photo"}${open ? " is-open" : ""}${still ? " is-still" : ""}" data-builder-section="campus">${chalkFilter}<h1 class="board-heading">${title}</h1>
    <div class="board-frame">
      <div class="board-screen"${open ? "" : " inert"}><div class="board-display">
        <div class="board-bar"><p data-builder-item="campus-texts">${hint}</p><button type="button" class="board-close" data-board="close">${close}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h6m-3-3 3 3-3 3M21 12h-6m3-3-3 3 3 3"/></svg></button></div>
        <div class="board-plan" style="--rows:${half}">${side("left", cards.slice(0, half))}<div class="board-emblem"><img src="/csa.svg" alt="UFCSA"></div>${side("right", cards.slice(half))}</div></div></div>
      <div class="board-panels" aria-hidden="true">${["one", "four", "two", "three"].map(panel).join("")}</div>
      <button type="button" class="board-opener" data-board="open" aria-expanded="${open}"${open ? " inert" : ""}><span>${tap}</span></button>
    </div>
    <div class="board-tray" aria-hidden="true"><i></i><i></i><i></i><b></b></div></section>`;
}

// A window on the screen with the button's text, picture and links.
export function openResource(root, card, { tr, photo, linkTag, close }) {
  const dialog = document.createElement("dialog");
  dialog.className = "board-window";
  dialog.setAttribute("aria-labelledby", "board-window-title");
  const text = tr(card.body);
  dialog.innerHTML = `<header><i>${cardIcon(card.icon)}</i><h2 id="board-window-title">${tr(card.title)}</h2><button type="button" class="board-window-close" aria-label="${close}" autofocus>×</button></header><div>${text ? `<p>${text}</p>` : ""}${photo(card)}
    ${card.links?.length ? `<div class="board-links">${card.links.map((link) => linkTag(link.link, card.title, "", `<span>${tr(link.title)}</span><span aria-hidden="true">→</span>`)).join("")}</div>` : ""}</div>`;
  dialog.onclick = (event) => {
    // A link to another pop-up is opened by the page (showSite).
    if (event.target === dialog || event.target.closest("button, a")) dialog.close();
  };
  dialog.onclose = () => {
    dialog.remove();
    // The address opened this card. Without it, going on or changing the language doesn't open it again.
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
  };
  root.append(dialog);
  dialog.showModal();
}
