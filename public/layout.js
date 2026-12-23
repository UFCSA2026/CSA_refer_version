import { defaultCalendar, newEventTitle, orientationPoster } from "./event-calendar.js";

export const homeSections = {
  hero: ["Hero", "首页横幅"],
  events: ["Signature Events", "特色活动"],
  directory: ["Programs & Resources", "项目和资源"],
  about: ["About Us", "关于我们"],
  join: ["Join Us", "加入我们"],
  partners: ["Sponsors", "合作赞助"],
};

export const sectionTemplates = {
  story: { name: ["Text & image", "图文介绍"], hint: ["Tell a story or make an announcement.", "介绍故事或发布公告。"] },
  events: { name: ["Event cards", "活动卡片"], hint: ["Add events with photos, details, and links.", "添加活动照片、详情和链接。"] },
  gallery: { name: ["Photo gallery", "照片集"], hint: ["Arrange images with optional captions.", "排列照片并添加说明。"] },
  resources: { name: ["Resources", "资源列表"], hint: ["Organize links to forms, documents, or pages.", "整理表单、文档或页面链接。"] },
};

export const bundledPhotos = ["/campus.jpg", "/board-games.svg", "/a-cappella.svg", "/1.jpg", "/2.jpg", "/3.jpg", "/auia.png", "/costogram.svg", "/haima.svg", orientationPoster];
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
export const siteSizeLimit = 350_000;

// Keep stable IDs for drafts, previews and existing publications without a layout.
export const sitePages = [
  ["about", "About", "关于我们", "about"],
  ["events", "Events", "活动", "events"],
  ["resources", "Resources", "资源", "directory"],
  ["sponsor", "Sponsor", "赞助", "partners"],
  ["contact", "Contact", "联系我们", "join"],
  ["forum", "Forum", "论坛"],
];

export const sharedSection = (slug) => sitePages.find(([key]) => key === slug)?.[3];

export function layoutFor(data) {
  return {
    home: data.layout?.home ?? Object.keys(homeSections).map((id) => ({ id, type: "builtin", hidden: false })),
    pages: sitePages.map(([slug, en, zh], i) => {
      const saved = data.layout?.pages.find((page) => page.slug === slug);
      return { id: "p-" + String(i + 1).padStart(8, "0"), slug, nav: true,
        title: saved?.title ?? [en, zh], sections: saved?.sections ?? [],
        ...(slug === "events" && { calendar: saved?.calendar ?? defaultCalendar() }),
        ...(saved?.search && { search: saved.search }) };
    }),
  };
}

export const blockId = (prefix) => prefix + "-" + crypto.randomUUID().slice(0, 8);

export function newItem(type) {
  switch (type) {
    case "events": return { title: [...newEventTitle], body: ["", ""], date: ["", ""], image: "", alt: ["", ""], link: "" };
    case "calendar": return { eventKey: crypto.randomUUID(), title: [...newEventTitle], body: ["", ""], day: "", start: "", end: "", details: ["", ""], link: "", linkLabel: ["", ""], deadline: ["", ""], poster: { image: "", alt: ["", ""], caption: ["", ""] }, photos: [] };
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
export const homeBlocks = (blocks) => blocks.filter(block => block.id !== "about");
export const sponsorDefaults = {
  platinumTitle: ["Platinum Sponsors", "白金赞助商"],
  moreTitle: ["More Partners", "更多合作伙伴"],
  action: ["Become a sponsor", "成为赞助商"],
  visibility: ["Introduce your organization through event posters and bilingual updates.", "通过活动海报和中英文活动预告，让更多同学认识您的品牌。"],
  community: ["Meet new students at orientation and share resources for life in Gainesville.", "在迎新活动中认识新同学，分享盖恩斯维尔的生活资源。"],
  events: ["Support student performances with a venue, refreshments or equipment.", "为学生演出提供场地、茶点或设备，一起办好校园晚会。"],
  contact: ["Tell us about your organization and how you’d like to support UFCSA. Email us to discuss partnership opportunities.",
    "欢迎介绍您的机构和希望支持佛大学生会的方式。请发邮件与我们洽谈合作。"],
};
// Seed only sites with no saved sponsor settings. An intentionally empty list stays empty.
export const newSponsors = () => ({
  more: [],
  platinum: [
    {
      title: ["AUIA Summer School", "AUIA 暑校"],
      image: "/auia.png", alt: ["AUIA International Credit Course", "AUIA 国际学分课程"],
      body: ["AUIA offers summer courses for students interested in earning transferable college credit.",
        "AUIA 提供暑期国际学分课程，帮助学生了解课程选择与学分转换政策。"],
      link: "https://www.auiaschool.com/",
    },
    {
      title: ["Costogram", "Costogram"],
      image: "/costogram.svg", alt: ["Costogram", "Costogram"],
      body: ["Thank you to Costogram for partnering with UFCSA.", "感谢 Costogram 对佛大中国学生会的支持。"],
      link: "",
    },
    {
      title: ["Haima Classroom (海马课堂)", "海马课堂"],
      image: "/haima.svg", alt: ["Haima Classroom", "海马课堂"],
      body: ["Haima Classroom offers course tutoring and exam preparation for students studying abroad.",
        "海马课堂为留学生提供课程辅导和考试复习支持。"],
      link: "",
    },
  ],
});
export const partnerStats = [
  { value: 1500, label: ["Students served", "服务学生"] },
  { value: 15, label: ["Social media followers", "社交媒体关注者"], unit: "K" },
  { value: 30, label: ["Selected team members", "选拔入队的成员"] },
];
