import { layoutFor, pageUrl } from "./layout.js";

export const homeName = ["Home", "首页"];
export const siteName = "UFCSA";
export const searchTitleLimit = 100;
export const searchDescriptionLimit = 320;
const descriptions = {
  home: ["Explore cultural events, student programs, and resources from the University of Florida Chinese Student Association in Gainesville.", "了解佛罗里达大学中国学生会在盖恩斯维尔举办的文化活动、学生项目和校园资源。"],
  about: ["Meet the University of Florida Chinese Student Association and learn how we bring Gators together through Chinese culture and campus life.", "认识佛罗里达大学中国学生会，了解我们如何通过中华文化和校园活动联结佛大学生。"],
  events: ["Explore UFCSA's Spring Festival Gala, Mid-Autumn Festival, and other cultural events at the University of Florida.", "探索佛罗里达大学中国学生会的春节晚会、中秋活动及其他文化活动。"],
  resources: ["Find University of Florida campus resources, peer mentorship, career opportunities, and student activities through UFCSA.", "通过佛罗里达大学中国学生会查找校园资源、朋辈导师、职业机会和学生活动。"],
  sponsor: ["Learn how to sponsor UFCSA and support Chinese cultural events and student programs at the University of Florida.", "了解如何赞助佛罗里达大学中国学生会，支持中华文化活动和学生项目。"],
  contact: ["Contact UFCSA about joining, volunteering, upcoming events, or partnering with the University of Florida Chinese Student Association.", "联系佛罗里达大学中国学生会，了解入会、志愿服务、活动及合作。"],
  forum: ["Explore the UFCSA community forum for University of Florida student conversations, questions, and shared resources.", "浏览佛罗里达大学中国学生会论坛，参与校园交流、提问并分享资源。"],
};

export function publicRoute(pathname) {
  const match = /^\/(?:(en|zh)(?:\/|$))?(?:page\/)?([a-z0-9-]+)?\/?$/.exec(pathname);
  return match ? { language: match[1] || "en", slug: match[2] } : null;
}

export function findPage(data, slug) {
  return slug ? layoutFor(data).pages.find((page) => page.slug === slug) : undefined;
}

export function searchSettings(data, page, lang) {
  const index = lang === "zh" ? 1 : 0;
  const settings = page || data.homePage;
  const name = (settings?.title || homeName)[index];
  const browserTitle = siteName + " | " + name;
  const defaultSearchTitle = page ? browserTitle : index
    ? "佛罗里达大学中国学生会 | UFCSA"
    : "UFCSA | University of Florida Chinese Student Association";
  return {
    name,
    browserTitle,
    title: settings?.search?.title?.[index]?.trim() || defaultSearchTitle,
    description: settings?.search?.description?.[index]?.trim() || descriptions[page?.slug || "home"][index],
    websiteName: data.homePage?.siteName?.trim() || siteName,
  };
}

export const canonicalPath = (lang, page) => !page && lang === "en" ? "/" : pageUrl(lang, page);
