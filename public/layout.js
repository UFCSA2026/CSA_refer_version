import { defaultCalendar, newEventTitle, orientationPoster } from "./event-calendar.js";

export const homeSections = {
  hero: ["Hero", "首页横幅"],
  events: ["Signature Events", "特色活动"],
  directory: ["Programs & Resources", "项目和资源"],
  about: ["About Us", "关于我们"],
  partners: ["Sponsors", "合作赞助"],
  join: ["Join Us", "加入我们"],
  involve: ["Get involved", "参与进来"],
};

// Layouts saved before the Get involved section kept Partner with us below Join our
// community. Move it up once and add the new section; later saves keep their own order.
function upgradeHome(home) {
  if (home.some((block) => block.id === "involve") || home.length >= 32) return home;
  const next = [...home];
  const at = (id) => next.findIndex((block) => block.id === id);
  if (at("partners") > at("join") && at("join") >= 0) next.splice(at("join"), 0, next.splice(at("partners"), 1)[0]);
  next.splice(at("join") >= 0 ? at("join") + 1 : next.length, 0, { id: "involve", type: "builtin", hidden: false });
  return next;
}

export const sectionTemplates = {
  story: { name: ["Text & image", "图文介绍"], hint: ["Tell a story or make an announcement.", "介绍故事或发布公告。"] },
  events: { name: ["Event cards", "活动卡片"], hint: ["Add events with photos, details, and links.", "添加活动照片、详情和链接。"] },
  gallery: { name: ["Photo gallery", "照片集"], hint: ["Arrange images with optional captions.", "排列照片并添加说明。"] },
  resources: { name: ["Resources", "资源列表"], hint: ["Organize links to forms, documents, or pages.", "整理表单、文档或页面链接。"] },
};

export const bundledPhotos = ["/campus.jpg", "/board-games.svg", "/a-cappella.svg", "/1.jpg", "/2.jpg", "/3.jpg", "/auia.png", "/costogram.svg", "/haima.svg", "/signature-esports.svg", "/signature-singers.svg", orientationPoster, ...["campus", "fair", "reunion", "swamp", "night-fair", "pavilion"].map((name) => `/art/card-${name}.webp`)];
export const mediaId = (value) =>
  typeof value === "string" ? /^\/media\/([0-9a-f]{32})$/.exec(value)?.[1] : undefined;

export function mediaReferences(data) {
  const found = new Set();
  function visit(object) {
    if (!object || typeof object !== "object") return;
    for (const [key, value] of Object.entries(object)) {
      if (key === "image") {
        const id = mediaId(value);
        if (id) found.add(id);
      } else {
        visit(value);
      }
    }
  }
  visit(data);
  return found;
}

export const videoSizeLimit = 90_000_000;
export const mediaSizeLimit = 1_500_000;
export const handbookLimit = 30_000_000;
// Questions students send from the first-week guide, and their answers.
export const questionLimits = { shortest: 4, question: 600, answer: 2000 };
export const siteSizeLimit = 350_000;

// Keep stable IDs for drafts, previews and existing publications without a layout.
export const sitePages = [
  ["about", "About", "关于我们", "about"],
  ["events", "Events", "活动", "events"],
  ["resources", "Resources", "资源", "directory"],
  ["sponsor", "Partners", "合作伙伴", "partners"],
  ["contact", "Contact", "联系我们", "join"],
  ["forum", "Student Hub", "学生中心"],
];

// The menu and footer links, in order. Contact stays reachable from links on the site.
export const menuPages = (layout) => ["about", "events", "forum", "resources", "sponsor"]
  .map((slug) => layout.pages.find((page) => page.slug === slug));

// Names these pages had before. A saved name that was never changed gets the new one.
const earlierTitles = { sponsor: [["Sponsor", "赞助"]], forum: [["Forum", "论坛"], ["Student Hub", "学生之家"]] };
const pageTitle = (slug, saved, names) =>
  !saved || earlierTitles[slug]?.some((title) => title.every((name, i) => saved[i] === name)) ? names : saved;

export const sharedSection = (slug) => sitePages.find(([key]) => key === slug)?.[3];

export function layoutFor(data) {
  return {
    home: data.layout?.home ? upgradeHome(data.layout.home) : Object.keys(homeSections).map((id) => ({ id, type: "builtin", hidden: false })),
    pages: sitePages.map(([slug, en, zh], i) => {
      const saved = data.layout?.pages.find((page) => page.slug === slug);
      return { id: "p-" + String(i + 1).padStart(8, "0"), slug, nav: true,
        title: pageTitle(slug, saved?.title, [en, zh]), sections: saved?.sections ?? [],
        ...(slug === "events" && { calendar: saved?.calendar ?? defaultCalendar() }),
        ...(saved?.search && { search: saved.search }),
        // The photo behind the title. About and Partners keep theirs with their own content.
        ...(saved?.banner && { banner: saved.banner }) };
    }),
  };
}

export const blockId = (prefix) => prefix + "-" + crypto.randomUUID().slice(0, 8);

export function newItem(type) {
  switch (type) {
    case "events": return { title: [...newEventTitle], body: ["", ""], date: ["", ""], image: "", alt: ["", ""], link: "" };
    case "calendar": return { eventKey: crypto.randomUUID(), title: [...newEventTitle], body: ["", ""], day: "", start: "", end: "", details: ["", ""], link: "", linkLabel: ["", ""], deadline: ["", ""], poster: { image: "", alt: ["", ""], caption: ["", ""] }, photos: [] };
    case "dream": return { key: crypto.randomUUID(), title: ["New idea", "新点子"], body: ["", ""], image: "", alt: ["", ""] };
    case "gallery": return { image: "", alt: ["", ""], caption: ["", ""] };
    case "sponsor": return { title: ["", ""], body: ["", ""], image: "", alt: ["", ""], link: "" };
    case "resources": return { title: ["New resource", "新资源"], body: ["", ""], link: "" };
  }
}

export function newSection(type) {
  const block = { id: blockId("s"), type, hidden: false, title: [...sectionTemplates[type].name], body: ["", ""] };
  if (type === "story") return { ...block, image: "", alt: ["", ""], link: "", linkLabel: ["", ""] };
  return { ...block, items: [] };
}

export function pageUrl(lang, page) {
  return `/${lang}${page ? "/" + page.slug : ""}`;
}

export const previewChannel = "ufcsa-site-preview";

export function rednoteUrl(data) {
  return data.rednote || "https://xhslink.com/m/ADQYRMaSw54";
}

// About still supplies its own page. Its original slot stays in saved layouts.
// Home has no About section, and Join our community always follows the Partner with us button.
export function homeBlocks(blocks) {
  const shown = blocks.filter((block) => block.id !== "about" && block.id !== "join");
  const join = blocks.find((block) => block.id === "join");
  if (join) shown.splice(shown.findIndex((block) => block.id === "partners") + 1 || shown.length, 0, join);
  return shown;
}
export const sponsorDefaults = {
  platinumTitle: ["Annual Partners", "年度合作伙伴"],
  moreTitle: ["More Partners", "更多合作伙伴"],
  action: ["Become a sponsor", "成为赞助商"],
  contact: ["Tell us about your organization and how you’d like to support UFCSA.",
    "欢迎介绍您的机构和希望支持佛大学生会的方式。"],
};
// The page now has a message form, so the former default, which asked for an email, isn't shown.
export const partnerContact = ({ contact }) => contact?.[0]?.includes("Email us to discuss partnership opportunities.")
  && contact[1] === "欢迎介绍您的机构和希望支持佛大学生会的方式。请发邮件与我们洽谈合作。" ? sponsorDefaults.contact : contact;
// Seed only sites with no saved sponsor settings. An intentionally empty list stays empty.
export const newSponsors = () => ({
  partners: [
    newPartner({
      title: ["AUIA Summer School", "AUIA 暑校"],
      image: "/auia.png", alt: ["AUIA International Credit Course", "AUIA 国际学分课程"], background: "black",
      body: ["AUIA offers summer courses for students interested in earning transferable college credit.",
        "AUIA 提供暑期国际学分课程，帮助学生了解课程选择与学分转换政策。"],
      link: "https://www.auiaschool.com/",
    }),
    newPartner({
      title: ["Costogram", "Costogram"],
      image: "/costogram.svg", alt: ["Costogram", "Costogram"],
      body: ["Thank you to Costogram for partnering with UFCSA.", "感谢 Costogram 对佛大中国学生会的支持。"],
    }),
    newPartner({
      title: ["Haima Classroom (海马课堂)", "海马课堂"],
      image: "/haima.svg", alt: ["Haima Classroom", "海马课堂"],
      body: ["Haima Classroom offers course tutoring and exam preparation for students studying abroad.",
        "海马课堂为留学生提供课程辅导和考试复习支持。"],
    }),
  ],
});

// Partners: one list. Each partner shows in Annual Partners (fixed), More Partners
// (scrolling), both, or neither (kept, but not shown on the website).
export const partnerLimit = 100;
export const newPartner = (values = {}) => ({
  title: ["", ""], body: ["", ""], image: "", alt: ["", ""], link: "", social: "", contact: "", address: "",
  background: "white", annual: true, more: false, ...values,
});
// Kinds of partner, ticked in the dashboard (any, several or none). They sort the
// dashboard list; the home page keeps showing partners by Annual and More rows.
export const partnerTypes = [
  ["sponsor", ["Sponsors", "赞助商"], ["Businesses that fund or sponsor UFCSA", "资助或赞助学生会的商家"]],
  ["organization", ["Organizations", "组织机构"], ["Student groups, schools and associations", "学生组织、学校与协会"]],
  ["local", ["Local Partners", "本地伙伴"], ["Gainesville shops and businesses", "盖恩斯维尔本地商家"]],
];
// Media library categories that hold files directly, as well as folders. The id is the
// category's folder, its address (#library/sponsors) and the start of its files' URLs.
export const mediaShelves = [
  ["past-events", ["Past Events", "往期活动"]],
  ["event-posters", ["Event Posters", "活动海报"]],
  ["event-misc", ["Event Misc", "活动杂项"]],
  ["post-covers", ["Post Covers", "文章封面"]],
  ["organizations", ["Organizations", "组织机构"]],
  ["sponsors", ["Sponsors", "赞助商"]],
  ["components", ["Components", "组件"]],
];
// Sorts the files of a folder: the library shows them this way and the event gallery plays them
// this way. `saved` holds the ids in the order someone dragged them to. Files added since come
// first, newest first, as they all do until a folder has an order.
export const mediaOrderLimit = 2000;
export function mediaSorter(saved = []) {
  const place = new Map(saved.map((id, index) => [id, index]));
  return (a, b) => (place.get(a.id) ?? -1) - (place.get(b.id) ?? -1) ||
    (b.created || 0) - (a.created || 0) || a.id.localeCompare(b.id);
}
// The colour behind a partner's logo: "white" or "black". The AUIA logo was always shown on dark.
export const partnerBackground = (item) =>
  item.background === "black" || (!item.background && item.image === "/auia.png") ? "black" : "white";
// A contact line becomes an email or phone link when it is one.
export function contactLink(value = "") {
  const text = value.trim();
  if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(text)) return "mailto:" + text;
  if (/^\+?[\d\s().-]{7,}$/.test(text)) return "tel:" + text.replace(/[^\d+]/g, "");
  return "";
}
// The website doesn't link to GatorConnect. Sites saved with such links lose them when they load.
export function gatorConnect(value) {
  if (typeof value !== "string" || !/gatorconnect/i.test(value)) return false;
  try { return /(^|\.)gatorconnect\./i.test(new URL(value.trim()).hostname); } catch { return false; }
}
export function withoutGatorConnect(data) {
  if (!/gatorconnect/i.test(JSON.stringify(data))) return data;
  return JSON.parse(JSON.stringify(data), (_, value) => gatorConnect(value) ? "" : value);
}
export const mapLink = (address) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address.trim());
// Sites saved before the single list kept two lists, platinum and more.
export function partnerList(sponsors) {
  if (Array.isArray(sponsors?.partners)) return sponsors.partners;
  return [
    ...(sponsors?.platinum || []).map((item) => newPartner({ ...item, annual: true, more: false })),
    ...(sponsors?.more || []).map((item) => newPartner({ ...item, annual: false, more: true })),
  ];
}
// Moves a saved older layout onto the single list, in place.
export function upgradeSponsors(sponsors) {
  if (!Array.isArray(sponsors.partners)) sponsors.partners = partnerList(sponsors);
  delete sponsors.platinum;
  delete sponsors.more;
  // The old default heading becomes the new one; a custom heading stays.
  if (sponsors.platinumTitle?.[0] === "Platinum Sponsors" && sponsors.platinumTitle?.[1] === "白金赞助商") delete sponsors.platinumTitle;
  return sponsors;
}
// The heading over the fixed row. Older saves may still hold the former default.
export const annualTitle = (sponsors) =>
  sponsors.platinumTitle?.[0] === "Platinum Sponsors" && sponsors.platinumTitle?.[1] === "白金赞助商"
    ? sponsorDefaults.platinumTitle : sponsors.platinumTitle || sponsorDefaults.platinumTitle;

// A friendly name for a social media link, from its address.
const socialSites = [
  [/(^|\.)instagram\.com$/, "Instagram", "Instagram"],
  [/(^|\.)(xiaohongshu\.com|xhslink\.com)$/, "RedNote", "小红书"],
  [/(^|\.)(weixin\.qq\.com|wechat\.com)$/, "WeChat", "微信"],
  [/(^|\.)linkedin\.com$/, "LinkedIn", "LinkedIn"],
  [/(^|\.)(facebook\.com|fb\.com)$/, "Facebook", "Facebook"],
  [/(^|\.)(x\.com|twitter\.com)$/, "X", "X"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube", "YouTube"],
  [/(^|\.)tiktok\.com$/, "TikTok", "TikTok"],
  [/(^|\.)douyin\.com$/, "Douyin", "抖音"],
  [/(^|\.)(bilibili\.com|b23\.tv)$/, "Bilibili", "哔哩哔哩"],
  [/(^|\.)weibo\.(com|cn)$/, "Weibo", "微博"],
];
export function socialName(url) {
  let host = "";
  try { host = new URL(url).hostname.toLowerCase(); } catch {}
  const match = socialSites.find(([pattern]) => pattern.test(host));
  return match ? [match[1], match[2]] : ["Social media", "社交媒体"];
}

export const partnerStats = [
  // The words for these are in site-content.js.
  { value: 1500, text: "statStudents" }, { value: 15, text: "statFollowers" }, { value: 30, text: "statTeam" },
];

// The "Partner with us" form on the home page. The server checks against the same lists.
export const partnerInquiries = [
  ["event", ["Event", "活动合作"]],
  ["social", ["Social media ad", "社交媒体广告"]],
  ["fundraiser", ["Fundraiser", "筹款活动"]],
  ["sponsorship", ["Sponsorship", "赞助"]],
  ["discount", ["Student discount", "学生优惠"]],
  ["other", ["Other", "其他"]],
];
export const partnerMessageLimits = { name: 100, organization: 150, email: 200, message: 3000 };
