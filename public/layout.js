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

export function layoutFor(data) {
  return data.layout ?? {
    home: Object.keys(homeSections).map((id) => ({ id, type: "builtin", hidden: false })),
    pages: [],
  };
}

export const blockId = (prefix) => prefix + "-" + crypto.randomUUID().slice(0, 8);
export const slugify = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48).replace(/-$/, "");

export function newItem(type) {
  switch (type) {
    case "events": return { title: ["New event", "新活动"], body: ["", ""], date: ["", ""], image: "", alt: ["", ""], link: "" };
    case "gallery": return { image: "", alt: ["", ""], caption: ["", ""] };
    case "resources": return { title: ["New resource", "新资源"], body: ["", ""], link: "" };
  }
}

export function newSection(type) {
  const block = { id: blockId("s"), type, hidden: false, title: [...sectionTemplates[type].name], body: ["", ""] };
  if (type === "story") return { ...block, image: "", alt: ["", ""], link: "", linkLabel: ["", ""] };
  return { ...block, items: [] };
}

export function pageUrl(lang, page) {
  return `/${lang}${page ? "/page/" + page.slug : ""}`;
}

export const previewChannel = "ufcsa-site-preview";
