// The Resources page: a classroom board with the logo drawn in the middle and a button for each kind of resource.
import { cardIcon } from "./student-resources.js";
import { resourceGroup } from "./resource-groups.js";

// Turns clean strokes into chalk: a shaky hand, crumbly edges, gaps where the slate shows through, and a little dust.
const chalkFilter = (id, shake, crumble, dust) => `<filter id="${id}" x="-8%" y="-12%" width="116%" height="124%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="7" result="hand"/><feDisplacementMap in="SourceGraphic" in2="hand" scale="${shake}" xChannelSelector="R" yChannelSelector="G" result="drawn"/>
  <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="3" result="grit"/><feDisplacementMap in="drawn" in2="grit" scale="${crumble}" xChannelSelector="G" yChannelSelector="R" result="rough"/>
  <feColorMatrix in="grit" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 0 -2.750" result="holes"/><feComposite in="rough" in2="holes" operator="in" result="chalk"/>
  <feComponentTransfer in="rough" result="under"><feFuncA type="linear" slope=".68"/></feComponentTransfer>
  <feGaussianBlur in="drawn" stdDeviation="${dust}" result="blur"/><feComponentTransfer in="blur" result="haze"><feFuncA type="linear" slope=".3"/></feComponentTransfer>
  <feMerge><feMergeNode in="haze"/><feMergeNode in="under"/><feMergeNode in="chalk"/></feMerge></filter>`;
const chalkFilters = `<svg class="chalk-filters" width="0" height="0" aria-hidden="true">${chalkFilter("chalk-thin", 5, 3.2, 3)}${chalkFilter("chalk-words", 1.6, 2.1, 1.6)}</svg>`;

// Drawn by tools/board-art.js.
const art = (name, alt = "") => `<img class="chalk-${name}" src="/art/board-${name}.webp" alt="${alt}">`;
const petals = `<div class="chalk-petals" aria-hidden="true">${"<i></i>".repeat(7)}</div>`;

// Links saved before the board point at the entries the page used to list.
const groups = { mentor: "mentor", career: "career", sports: "activities" };
const oldNames = (id, directory) => Object.keys(directory || {}).filter((key) => id === "campus" ? key === "resources" : groups[id] && resourceGroup(key, directory[key]) === groups[id]);

export function boardHtml(cards, { title, hint, photo, tr, esc, item, linkTag, directory, still }) {
  const half = Math.ceil(cards.length / 2), sides = { left: cards.slice(0, half), right: cards.slice(half) };
  let i = 0;
  const button = (card) => {
    const at = i++, attrs = `class="chalk-button" style="--c:${at % 5}" ${item("resourceBoard", at)}`;
    const inner = `${cardIcon(card.icon)}<span>${tr(card.title)}</span>`;
    return card.link ? linkTag(card.link, card.title, attrs, inner)
      : `<button type="button" ${attrs} aria-haspopup="dialog" id="${esc(card.id)}" data-resource="${at}" data-old="${esc(oldNames(card.id, directory).join(" "))}">${inner}</button>`;
  };
  const side = (name) => sides[name].length ? `<div class="chalk-side" data-side="${name}">${sides[name].map(button).join("")}</div>` : "";
  return `<section class="chalk-board${photo && " has-photo"}${still ? " is-still" : ""}" data-builder-section="campus">${photo}${chalkFilters}${petals}
    <div class="wrap chalk-plan${cards.length % 2 ? " is-odd" : ""}"><div class="chalk-middle"><div data-builder-page><h1>${title}</h1></div>${art("logo", "UFCSA")}${hint ? `<p data-builder-item="campus-texts">${hint}</p>` : ""}</div>
      ${side("left")}${side("right")}${art("girl")}${art("boy")}</div>
    <div class="chalk-tray" aria-hidden="true"><i></i><i></i><i></i><b></b></div></section>`;
}

// A small board with the button's text, picture and links.
export function openResource(root, card, { tr, photo, linkTag, close }) {
  const dialog = document.createElement("dialog");
  dialog.className = "chalk-card";
  dialog.setAttribute("aria-labelledby", "chalk-card-title");
  const text = tr(card.body);
  dialog.innerHTML = `<div><button type="button" class="chalk-close" aria-label="${close}" autofocus>×</button>
    <h2 id="chalk-card-title">${cardIcon(card.icon)}${tr(card.title)}</h2>${text ? `<p>${text}</p>` : ""}${photo(card)}
    ${card.links?.length ? `<div class="chalk-links">${card.links.map((link) => linkTag(link.link, card.title, "", `<span>${tr(link.title)}</span><span aria-hidden="true">→</span>`)).join("")}</div>` : ""}</div>`;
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
