// The sections below the board on the Resources page, one for each button and in the same order.
// Most have a layout of their own; the rest have a drawing beside their text, or their icon on a sheet from an exercise book.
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
const drawings = ["mentor", "career", "sports"];

// A crayon drawing for a club without a photo, chosen by its English name.
const sketches = [
  [/band|guitar|rock/i, "band"], [/danc/i, "dance"], [/cappella|choir|sing/i, "sing"], [/chinese music|folk|instrument/i, "music"], [/board game|mystery|mahjong|card/i, "games"],
  [/basketball/i, "basketball"], [/soccer|football/i, "soccer"], [/badminton|tennis/i, "badminton"], [/sports? *game|esport|gaming/i, "esports"],
];
const sketch = (name) => `<img src="/art/club-${(sketches.find(([words]) => words.test(name)) || [, "club"])[1]}.webp" alt="" loading="lazy" width="600" height="450">`;

export function resourceSections(data, { zh, tr, esc, item, linkTag, photo, pictures, preview }) {
  const cards = cardsOf(data, "resourceBoard"), words = (key) => tr(textOf(data, key)), t = (en, cn) => zh ? cn : en;
  const link = (entry, about = entry.title) => linkTag(entry.link, about, "", `<span>${tr(entry.title)}</span>${arrow}`);
  const linkRow = (links) => links.length ? `<div class="resource-links${links.length > 2 ? " is-many" : ""}">${links.join("")}</div>` : "";
  const ownLinks = (card) => linkRow([...card.link ? [linkTag(card.link, card.title, "", `<span>${words("boardMore")}</span>${arrow}`)] : [], ...(card.links || []).map((entry) => link(entry, card.title))]);
  const heading = (card) => `<h2 id="${esc(card.id)}-title"><span>${squares(tr(card.title))}</span></h2>`;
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
      return `${head(card)}<div class="chats${code ? "" : " has-no-code"}"><ul class="chat-list">${cardsOf(data, "groupChats").map((chat, i) => `<li ${item("groupChats", i)}><h3><span>${tr(chat.title)}</span></h3></li>`).join("")}</ul>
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

    campus: (card) => `${head(card)}<div class="campus-groups">${cardsOf(data, "campusGroups").map((group, i) => `<section ${item("campusGroups", i)}><div><h3>${tr(group.title)}</h3>${paragraphs(group.body)}</div>
        <ul>${(group.places || []).map((place) => `<li>${linkTag(place.link, place.title, "", `<strong>${tr(place.title)}</strong>${tr(place.body) ? `<span>${tr(place.body)}</span>` : ""}`)}</li>`).join("")}</ul></section>`).join("")}</div>`,

    help: (card) => `${head(card)}${words("helpNote").trim() ? `<p class="help-note" data-builder-item="campus-texts">${words("helpNote")}</p>` : ""}
      <ul class="help-lines">${cardsOf(data, "helpLines").map((line, i) => `<li ${item("helpLines", i)}>${linkTag(line.link, line.title, "", `<b>${tr(line.title)}</b><strong>${tr(line.action)}</strong>${tr(line.body) ? `<span>${tr(line.body)}</span>` : ""}`)}</li>`).join("")}</ul>
      <div class="help-places">${cardsOf(data, "helpPlaces").map((place, i) => `<article ${item("helpPlaces", i)}><h3>${tr(place.title)}</h3>${paragraphs(place.body)}${place.links?.length ? `<div class="step-links">${place.links.map((entry) => link(entry)).join("")}</div>` : ""}</article>`).join("")}</div>`,
  };
  const plain = (card) => {
    const picture = photo(card), drawn = !picture && drawings.includes(card.id);
    return `<div class="resource-art${drawn ? "" : " is-sheet"}">${picture || (drawn ? `<img src="/art/section-${card.id}.webp" alt="" loading="lazy" width="640" height="480">` : `<i>${cardIcon(card.icon)}</i>`)}</div>
      <div class="resource-text">${heading(card)}${tr(card.body) ? `<p>${tr(card.body)}</p>` : ""}${ownLinks(card)}</div>`;
  };

  return `<div class="resource-list">${cards.map((card, i) => {
    const own = Object.hasOwn(layouts, card.id);
    return `<section class="resource${own ? ` is-${card.id}` : ""}" id="${esc(card.id)}" aria-labelledby="${esc(card.id)}-title" data-builder-section="campus" ${item("resourceBoard", i)}>${oldNames(card.id, data.directory).map((name) => `<span id="${esc(name)}"></span>`).join("")}
      ${(own ? layouts[card.id] : plain)(card)}</section>`;
  }).join("")}</div>`;
}
