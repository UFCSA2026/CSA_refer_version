import { bundledPhotos, homeSections, mediaId, partnerLimit, partnerTypes, sectionTemplates } from "./layout.js";
import { validEventStyle } from "./event-styles.js";
import { dreamLimit, galleryLimit, validCoverCrop, validDay, validTime, validInterval } from "./event-calendar.js";
import { aboutLimits, boardPositions } from "./organization-page.js";
import { resourceGroups } from "./resource-groups.js";
import { cardDefaults, cardLists, retiredTexts, siteTexts, validLink } from "./site-content.js";
import { socialIconNames } from "./student-resources.js";
import { searchDescriptionLimit, searchTitleLimit } from "./search-settings.js";

const isRecord = (value) => value && typeof value === "object" && !Array.isArray(value);
const text = (value) => typeof value === "string" && value.length <= 4000;
const pair = (value, required = true) => Array.isArray(value) && value.length === 2 &&
  value.every((part) => text(part) && (!required || part.trim()));
const slug = (value) => typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 48;
const bool = (value) => typeof value === "boolean";

function https(value, optional = false) {
  if (optional && value === "") return true;
  if (!text(value)) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function image(value, optional = true) {
  return bundledPhotos.includes(value) || Boolean(mediaId(value)) || https(value, optional);
}

// While problemAt runs, each check that fails notes where, from the inside out,
// so the editor can name the exact item and field instead of a general message.
let trail = null;
const note = (step) => {
  trail?.push(step);
  return false;
};

function fields(value, shape, optional = {}) {
  if (!isRecord(value)) return note({ reason: "type" });
  const extra = Object.keys(value).find((key) => !Object.hasOwn(shape, key) && !Object.hasOwn(optional, key));
  if (extra !== undefined) return note({ key: extra, reason: "unknown" });
  for (const [key, check] of Object.entries(shape)) {
    if (!Object.hasOwn(value, key)) return note({ key, reason: "missing" });
    if (!check(value[key])) return note({ key });
  }
  for (const [key, check] of Object.entries(optional))
    if (Object.hasOwn(value, key) && !check(value[key])) return note({ key });
  return true;
}

const optionalPair = (value) => pair(value, false);
const shortPair = (limit) => (value) => optionalPair(value) && value.every((part) => part.length <= limit);
const search = (value) => fields(value, {}, {
  title: shortPair(searchTitleLimit), description: shortPair(searchDescriptionLimit),
  indexed: bool, image, alt: optionalPair,
});
const homePage = (value) => fields(value, { title: pair }, {
  search,
  siteName: (name) => typeof name === "string" && name.length <= 70,
});
const optionalLink = (value) => https(value, true);
const noBlank = (value) => text(value) && value.trim() !== "";
function arrayOf(value, max, check) {
  if (!Array.isArray(value)) return note({ reason: "type" });
  if (value.length > max) return note({ reason: "too-many", max });
  const index = value.findIndex((item) => !check(item));
  return index < 0 || note({ key: index });
}
const photo = { image, alt: optionalPair };
const feature = (value) => fields(value, { title: pair, body: pair }, photo);
const directoryItem = (value) => fields(value, { title: pair, body: optionalPair, link: validLink }, {
  ...photo, group: (key) => typeof key === "string" && Object.hasOwn(resourceGroups, key),
});
const sponsor = value => fields(value, {
  title: pair, body: optionalPair, image: source => image(source, false), alt: optionalPair, link: optionalLink,
});
const partner = value => fields(value, {
  // The logo is optional: without one the partner's name is shown in its box.
  title: pair, body: optionalPair, image: source => image(source, true), alt: optionalPair,
  link: optionalLink, social: optionalLink, annual: bool, more: bool,
}, {
  contact: (value) => typeof value === "string" && value.length <= 200,
  address: (value) => typeof value === "string" && value.length <= 300,
  background: (value) => value === "white" || value === "black",
  types: (value) => Array.isArray(value) && value.length <= partnerTypes.length && new Set(value).size === value.length &&
    value.every((type) => partnerTypes.some(([key]) => key === type)),
});
const sponsors = value => fields(value, {}, {
  partners: items => arrayOf(items, partnerLimit, partner),
  // Sites saved before the single partner list.
  platinum: items => arrayOf(items, 60, sponsor),
  more: items => arrayOf(items, 60, sponsor),
  hidden: bool, platinumTitle: pair, moreTitle: pair, action: pair, contact: pair,
  visibility: pair, community: pair, events: pair,
  email: email => email === "" || (text(email) && /^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(email)),
});
const line = (max) => (value) => typeof value === "string" && value.length <= max;
const account = (value) => fields(value, { icon: (name) => Object.hasOwn(socialIconNames, name), name: line(80), link: optionalLink });
const aboutItems = (list) => (items) => arrayOf(items, aboutLimits[list], (value) => fields(value, { title: pair, body: optionalPair, ...photo },
  list === "clubs" ? { photos: (photos) => arrayOf(photos, aboutLimits.clubPhotos, (entry) => fields(entry, photo)), socials: (socials) => arrayOf(socials, aboutLimits.clubSocials, account) }
    : { when: optionalPair, details: optionalPair, link: optionalLink }));
const aboutPage = (value) => fields(value, {
  title: pair, ...photo,
  milestones: (items) => arrayOf(items, aboutLimits.milestones, (entry) => fields(entry, { year: line(20), body: optionalPair })),
  storyTitle: pair, story: optionalPair, quote: optionalPair,
  boardTitle: pair,
  board: (items) => arrayOf(items, aboutLimits.board, (entry) => fields(entry, { title: pair, name: line(100), ...photo }, { position: (key) => Object.hasOwn(boardPositions, key) })),
  departmentsTitle: pair,
  departments: (items) => arrayOf(items, aboutLimits.departments, (entry) => fields(entry, { title: pair, body: optionalPair }, { ...photo, details: optionalPair })),
  clubsTitle: pair, clubsBody: optionalPair, clubs: aboutItems("clubs"),
  eventsTitle: pair, eventsBody: optionalPair,
  majorTitle: pair, major: aboutItems("major"), otherTitle: pair, other: aboutItems("other"),
}, { lead: optionalPair, clubsAction: pair, joinAction: pair, joinLink: optionalLink });
const eventFields = { title: pair, body: optionalPair, date: optionalPair, image, link: optionalLink };
const event = (value) => fields(value, eventFields, { alt: optionalPair });
const resource = (value) => fields(value, { title: pair, body: optionalPair, link: validLink });
const galleryPhoto = (value) => fields(value, { image: (source) => image(source, false), alt: optionalPair, caption: optionalPair });
const uuid = value => typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
const calendarEvent = (value) => fields(value, {
  day: validDay, title: pair, details: optionalPair, body: optionalPair, link: optionalLink,
  photos: (photos) => arrayOf(photos, 40, galleryPhoto),
}, { style: validEventStyle, coverCrop: validCoverCrop, poster: value => fields(value, { image: source => image(source, true), alt: optionalPair, caption: optionalPair }), wheelPhoto: value => fields(value, { image: source => image(source, true), alt: optionalPair, caption: optionalPair }), eventKey: uuid, mediaFolder: uuid, folderOnly: bool, hidden: bool, linkLabel: optionalPair, deadline: optionalPair, start: validTime, end: value => value === "" || validTime(value) });
const dreamKey = (value) => typeof value === "string" && /^[a-z0-9-]{3,40}$/.test(value);
const calendar = (value) => fields(value, {
  hidden: bool, items: (items) => arrayOf(items, 60, calendarEvent),
}, {
  calendarTitle: pair, upcomingTitle: pair, galleryTitle: pair, lanternTitle: pair, dreamTitle: pair, dreamIntro: optionalPair, upcomingEmpty: pair, galleryEmpty: pair,
  showUpcoming: bool, showGallery: bool, showDreams: bool, autoplay: bool, compact: bool, seconds: validInterval,
  dreams: (items) => arrayOf(items, dreamLimit, (value) => fields(value, { key: dreamKey, title: pair, body: optionalPair }, { ...photo, style: validEventStyle })) &&
    (new Set(items.map(({ key }) => key)).size === items.length || note({ reason: "duplicate" })),
  gallery: (list) => Array.isArray(list) && list.length <= galleryLimit && list.every(uuid) && new Set(list).size === list.length,
});

// Cards, buttons and labels changed from the wording they come with.
const cardLink = (value) => fields(value, { title: pair, link: validLink });
function cardList(key, { fields: has, max, fixed, ids, old = [] }) {
  const count = fixed && cardDefaults({}, key).length;
  const shape = { title: pair };
  if (has.places) shape.places = (items) => arrayOf(items, has.places, (entry) => fields(entry, { title: pair, body: optionalPair, link: validLink }));
  if (has.icon) shape.icon = (name) => Object.hasOwn(has.icon, name);
  if (has.link) shape.link = validLink;
  if (has.links) shape.links = (links) => arrayOf(links, has.links, cardLink);
  if (ids) shape.id = (id) => typeof id === "string" && /^[a-z0-9-]{1,40}$/.test(id);
  // The pictures these cards come with aren't in the media library.
  if (has.image) shape.image = (value) => image(value) || cardDefaults({}, key).some((item) => item.image === value);
  const more = { ...(has.points && { points: (items) => arrayOf(items, has.points, (entry) => fields(entry, { title: pair, body: optionalPair })) }),
    ...(has.photos && { photos: (items) => arrayOf(items, has.photos, (entry) => fields(entry, photo)) }), ...(has.prize && { prize: optionalPair }),
    ...(has.body && { body: optionalPair }), ...(has.action && { action: optionalPair }), ...(has.image && { alt: optionalPair }), ...Object.fromEntries(old.map((name) => [name, name === "image" ? image : optionalPair])) };
  return (items) => arrayOf(items, count || max, (item) => fields(item, shape, more)) &&
    (!fixed || items.length === count || note({ reason: "type" })) && (!ids || unique(items, "id"));
}
const cards = (value) => fields(value, {}, Object.fromEntries(Object.entries(cardLists).map(([key, list]) => [key, cardList(key, list)])));
const texts = (value) => fields(value, {}, Object.fromEntries([...Object.keys(siteTexts), ...retiredTexts].map((key) => [key, optionalPair])));

function section(value, home) {
  if (!isRecord(value)) return false;
  if (value.type === "builtin") {
    const customTitle = ["events", "directory", "involve"].includes(value.id) ? { title: pair } : {};
    if (value.id === "directory") customTitle.suborgs = directoryItem;
    if (value.id === "partners") customTitle.counts = values => Array.isArray(values) && values.length === 3 &&
      values.every(n => Number.isSafeInteger(n) && n >= 0 && n <= 99999);
    return home && fields(value, {
      id: (id) => Object.hasOwn(homeSections, id),
      type: (type) => type === "builtin",
      hidden: bool,
    }, customTitle);
  }

  const base = {
    id: (id) => typeof id === "string" && /^s-[a-f0-9]{8}$/.test(id),
    type: (type) => Object.hasOwn(sectionTemplates, type),
    hidden: bool,
    title: pair,
    body: optionalPair,
  };
  switch (value.type) {
    case "story": return fields(value, { ...base, ...photo, link: validLink, linkLabel: optionalPair });
    case "events": return fields(value, { ...base, items: (items) => arrayOf(items, 60, event) });
    case "gallery": return fields(value, { ...base, items: (items) => arrayOf(items, 40, galleryPhoto) });
    case "resources": return fields(value, { ...base, items: (items) => arrayOf(items, 60, resource) });
    default: return false;
  }
}

function unique(values, key) {
  return new Set(values.map((value) => value[key])).size === values.length || note({ reason: "duplicate", field: key });
}

function layout(value) {
  const page = (item) => fields(item, {
    id: (id) => typeof id === "string" && /^p-[a-f0-9]{8}$/.test(id),
    slug,
    title: pair,
    nav: bool,
    sections: (sections) => arrayOf(sections, 24, (block) => section(block, false)) && unique(sections, "id"),
  }, { search, banner: (value) => fields(value, {}, photo), ...(item?.slug === "events" && { calendar }) });
  return fields(value, {
    home: (blocks) => arrayOf(blocks, 32, (block) => section(block, true)) && unique(blocks, "id") &&
      // Sites saved before the Get involved section don't have it yet; layoutFor adds it.
      Object.keys(homeSections).every((id) => id === "involve" || blocks.some((block) => block.id === id && block.type === "builtin") ||
        note({ reason: "missing-section", section: id })),
    pages: (pages) => arrayOf(pages, 24, page) && unique(pages, "id") && unique(pages, "slug"),
  });
}

export function valid(data) {
  return fields(data, {
    hero: feature,
    events: (entries) => arrayOf(entries, 60, event),
    about: feature,
    join: feature,
    partners: feature,
    email: (value) => noBlank(value) && /^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(value),
    instagram: https,
    directory: (value) => isRecord(value) && Object.keys(value).length <= 80 &&
      Object.entries(value).every(([id, entry]) => slug(id) && directoryItem(entry)),
  }, { layout, homePage, sponsors, aboutPage, cards, texts, rednote: optionalLink, links: https });
}

// Where data fails validation, or null when it is valid. The path runs from the top,
// such as ["sponsors", "partners", 3, "title"]; the last step may carry a reason.
export function problemAt(data, check = valid) {
  trail = [];
  try {
    if (check(data)) return null;
    const steps = trail.reverse();
    return { path: steps.filter((step) => step.key !== undefined).map((step) => step.key),
      ...steps.findLast((step) => step.reason) };
  } finally {
    trail = null;
  }
}
// One partner on its own, for marking cards in the Partners list.
export const partnerProblem = (item) => problemAt(item, partner);
