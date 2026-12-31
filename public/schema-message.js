import { cardLists, siteTexts } from "./site-content.js";
import { homeSections, partnerList, sectionTemplates } from "./layout.js";

// Turns a problemAt result into a sentence that names the item and field to fix,
// such as: Partners → "Gator Print" (#7): Chinese name is empty.
const fieldNames = {
  title: ["name or title", "名称或标题"],
  body: ["description", "简介"],
  details: ["details", "详情"],
  when: ["time and place", "时间地点"],
  date: ["date text", "日期文字"],
  image: ["picture", "图片"],
  alt: ["picture description", "图片描述"],
  caption: ["caption", "图片说明"],
  link: ["website link", "网站链接"],
  social: ["social media link", "社交媒体链接"],
  instagram: ["Instagram link", "Instagram 链接"],
  rednote: ["RedNote link", "小红书链接"],
  links: ["link", "链接"],
  email: ["email", "邮箱"],
  contact: ["contact", "联系方式"],
  address: ["address", "地址"],
  background: ["box background", "背景颜色"],
  types: ["partner type", "合作伙伴类型"],
  annual: ["Annual Partners checkbox", "年度合作伙伴勾选"],
  more: ["More Partners checkbox", "更多合作伙伴勾选"],
  day: ["date", "日期"],
  start: ["start time", "开始时间"],
  end: ["end time", "结束时间"],
  icon: ["icon", "图标"],
  style: ["event design", "活动样式"],
  dreamTitle: ["Dream Events heading", "梦想活动标题"],
  slug: ["web address", "网址"],
  linkLabel: ["link text", "链接文字"],
  deadline: ["deadline", "截止日期"],
  seconds: ["slide interval", "轮播间隔"],
  platinumTitle: ["Annual Partners heading", "年度合作伙伴标题"],
  moreTitle: ["More Partners heading", "更多合作伙伴标题"],
  action: ["button text", "按钮文字"],
  visibility: ["Brand visibility text", "品牌曝光文字"],
  community: ["Student outreach text", "学生推广文字"],
  events: ["Event support text", "活动支持文字"],
  name: ["name", "姓名"],
  year: ["year", "年份"],
  storyTitle: ["Our story heading", "学联故事标题"],
  boardTitle: ["board heading", "理事会标题"],
  departmentsTitle: ["departments heading", "部门标题"],
  clubsTitle: ["clubs heading", "社团标题"],
  clubsAction: ["clubs button text", "社团按钮文字"],
  joinAction: ["join button text", "加入按钮文字"],
  joinLink: ["join button link", "加入按钮链接"],
  eventsTitle: ["events heading", "活动标题"],
  majorTitle: ["signature events heading", "年度大型活动标题"],
  otherTitle: ["other events heading", "其他活动标题"],
  siteName: ["site name", "网站名称"],
  description: ["search description", "搜索描述"],
};
const linkFields = new Set(["link", "social", "instagram", "rednote", "links"]);

export function describeProblem(data, problem, lang = "en") {
  if (!problem) return "";
  const zh = lang === "zh";
  const t = (en, cn) => (zh ? cn : en);
  const pick = (pair) => (Array.isArray(pair) ? pair[+zh] || pair[+!zh] || "" : "");
  const quote = (text) => (text ? t(`“${text}”`, `“${text}”`) : "");
  const place = [];
  let node = data;
  let parent = null;
  const path = problem.path;
  let i = 0;
  const step = () => {
    parent = node;
    node = node?.[path[i]];
    return path[i++];
  };
  // Name each level the editor shows, so the place reads like the menus.
  while (i < path.length) {
    const key = path[i];
    if (key === "sponsors" && path[i + 1] === "partners" && typeof path[i + 2] === "number") {
      step(); step();
      const index = step();
      const list = partnerList(data.sponsors);
      place.push(t("Partners", "合作伙伴") + " → " + quote(pick(node?.title)) + ` (#${index + 1}${t(` of ${list.length}`, `/${list.length}`)})`);
    } else if (key === "aboutPage") {
      step();
      place.push(t("About page", "关于我们页面"));
      if (typeof path[i + 1] === "number") {
        const lists = { milestones: ["Milestones", "大事记"], board: ["Board", "理事会"], departments: ["Departments", "部门"],
          clubs: ["Clubs", "社团"], major: ["Signature events", "年度大型活动"], other: ["Other events", "其他活动"] };
        const list = step();
        const index = step();
        place.push(pick(lists[list]) + ` #${index + 1} ` + quote(pick(node?.title)));
      }
    } else if (key === "cards") {
      step();
      const list = cardLists[path[i]];
      if (list) { step(); place.push(pick(list.name)); }
      if (typeof path[i] === "number") {
        const index = step();
        place.push(pick(list.item) + ` #${index + 1} ` + quote(pick(node?.title)));
      }
    } else if (key === "texts") {
      step();
      place.push(t("Buttons & labels", "按钮与标签") + (siteTexts[path[i]] ? " → " + pick(siteTexts[path[i]][1]) : ""));
    } else if (key === "sponsors") {
      step();
      place.push(t("Sponsors & partners", "合作伙伴"));
    } else if (key === "layout" && path[i + 1] === "pages" && typeof path[i + 2] === "number") {
      step(); step(); step();
      place.push(t("Page ", "页面 ") + quote(pick(node?.title) || node?.slug));
    } else if (key === "layout" && path[i + 1] === "home" && typeof path[i + 2] === "number") {
      step(); step(); step();
      const name = node?.type === "builtin" ? pick(homeSections[node.id]) : pick(node?.title) || pick(sectionTemplates[node?.type]?.name);
      place.push(t("Home → section ", "首页 → 版块 ") + quote(name));
    } else if (key === "sections" && typeof path[i + 1] === "number") {
      step(); step();
      place.push(t("section ", "版块 ") + quote(pick(node?.title) || pick(sectionTemplates[node?.type]?.name)));
    } else if (key === "calendar" && path[i + 1] === "items" && typeof path[i + 2] === "number") {
      step(); step(); step();
      place.push(t("Event calendar → ", "活动日历 → ") + quote(pick(node?.title) || t("Untitled event", "未命名活动")) + (node?.day ? ` (${node.day})` : ""));
    } else if (key === "calendar" && path[i + 1] === "dreams" && typeof path[i + 2] === "number") {
      step(); step(); step();
      place.push(t("Dream Events → ", "梦想活动 → ") + quote(pick(node?.title)));
    } else if (key === "calendar") {
      step();
      place.push(t("Event calendar", "活动日历"));
    } else if ((key === "photos" || key === "items") && typeof path[i + 1] === "number") {
      step();
      const index = step();
      place.push(t(`item ${index + 1}`, `第 ${index + 1} 项`));
      if (key === "items" && node?.title) place[place.length - 1] += " " + quote(pick(node.title));
    } else if (key === "directory" && typeof path[i + 1] === "string") {
      step(); step();
      place.push(t("Resources directory → ", "资源目录 → ") + quote(pick(node?.title) || path[i - 1]));
    } else if (["hero", "about", "join", "partners", "homePage", "poster", "wheelPhoto", "search", "banner", "suborgs"].includes(key) && i < path.length - 1) {
      step();
      const names = { hero: ["Home banner", "首页横幅"], about: ["About Us", "关于我们"], join: ["Join Us", "加入我们"],
        partners: ["Partners page cover", "合作伙伴页封面"], homePage: ["Home page settings", "首页设置"], poster: ["poster", "海报"],
        wheelPhoto: ["gallery wheel picture", "相册转盘图片"], search: ["search appearance", "搜索外观"], banner: ["top background", "页首背景"], suborgs: ["sub-organizations", "下属组织"] };
      place.push(pick(names[key]));
    } else break;
  }
  const field = i < path.length ? path[i] : undefined;
  const value = field === undefined ? node : node?.[field];
  const inPartner = path[0] === "sponsors" && path[1] === "partners";
  const contextual = inPartner && field === "title" ? ["name", "名称"]
    : path[0] === "sponsors" && field === "email" ? ["partnership contact email", "合作联系邮箱"]
      : path.includes("calendar") && field === "title" ? ["event title", "活动标题"] : fieldNames[field];
  const label = field === undefined ? "" : pick(contextual) || String(field);
  let issue;
  if (problem.reason === "unknown") issue = t(`has a setting this version of the website doesn't know (“${label}”). Reload the editor and try again.`, `包含当前网站版本无法识别的设置（“${label}”）。请刷新编辑器后重试。`);
  else if (problem.reason === "missing") issue = t(`${label} is missing.`, `缺少${label}。`);
  else if (problem.reason === "too-many") issue = t(`has more than ${problem.max} items. Remove some.`, `超过 ${problem.max} 项，请删除一些。`);
  else if (problem.reason === "duplicate") issue = t("has two items with the same web address. Give each a different one.", "有两项使用了相同的网址，请分别修改。");
  else if (problem.reason === "missing-section") issue = t(`the built-in section ${quote(pick(homeSections[problem.section]))} is missing. Reload the editor.`, `缺少内置版块${quote(pick(homeSections[problem.section]))}，请刷新编辑器。`);
  else if (Array.isArray(value) && value.length === 2 && value.every((part) => typeof part === "string")) {
    const empty = value.map((part) => !part.trim());
    if (value.some((part) => part.length > 4000)) issue = t(`${label} is too long. Shorten it.`, `${label}过长，请缩短。`);
    else if (empty[0] && empty[1]) issue = t(`${label} is empty. Fill in English and Chinese.`, `${label}为空，请填写中英文。`);
    else if (empty[0]) issue = t(`English ${label} is empty (Chinese: “${value[1]}”).`, `英文${label}为空（中文：“${value[1]}”）。`);
    else if (empty[1]) issue = t(`Chinese ${label} is empty (English: “${value[0]}”).`, `中文${label}为空（英文：“${value[0]}”）。`);
    else issue = t(`${label} isn't valid.`, `${label}无效。`);
  } else if (field === "link" && (path[0] === "cards" || path[0] === "directory")) {
    issue = t(`the link “${String(value ?? "")}” can't be used. Choose a page from the list or enter a full address that starts with https://.`, `链接“${String(value ?? "")}”无法使用。请从列表中选择页面，或输入以 https:// 开头的完整网址。`);
  } else if (linkFields.has(field) || (typeof value === "string" && /^[a-z]+:/i.test(value))) {
    issue = t(`${label} must be a full link that starts with https:// (now: “${String(value ?? "")}”).`, `${label}必须是以 https:// 开头的完整链接（当前：“${String(value ?? "")}”）。`);
  } else if (field === "image") {
    issue = value ? t(`picture “${value}” isn't a media library photo or an https:// link. Choose it again.`, `图片“${value}”不是媒体库图片或 https:// 链接，请重新选择。`)
      : t("needs a picture. Add one or remove this item.", "需要图片，请添加或删除此项。");
  } else if (field === "email") issue = t(`${label} “${value}” isn't a valid address.`, `${label}“${value}”格式无效。`);
  else if (typeof value === "string" && value.length > 200 && (field === "contact" || field === "address"))
    issue = t(`${label} is too long (${value.length} characters; the limit is ${field === "contact" ? 200 : 300}).`, `${label}过长（${value.length} 个字符）。`);
  else issue = label ? t(`${label} isn't valid (now: ${JSON.stringify(value)?.slice(0, 80)}).`, `${label}无效（当前：${JSON.stringify(value)?.slice(0, 80)}）。`)
    : t("isn't valid.", "无效。");
  const where = place.join(" → ") || t("Website settings", "网站设置");
  return where + ": " + issue;
}
