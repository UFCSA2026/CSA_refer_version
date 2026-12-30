// The sections below the board on the Resources page, one for each button and in the same order.
// Most have a layout of their own; a resource an editor adds gets the plain one, a blackboard beside its text.
import { cardsOf, guideParts, textOf } from "./site-content.js";
import { partnerList, socialName } from "./layout.js";
import { aboutPageFor } from "./organization-page.js";
import { resourceGroup } from "./resource-groups.js";
import { pictureDeck } from "./signature-events.js";
import { cardIcon, socialIconNames } from "./student-resources.js";

// Links saved before the board point at the entries the page used to list.
const groups = { mentor: "mentor", career: "career", sports: "activities" };
const oldNames = (id, directory) => Object.keys(directory || {}).filter((key) => id === "campus" ? key === "resources" : groups[id] && resourceGroup(key, directory[key]) === groups[id]);

// Chinese characters stand in practice squares (田字格), as in a school exercise book.
const squares = (html) => html.replace(/&[^;]+;|[\u4e00-\u9fff]/g, (letter) => letter.length > 1 ? letter : `<b>${letter}</b>`);
const arrow = '<span aria-hidden="true">→</span>';
const drawings = ["new", "handbook", "groupchat", "mentor", "career", "sports", "campus"];

// A line drawing for a club without a photo, chosen by its English name.
const sketches = [
  [/band|guitar|rock/i, '<path class="fill" d="M44 47c-9-3-19 3-19 13 0 11 11 17 21 13 9-3 10-10 17-14 6-4 5-11 0-15-6-5-12 5-19 3z"/><path d="M58 47 96 14m-34 37 38-33m-9-9 13 13-6 5-12-12zM34 61l9 9"/><circle cx="50" cy="56" r="5"/>'],
  [/danc/i, '<circle class="fill" cx="63" cy="16" r="7"/><path d="M62 24c-3 10-1 15-6 25m6-22c9 4 16 1 24-8M61 29c-9 0-15 5-19 14m14 6c8 5 10 14 7 28m-7-28c-6 7-11 12-24 13"/><path class="fill" d="M86 19c14-8 20 6 11 12s-17 6-10 15 18 4 20-3c-1 13-19 17-26 6s8-16 13-21-1-10-8-9z"/>'],
  [/cappella|choir|sing/i, '<rect class="fill" x="48" y="10" width="24" height="40" rx="12"/><path d="M40 38c0 28 40 28 40 0M60 59v18m-13 0h26M49 24h22M49 34h22M18 30q8 8 0 20m-8-27q14 16 0 34m92-27q-8 8 0 20m8-27q-14 16 0 34"/>'],
  [/chinese music|folk|instrument/i, '<path class="fill" d="M60 34c-19 5-25 25-15 38 7 9 23 9 30 0 10-13 4-33-15-38z"/><path d="M55 35V12h10v23M50 16h-6m6 8h-6m32-8h-6m6 8h-6M57 35v34m6-34v34M50 69h20M50 44h20M48 52h24"/>'],
  [/board game|mystery|mahjong|card/i, '<path class="fill" d="m22 34 24-10 20 14-3 26-25 10-19-15z"/><path d="m22 34 19 14 25-10M41 48l-3 26"/><rect class="fill" x="72" y="26" width="26" height="38" rx="3" transform="rotate(12 85 45)"/><path d="M85 36c-10 9-6 16-1 13l-3 7h8l-2-7c6 4 8-6-2-13z"/><g class="ink"><circle cx="30" cy="51" r="2.4"/><circle cx="34" cy="64" r="2.4"/><circle cx="53" cy="56" r="2.4"/><circle cx="44" cy="35" r="2.4"/></g>'],
  [/basketball/i, '<circle class="fill" cx="60" cy="46" r="30"/><path d="M30 46h60M60 16v60M39 25c14 12 14 30 0 42m42-42c-14 12-14 30 0 42"/>'],
  [/soccer|football/i, '<circle class="fill" cx="60" cy="46" r="30"/><path class="ink" d="m60 34 11 8-4 13H53l-4-13z"/><path d="M60 34V17m11 25 17-5M67 55l10 14M53 55 43 69m6-27-17-5"/>'],
  [/badminton|tennis/i, '<path class="fill" d="M46 52 26 18l13-5 10 6 11-9 11 9 10-6 13 5-20 34z"/><path class="fill" d="M46 52h28c2 26-30 26-28 0z"/><path d="m39 13 15 39m-5-33 7 33M60 10v42m11-33-7 33m17-39L66 52M35 32h50"/>'],
  [/sports? *game|esport|gaming/i, '<path class="fill" d="M36 26h48c14 0 22 40 13 45-8 4-14-11-22-11H45c-8 0-14 15-22 11-9-5-1-45 13-45z"/><path d="M42 36v14m-7-7h14m6-17v-8h10v8"/><circle cx="76" cy="38" r="3.4"/><circle cx="84" cy="46" r="3.4"/>'],
];
const sketch = (name) => `<svg viewBox="0 0 120 90" aria-hidden="true">${(sketches.find(([words]) => words.test(name)) || [, '<path class="fill" d="m60 12 10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z"/>'])[1]}</svg>`;

export function resourceSections(data, { zh, tr, esc, item, linkTag, photo, pictures, preview }) {
  const cards = cardsOf(data, "resourceBoard"), words = (key) => tr(textOf(data, key)), t = (en, cn) => zh ? cn : en;
  const link = (entry, about = entry.title) => linkTag(entry.link, about, "", `<span>${tr(entry.title)}</span>${arrow}`);
  const linkRow = (links) => links.length ? `<div class="resource-links${links.length > 2 ? " is-many" : ""}">${links.join("")}</div>` : "";
  const ownLinks = (card) => linkRow([...card.link ? [linkTag(card.link, card.title, "", `<span>${words("boardMore")}</span>${arrow}`)] : [], ...(card.links || []).map((entry) => link(entry, card.title))]);
  const heading = (card) => `<h2 id="${esc(card.id)}-title">${squares(tr(card.title))}</h2>`;
  const head = (card) => `<div class="resource-head">${heading(card)}<div>${tr(card.body) ? `<p>${tr(card.body)}</p>` : ""}${ownLinks(card)}</div></div>`;
  const paragraphs = (pair) => tr(pair).split(/\n+/).filter((line) => line.trim()).map((line) => `<p>${line}</p>`).join("");
  const layouts = {
    // The first-week guide holds everything for new students; this is its cover and contents.
    new: (card) => {
      const guide = (part) => `href="/first-week?lang=${zh ? "zh" : "en"}${part}"`, more = { ...card, links: (card.links || []).filter((entry) => !entry.link.startsWith("/first-week")) };
      return `<div class="new-side">${heading(card)}${tr(card.body) ? `<p>${tr(card.body)}</p>` : ""}${ownLinks(more)}</div>
      <div class="new-guide">
        <div class="campus-banner"><span class="campus-kicker">${words("guideLabel")}</span><h3>${words("guideTitle")}</h3><p>${words("guideIntro")}</p><a ${guide("")}>${cardIcon("book")}${words("guideOpen")}${arrow}</a></div>
        <ol>${guideParts.map(([id, name]) => `<li><a ${guide("#" + id)}><b>${words(name)}</b>${arrow}</a></li>`).join("")}</ol>
      </div>`;
    },

    handbook: (card) => `${head(card)}<div class="handbook" data-handbook${preview ? " data-preview" : ""} data-sign-in="${words("handbookSignIn")}" data-soon="${words("handbookSoon")}">
        <div class="handbook-closed"><div class="handbook-cover" aria-hidden="true"><small>UFCSA</small><strong lang="zh-Hans">中国学生手册</strong><img src="/art/board-logo.webp" alt="" loading="lazy"></div>
          <div class="handbook-note"><p data-builder-item="campus-texts">${words("handbookSignIn")}</p><div class="handbook-actions"></div></div></div></div>`,

    groupchat: (card) => {
      const code = photo(card);
      return `${head(card)}<div class="chats${code ? "" : " has-no-code"}"><ul class="chat-list">${cardsOf(data, "groupChats").map((chat, i) => `<li ${item("groupChats", i)}><h3>${tr(chat.title)}</h3></li>`).join("")}</ul>
        <div class="chat-join" data-builder-item="campus-texts">${code ? `<figure>${code}</figure>` : ""}<h3>${words("chatJoin")}</h3><p>${words("chatHow")}</p>${words("chatNote").trim() ? `<small>${words("chatNote")}</small>` : ""}</div></div>`;
    },

    // Every club on the About page, then the partners marked as Organizations.
    orgs: (card) => {
      const clubs = aboutPageFor(data).clubs, named = new Set(clubs.flatMap(({ title }) => title));
      const others = partnerList(data.sponsors || {}).filter((entry) => entry.types?.includes("organizations") && !entry.title.some((name) => named.has(name)));
      const about = (entry, socials) => `<div class="org-words"><h3>${tr(entry.title)}</h3>${paragraphs(entry.body)}${socials}</div>`;
      const account = (icon, platform, name, link) => {
        const inside = `<i>${cardIcon(icon)}</i><span><small>${tr(platform)}</small>${esc(name)}</span>`;
        return `<li>${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${inside}</a>` : `<span>${inside}</span>`}</li>`;
      };
      const accounts = (label, list) => list.length ? `<h4>${label}</h4><ul class="org-social">${list.join("")}</ul>` : "";
      // A club without accounts of its own is reached through UFCSA's.
      const through = accounts(words("orgsThrough"), cardsOf(data, "social").filter(({ icon }) => icon === "instagram" || icon === "wechat")
        .map((entry) => `<li>${linkTag(entry.link, entry.title, "", `<i>${cardIcon(entry.icon)}</i><span><small>${tr(entry.title)}</small>${tr(entry.body)}</span>`)}</li>`));
      const drawn = (inside, look = "") => `<div class="sig-pictures"><div class="sig-deck"><div class="sig-card${look}" style="--p:0">${inside}</div></div></div>`;
      return `${head(card)}<div class="org-list">${clubs.map((club, i) => {
        const shown = pictures(club), socials = (club.socials || []).filter(({ name, link }) => name.trim() || link);
        return `<article class="org" ${item("clubs", i)}>${pictureDeck(shown, { name: tr(club.title), index: i, list: "clubs", photo, t }) || drawn(sketch(club.title[0]), " is-drawn")}
          ${about(club, socials.length ? accounts(words("orgsFollow"), socials.map(({ icon, name, link }) => account(icon, socialIconNames[icon], name || link.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""), link))) : through)}</article>`;
      }).join("")}${others.map((entry) => {
        const social = [...entry.social ? [["link", socialName(entry.social), entry.social]] : [], ...entry.link ? [["globe", socialIconNames.globe, entry.link]] : []];
        return `<article class="org">${entry.image && photo({ ...entry, alt: entry.title }) ? drawn(photo({ ...entry, alt: entry.title }), entry.background === "black" ? " is-logo is-dark" : " is-logo") : drawn(sketch(entry.title[0]), " is-drawn")}
          ${about(entry, accounts(words("orgsFollow"), social.map(([icon, platform, link]) => account(icon, platform, link.replace(/^https:\/\/(www\.)?/, "").replace(/[/?].*$/, (path) => icon === "link" ? path.replace(/\?.*$/, "").replace(/\/$/, "") : ""), link))))}</article>`;
      }).join("")}</div>
        <p class="org-end">${linkTag("email", ["Join or start a club", "加入或创办社团"], 'class="resource-button" data-builder-item="campus-texts"', `<span>${words("orgsAction")}</span>${arrow}`)}</p>`;
    },

    campus: (card) => `${head(card)}<div class="campus-groups">${cardsOf(data, "campusGroups").map((group, i) => `<section ${item("campusGroups", i)}><h3><i>${cardIcon(group.icon)}</i>${tr(group.title)}</h3>${paragraphs(group.body)}
        <ul>${(group.places || []).map((place) => `<li>${linkTag(place.link, place.title, "", `<strong>${tr(place.title)}</strong>${place.link ? arrow : ""}${tr(place.body) ? `<span>${tr(place.body)}</span>` : ""}`)}</li>`).join("")}</ul></section>`).join("")}</div>`,

    help: (card) => `${head(card)}${words("helpNote").trim() ? `<p class="help-note" data-builder-item="campus-texts">${words("helpNote")}</p>` : ""}
      <ul class="help-lines">${cardsOf(data, "helpLines").map((line, i) => `<li ${item("helpLines", i)}>${linkTag(line.link, line.title, "", `<strong>${tr(line.action)}</strong><b>${tr(line.title)}</b>${tr(line.body) ? `<span>${tr(line.body)}</span>` : ""}`)}</li>`).join("")}</ul>
      <div class="help-places">${cardsOf(data, "helpPlaces").map((place, i) => `<article ${item("helpPlaces", i)}><h3>${tr(place.title)}</h3>${paragraphs(place.body)}${place.links?.length ? `<div class="step-links">${place.links.map((entry) => link(entry)).join("")}</div>` : ""}</article>`).join("")}</div>`,
  };
  const plain = (card) => {
    const picture = photo(card);
    return `<div class="resource-board${picture ? " has-picture" : ""}">${picture || (drawings.includes(card.id) ? `<img src="/art/resource-${card.id}.webp" alt="" loading="lazy" width="640" height="420">` : `<i>${cardIcon(card.icon)}</i>`)}</div>
      <div class="resource-text">${heading(card)}${tr(card.body) ? `<p>${tr(card.body)}</p>` : ""}${ownLinks(card)}</div>`;
  };

  return `<div class="resource-list">${cards.map((card, i) => {
    const own = Object.hasOwn(layouts, card.id);
    return `<section class="resource${own ? ` is-${card.id}` : ""}" id="${esc(card.id)}" aria-labelledby="${esc(card.id)}-title" data-builder-section="campus" ${item("resourceBoard", i)}>${oldNames(card.id, data.directory).map((name) => `<span id="${esc(name)}"></span>`).join("")}
      ${(own ? layouts[card.id] : plain)(card)}</section>`;
  }).join("")}</div>`;
}
