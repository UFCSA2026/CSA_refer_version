import { layoutFor, pageUrl } from "./layout.js";

export const homeName = ["Home", "首页"];
export const siteName = "UFCSA";
export const searchTitleLimit = 100;
export const searchDescriptionLimit = 320;
const descriptions = {
  home: ["Explore cultural events, student programs, and resources from UFCSA, the University of Florida Chinese Student Association in Gainesville.", "了解佛罗里达大学中国学生会在盖恩斯维尔举办的文化活动、学生项目和校园资源。"],
  about: ["Meet the University of Florida Chinese Student Association and learn how we bring Gators together through Chinese culture and campus life.", "认识佛罗里达大学中国学生会，了解我们如何通过中华文化和校园活动联结佛大学生。"],
  events: ["Explore UFCSA's Spring Festival Gala, Mid-Autumn Festival, and other cultural events at the University of Florida.", "探索佛罗里达大学中国学生会的春节晚会、中秋活动及其他文化活动。"],
  resources: ["Find University of Florida campus resources, peer mentorship, career opportunities, and student activities through UFCSA.", "通过佛罗里达大学中国学生会查找校园资源、朋辈导师、职业机会和学生活动。"],
  sponsor: ["Learn how to sponsor UFCSA and support Chinese cultural events and student programs at the University of Florida.", "了解如何赞助佛罗里达大学中国学生会，支持中华文化活动和学生项目。"],
  contact: ["Contact UFCSA about joining, volunteering, upcoming events, or partnering with the University of Florida Chinese Student Association.", "联系佛罗里达大学中国学生会，了解入会、志愿服务、活动及合作。"],
  forum: ["Explore the UFCSA Student Hub and its anonymous forum for University of Florida student conversations, questions, and shared resources.", "走进佛罗里达大学中国学生会学生中心和匿名论坛，参与校园交流、提问并分享资源。"],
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
  const websiteName = data.homePage?.siteName?.trim() || siteName;
  const browserTitle = websiteName + " | " + name;
  const defaultSearchTitle = page ? browserTitle : index
    ? "佛罗里达大学中国学生会 | " + websiteName
    : websiteName + " | University of Florida Chinese Student Association";
  return {
    name,
    browserTitle,
    title: settings?.search?.title?.[index]?.trim() || defaultSearchTitle,
    description: settings?.search?.description?.[index]?.trim() || descriptions[page?.slug || "home"][index],
    websiteName,
    indexed: settings?.search?.indexed !== false,
  };
}

export const canonicalPath = (lang, page) => !page && lang === "en" ? "/" : pageUrl(lang, page);

// Keep document navigation and same-page navigation in sync.
export function searchHead(data, page, lang, origin) {
  const meta = searchSettings(data, page, lang);
  const absolute = (path) => new URL(path, origin).href;
  const en = absolute(canonicalPath("en", page));
  const zh = absolute(canonicalPath("zh", page));
  const canonical = lang === "zh" ? zh : en;
  const image = (page || data.homePage)?.search;
  const share = image?.image ? image : data.hero;
  const organization = {
    "@type": "Organization",
    name: "University of Florida Chinese Student Association",
    alternateName: ["UFCSA", "佛罗里达大学中国学生会"],
    url: absolute("/"),
    logo: absolute("/csa.svg"),
  };
  const website = page ? null : {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: meta.websiteName,
    alternateName: meta.websiteName === siteName ? organization.name : siteName,
    url: organization.url,
    publisher: organization,
    inLanguage: ["en", "zh-Hans"],
  };
  return {
    ...meta, canonical, website,
    alternates: { en, "zh-Hans": zh, "x-default": en },
    properties: {
      "og:type": "website",
      "og:site_name": meta.websiteName,
      "og:title": meta.title,
      "og:description": meta.description,
      "og:url": canonical,
      "og:image": absolute(share.image || "/campus.jpg"),
      "og:image:alt": share.alt?.[lang === "zh" ? 1 : 0] || meta.title,
      "og:locale": lang === "zh" ? "zh_CN" : "en_US",
    },
  };
}
