// The cards, buttons and labels that come with the website. Each keeps the wording here until
// an editor changes it; changes are saved with the site under `cards` and `texts`.
import { campusLinks, iconNames, socialIconNames } from "./student-resources.js";
import { resourceGroups } from "./resource-groups.js";
import { namedEvent } from "./event-calendar.js";
import { earlierWords, stalls } from "./hub-places.js";
import { signatureEvents } from "./signature-events.js";
import { campusGroups, groupChats, guideFaq, helpLines, helpPlaces, newSteps, welcomeLetter } from "./resource-content.js";

const instagramName = (data) => /^https:\/\/(?:www\.)?instagram\.com\/([\w.]+)/i.exec(data?.instagram)?.[1];

// Links that do something on this website instead of opening an address.
export const linkActions = {
  email: ["Email UFCSA", "给学联发邮件"],
  instagram: ["UFCSA on Instagram", "学联 Instagram"],
  wechat: ["WeChat QR code", "微信二维码"],
  "wechat-official": ["WeChat Official Account QR code", "微信公众号二维码"],
  rednote: ["RedNote QR code", "小红书二维码"],
  "check-in": ["New student check-in", "新生报到"],
  "partner-form": ["Partner with us form", "合作留言表单"],
};
// Pop-ups the first-week guide can't open: it is a page of its own.
export const siteOnlyActions = ["wechat", "wechat-official", "rednote", "partner-form"];
const sitePath = /^\/(?![/\\])[\w/.?=&%#-]*$/;
export const validLink = (value) => typeof value === "string" && value.length <= 2000 && (value === "" || Object.hasOwn(linkActions, value) ||
  sitePath.test(value) || /^mailto:[^\s"<>]+@[^\s"<>]+$/i.test(value) || /^tel:\+?[\d().-]+$/i.test(value) ||
  (/^https:\/\//i.test(value) && URL.canParse(value)));

// Where a saved link leads: an address, a pop-up on this page, or nowhere.
export function resolveLink(link, { lang, data, subject = "" }) {
  if (!link || !validLink(link)) return null;
  if (link === "email") return { href: `mailto:${data.email}${subject ? "?subject=" + encodeURIComponent(subject) : ""}` };
  if (link === "instagram") return { href: data.instagram, external: true };
  if (Object.hasOwn(linkActions, link)) return { open: link };
  if (/^\/first-week(?:$|[?#])/.test(link)) return { href: "/first-week?lang=" + lang + (/#[\w-]+$/.exec(link)?.[0] || "") };
  if (/^\/(?:$|[?#])/.test(link)) return { href: `/${lang}${link.slice(1)}` };
  if (/^\/(?:about|events|resources|sponsor|contact|forum|posts)(?:$|[/?#])/.test(link)) return { href: `/${lang}${link}` };
  return { href: link, external: /^https:/i.test(link) };
}

const title = ["Title", "标题"], body = ["Text", "文字"], link = ["Link", "链接"], linkText = ["Link text", "链接文字"];
const card = (name, zh, words, wordsZh, more) => ({ title: [name, zh], ...(words !== undefined && { body: [words, wordsZh] }), ...more });

// section: where the editor shows the list. item: what one entry is called. fields: what each entry
// has besides its title (numbers are the most parts or extra pictures one can hold). fixed: entries can be edited, but not added, moved or removed.
export const cardLists = {
  heroGuide: {
    section: ["hero"], name: ["First slide: button under the others", "第一张：下方的快捷入口"], item: ["shortcut", "快捷入口"], max: 1,
    fields: { title: ["Button text", "按钮文字"], icon: iconNames, link },
    items: () => [card("New Student Guide", "新生第一周指南", undefined, undefined, { icon: "book", link: "/first-week" })],
  },
  heroButtons: {
    section: ["hero"], name: ["First slide: buttons", "第一张：按钮"], item: ["button", "按钮"], max: 4,
    fields: { title: ["Button text", "按钮文字"], link },
    // The first two go away while their section on Home is hidden.
    items: (data) => {
      const hidden = (id) => data?.layout?.home?.some((block) => block.id === id && block.hidden);
      return [!hidden("events") && card("Explore Events", "浏览活动", undefined, undefined, { link: "/events" }),
        !hidden("about") && card("About Us", "关于我们", undefined, undefined, { link: "/about" })].filter(Boolean);
    },
  },
  heroSlides: {
    section: ["hero"], name: ["More slides", "更多幻灯片"], item: ["slide", "幻灯片"], max: 8,
    note: ["They follow the first slide, in this order. Without a photo, a slide shows the first slide’s photo. Without a link, its button goes to the same event under Signature Events on the Events page, or opens a pop-up if there is none.", "按此顺序排在第一张之后。没有照片的幻灯片会显示第一张的照片。没有链接时，按钮会前往活动页“特色活动”中的同一活动；没有对应活动则打开弹窗。"],
    fields: { title, action: ["Small text above the title", "标题上方小字"], body, image: ["Photo", "照片"], link: ["Button link", "按钮链接"] },
    // Until they are edited, the first two of the older event cards, while Upcoming Events shows on Home.
    items: (data) => data?.layout?.home?.some((block) => block.id === "events" && block.hidden) ? []
      : (data?.events || []).filter(namedEvent).slice(0, 2).map(({ title, body, date, image, alt, link }) =>
        ({ title: [...title], action: [...date || ["", ""]], body: [...body], image: image || "", alt: alt?.some(Boolean) ? [...alt] : [...title], link: link || "" })),
  },
  signature: {
    section: ["events"], name: ["Signature Events", "特色活动"], item: ["event", "活动"], max: 12,
    note: ["Each event shows large on the Events page, in this order. Its pictures are a deck of cards that shuffles every 5 seconds: the main picture first, then “More pictures” in their order. Visitors can click a picture to enlarge it.", "每个活动按此顺序在活动页大幅展示。图片以一叠卡片的形式展示，每 5 秒自动换一张：先是主图，再按顺序展示“更多图片”。访客可点击图片放大查看。"],
    fields: { title: ["Name", "名称"], action: ["Small text above the name", "名称上方小字"], body: ["Introduction", "简介"], image: ["Main picture", "主图"],
      photos: 8, points: 6, prize: ["Highlighted line, such as prizes", "重点提示，如奖品"] },
    items: signatureEvents,
  },
  involve: {
    section: ["involve"], name: ["Boxes", "卡片"], item: ["box", "卡片"], max: 12,
    fields: { title, icon: iconNames, body, action: linkText, link },
    items: () => [
      card("New to UF?", "刚到佛大？", "Follow the checklist for your first week on campus.", "跟着清单，安排好开学第一周。",
        { icon: "book", action: ["Open the guide", "打开指南"], link: "/first-week" }),
      card("Find a mentor", "寻找导师", "Ask another student about classes and life in Gainesville.", "和学长学姐聊聊选课和在甘村的生活。",
        { icon: "people", action: ["See the program", "了解项目"], link: "/resources#mentor" }),
      card("Volunteer with us", "成为志愿者", "Perform, work backstage or help plan an event.", "上台表演、参与幕后，或一起策划活动。",
        { icon: "checkin", action: ["Email us", "发送邮件"], link: "email" }),
      card("Ask the community", "问问大家", "Post a question or share a resource in the Student Hub’s anonymous forum.", "在学生中心的匿名论坛提问，或分享实用资源。",
        { icon: "forum", action: ["Visit the forum", "前往匿名论坛"], link: "/forum" }),
    ],
  },
  social: {
    section: ["join", "footer"], name: ["Social media accounts", "社交媒体账号"], item: ["account", "账号"], max: 8,
    note: ["Shown under Join our community and in the footer.", "同时显示在“加入我们”版块和页脚。"],
    fields: { title: ["Name", "名称"], icon: socialIconNames, body: ["Small text", "小字"], link },
    items: (data) => [
      card("Instagram", "Instagram", instagramName(data) ? "@" + instagramName(data) : "Open profile", instagramName(data) ? "@" + instagramName(data) : "打开主页", { icon: "instagram", link: "instagram" }),
      card("WeChat", "微信", "UF_CSA", "UF_CSA", { icon: "wechat", link: "wechat" }),
      card("WeChat Official Account", "微信公众号", "Scan the QR code", "扫码关注", { icon: "official", link: "wechat-official" }),
      card("RedNote", "小红书", "UFCSA2026", "UFCSA2026", { icon: "rednote", link: "rednote" }),
    ],
  },
  popups: {
    section: ["join", "footer"], name: ["QR code pop-ups", "二维码弹窗"], item: ["pop-up", "弹窗"], fixed: true,
    note: ["In this order: WeChat, WeChat Official Account, RedNote.", "依次为：微信、微信公众号、小红书。"],
    fields: { title, body, image: ["QR code picture", "二维码图片"] },
    items: () => [
      card("Add UFCSA on WeChat", "添加 UFCSA 微信好友", "WeChat ID: UF_CSA", "微信账号: UF_CSA",
        { image: "/ufcsa-wechat-contact.jpg", alt: ["Scan to add UFCSA as a WeChat friend", "扫码添加 UFCSA 微信好友"] }),
      card("WeChat Official Account", "佛大 CSA 微信公众号", "Scan with WeChat to follow our official account.", "请用微信扫一扫，关注我们的公众号。",
        { image: "/ufcsa-wechat.jpg", alt: ["UFCSA WeChat official account QR code", "佛大 CSA 微信公众号二维码"] }),
      card("UFCSA on RedNote", "佛大 CSA 小红书", "RedNote ID: UFCSA2026", "小红书号: UFCSA2026",
        { image: "/ufcsa-rednotes.jpg", alt: ["Scan to follow UFCSA on RedNote", "扫码关注佛大 CSA 小红书"] }),
    ],
  },
  sponsorWays: {
    section: ["sponsor"], name: ["Ways to partner", "合作方式"], item: ["box", "卡片"], max: 9,
    fields: { title, icon: iconNames, body },
    // These descriptions were first kept with the partners.
    items: (data) => [
      ["Brand visibility", "品牌展示", "megaphone", "visibility", "Introduce your organization through event posters and bilingual updates.", "通过活动海报和中英文活动预告，让更多同学认识您的品牌。"],
      ["Student outreach", "走近学生", "group", "community", "Meet new students at orientation and share resources for life in Gainesville.", "在迎新活动中认识新同学，分享盖恩斯维尔的生活资源。"],
      ["Event support", "活动支持", "calendar", "events", "Support student performances with a venue, refreshments or equipment.", "为学生演出提供场地、茶点或设备，一起办好校园晚会。"],
    ].map(([en, zh, icon, saved, words, wordsZh]) => card(en, zh, words, wordsZh, { icon, ...(data?.sponsors?.[saved] && { body: [...data.sponsors[saved]] }) })),
  },
  resourceBoard: {
    section: ["campus"], name: ["Resources", "资源"], item: ["resource", "资源"], max: 10, ids: true,
    note: ["Each one is a button on the board’s screen and a section below it, in this order. The first half stands left of the logo and the rest right. The page name and the board’s photo are under Page settings. New to UF opens the First Week at UF guide, which has its own row under Pages. Student Groupchat, Student Orgs, Campus Resources and Help & Support have their own lists below.", "每一项都是黑板屏幕上的一个按钮，也是黑板下方的一个板块，顺序相同。前一半显示在会徽左侧，其余在右侧。页面名称和黑板照片在页面设置里。初到佛大会打开“新生第一周指南”，请在“页面”下的同名一行里修改。学生群聊、学生社团、校园资源和帮助与支持的内容在下方各自的列表里。"],
    fields: { title: ["Name", "名称"], icon: iconNames, body, image: ["Picture, such as a QR code", "图片，如二维码"], link: ["Main link", "主要链接"], links: 8 },
    items: (data) => {
      const pop = (id, icon, en, zh, words, wordsZh, links, more) => card(en, zh, words, wordsZh, { id, icon, link: "", image: "", links, ...more });
      const to = (en, zh, link) => ({ title: [en, zh], link });
      const wechat = cardsOf(data, "popups")[0];
      return [
        pop("new", "star", "New to UF", "初到佛大", "Your steps from offer letter to first class.", "从收到 Offer 到第一堂课，一步一步来。", [to("Open the first week guide", "打开新生第一周指南", "/first-week")]),
        pop("handbook", "book", "Student Handbook", "学生手册", "UFCSA’s Chinese guide to visas, housing, classes and life in Gainesville, for signed-in students.", "学联编写的新生手册：签证、住宿、选课和在甘村的生活。登录后即可阅读。", []),
        pop("groupchat", "forum", "Student Groupchat", "学生群聊", "The WeChat groups UFCSA runs for students at UF.", "学联为佛大同学建立的微信群。", [], { image: wechat.image, alt: [...wechat.alt || wechat.title] }),
        pop("orgs", "music", "Student Orgs", "学生社团", "Bands, dance, ball games and board games: find the people who share your interest.", "乐队、舞蹈、球类和桌游，总有一群人和你兴趣相投。", []),
        pop("mentor", "people", "Mentor & Mentee", "学长学姐计划", "Coming soon.", "敬请期待。", []),
        pop("career", "briefcase", "Career & Internships", "职业与实习", "Find internships, résumé help and career advice.", "查找实习机会，获取简历修改和求职建议。", [to("UF Career Connections Center", "佛大职业发展中心", "https://career.ufl.edu/"), to("Ask UFCSA", "咨询学联", "email")]),
        pop("sports", "trophy", "Sports & Activities", "体育与活动", "Find a team, a gym or something to do this week.", "找队友、找健身房，或看看这周有什么活动。", [to("Upcoming events", "近期活动", "/events"), to("UF RecSports", "佛大体育中心", "https://recsports.ufl.edu/")]),
        pop("campus", "map", "Campus Resources", "校园资源", "UF services you’ll use all semester, sorted by what you need.", "整个学期都用得上的佛大服务，按需要分类。", []),
        pop("help", "heart", "Help & Support", "帮助与支持", "Who to call and where to go when something goes wrong.", "遇到困难时，可以打的电话和可以去的地方。", []),
      ];
    },
  },
  groupChats: {
    section: ["campus"], name: ["Student Groupchat: chats", "学生群聊：群列表"], item: ["chat", "群"], max: 16,
    note: ["Only the names show. How to join is the same for every chat: change it under Buttons & labels.", "页面只显示群名称。所有群的加入方式相同，在“按钮与标签”里修改。"],
    // Sites saved while each chat had its own text and code stay valid.
    fields: { title: ["Name", "名称"] }, old: ["body", "action", "image", "alt"], items: groupChats,
  },
  campusGroups: {
    section: ["campus"], name: ["Campus Resources: groups", "校园资源：分类"], item: ["group", "分类"], max: 12,
    fields: { title: ["Name", "名称"], icon: iconNames, body: ["Text (optional)", "文字（可选）"], places: 12 }, items: campusGroups,
  },
  helpLines: {
    section: ["campus"], name: ["Help & Support: phone numbers", "帮助与支持：电话"], item: ["number", "电话"], max: 16,
    fields: { title: ["Name", "名称"], body: ["When to call", "什么时候拨打"], action: ["Number shown", "显示的号码"], link: ["Number dialed", "拨打的号码"] }, items: helpLines,
  },
  helpPlaces: {
    section: ["campus"], name: ["Help & Support: situations", "帮助与支持：常见情况"], item: ["situation", "情况"], max: 20,
    fields: { title: ["Name", "名称"], body, links: 4 }, items: helpPlaces,
  },
  // Lists from before the board. The editor doesn't show them, but sites saved with them stay valid.
  resourceBanner: {
    section: [], name: ["Banner", "横幅"], item: ["banner", "横幅"], fixed: true, fields: { title, body, action: linkText, link },
    items: () => [card("First Week at UF", "新生第一周指南", "Check in, find your classroom and meet other Gators.", "报到、找教室、认识同学，跟着清单熟悉校园。", { action: ["Open the guide", "打开指南"], link: "/first-week" })],
  },
  campusLinks: {
    section: [], name: ["Campus links", "校园链接"], item: ["link", "链接"], max: 10, fields: { title, icon: iconNames, action: linkText, link },
    items: () => Object.entries(campusLinks).map(([icon, [en, zh, link, short, shortZh]]) => card(en, zh, undefined, undefined, { icon, action: [short, shortZh], link })),
  },
  resourceGroups: {
    section: [], name: ["Resource groups", "资源分组"], item: ["group", "分组"], fixed: true, fields: { title, body, action: linkText },
    items: () => Object.values(resourceGroups).map(({ title, description, action }) => ({ title: [...title], body: [...description], action: [...action] })),
  },
  hubPlaces: {
    section: ["hub"], name: ["Places on campus", "校园地点"], item: ["place", "地点"], fixed: true,
    note: ["News, votes, raffles, surveys and posts are managed in Admin dashboard → Student Hub.", "公告、投票、抽奖、问卷和帖子在“管理后台 → 学生中心”中管理。"],
    fields: { title: ["Sign", "牌匾"], body: ["What it is for", "用途说明"], action: ["Landmark", "地标"] },
    items: () => stalls.map(([, name, about, landmark]) => ({ title: [...name], body: [...about], action: [...landmark] })),
  },
  newSteps: {
    section: ["guide"], name: ["Step by step", "入学步骤"], item: ["step", "步骤"], max: 14,
    note: ["They open one at a time below the welcome letter, numbered in this order. Each line of the text is its own point. The letter is under Buttons & labels.", "欢迎信下方可展开的步骤，按此顺序编号。文字每行一条要点。欢迎信在“按钮与标签”里修改。"],
    fields: { title: ["Name", "名称"], body: ["Points, one per line", "要点（每行一条）"], links: 6 }, items: newSteps,
  },
  firstWeek: {
    section: ["guide"], name: ["Checklist", "清单"], item: ["task", "事项"], max: 12, ids: true,
    fields: { title, icon: iconNames, body, links: 4 },
    // The first four ids match the ticks visitors have already saved.
    items: () => {
      const to = (key) => ({ title: campusLinks[key].slice(0, 2), link: campusLinks[key][2] });
      return [
        card("Check in", "新生报到", "Verify your UF email to check in. If you’re living on campus, look up your residence hall and move-in information.", "用 UF 邮箱完成学生会报到。住校的同学还可以提前查好宿舍和入住安排。",
          { id: "0", icon: "checkin", links: [{ title: ["Start check-in", "开始报到"], link: "check-in" }, to("housing")] }),
        card("Find your first class", "找到上课的教室", "Find your classroom building on the map, then plan your walk or bus ride before classes start.", "在地图上找到第一节课的教学楼，提前走一遍，或者查好去学校的公交路线。",
          { id: "1", icon: "map", links: [to("map"), to("bus"), to("shuttle")] }),
        card("Meet other students", "认识新同学", "Pick a UFCSA event to attend or find a mentor to ask about classes and life in Gainesville.", "挑一场感兴趣的活动加入日历，也可以找学长学姐聊聊选课和在甘村的生活。",
          { id: "2", icon: "people", links: [{ title: ["Upcoming events", "近期活动"], link: "/events" }, { title: ["Find a mentor", "导师项目"], link: "/resources#mentor" }] }),
        card("Find a place to eat", "看看去哪儿吃饭", "Find a dining hall or café near your next class. Check today’s hours on the UF Dining page before you go.", "在教室附近找一家食堂或咖啡馆。出发前，记得到 UF 餐饮页面查看当天的营业时间。",
          { id: "3", icon: "dining", links: [to("dining")] }),
      ];
    },
  },
  guideFaq: {
    section: ["guide"], name: ["Frequently asked questions", "常见问题"], item: ["question", "问题"], max: 30,
    note: ["Questions students send are in Admin dashboard → Questions. The ones you publish there follow these.", "学生提交的问题在“管理后台 → 新生提问”中查看，在那里公开的问答会排在这些问题之后。"],
    fields: { title: ["Question", "问题"], body: ["Answer", "回答"], links: 4 }, items: guideFaq,
  },
};

// key: [section, what it is, English, Chinese, options]. Left blank, a text goes back to the wording
// here, unless `blank` lets it disappear.
// Texts that were removed from the site. Saved copies are still accepted.
export const retiredTexts = ["sponsorLabel", "sponsorEmail"];
export const siteTexts = {
  heroSchool: ["hero", ["First slide: small line above the title", "第一张：标题上方小字"], "University of Florida", "", { blank: true }],
  heroDetails: ["hero", ["Button on the other slides", "其他幻灯片的按钮"], "View details", "查看详情"],
  postsTitle: ["posts", ["Posts heading", "文章标题"], "Posts", "最新文章"],
  signatureLabel: ["events", ["Small text above the heading", "标题上方小字"], "Campus life", "校园生活"],
  signatureLink: ["events", ["Link beside the heading", "标题旁的链接"], "Event updates", "活动动态"],
  signatureEmpty: ["events", ["Message without events", "暂无活动时的提示"], "Check back for new events.", "敬请期待新活动。"],
  eventButton: ["events", ["Button in the event pop-up", "活动弹窗按钮"], "Event information", "活动信息"],
  // Everything under the statistics button opens in a pop-up.
  statStudents: ["partners", ["First number", "第一个数字"], "Students served", "现服务学生"],
  statStudentsUnit: ["partners", ["First number: letter after it", "第一个数字后的单位"], "", "", { blank: true }],
  statFollowers: ["partners", ["Second number", "第二个数字"], "Social media followers", "社交媒体关注者"],
  statFollowersUnit: ["partners", ["Second number: letter after it (K = thousands)", "第二个数字后的单位（K 表示千）"], "K", "K", { blank: true }],
  statTeam: ["partners", ["Third number", "第三个数字"], "Selected team members", "人员学生会团队"],
  statTeamUnit: ["partners", ["Third number: letter after it", "第三个数字后的单位"], "", "", { blank: true }],
  formTitle: ["partners", ["Message form heading", "留言表单标题"], "Send us a message", "给我们留言"],
  formWechat: ["partners", ["Message form: WeChat heading", "留言表单：微信标题"], "Prefer WeChat?", "想用微信联系？"],
  formScan: ["partners", ["Message form: under the QR code", "留言表单：二维码下方文字"], "Scan to add us, or search for UF_CSA", "扫码添加好友，或搜索微信号 UF_CSA"],
  formSent: ["partners", ["Message form: after sending", "留言表单：发送后标题"], "Message sent", "留言已发送"],
  formThanks: ["partners", ["Message form: thank-you text", "留言表单：致谢文字"], "Thank you. We’ll reply to the email address you gave us.", "谢谢您的来信，我们会回复到您填写的邮箱。", { long: true }],
  sponsorPoster: ["sponsor", ["Large poster words", "海报大字"], "We want you", "我们需要你"],
  sponsorWaysTitle: ["sponsor", ["Heading over the boxes", "合作方式标题"], "Ways to partner with UFCSA", "如何与我们合作"],
  sponsorTick: ["sponsor", ["Text under the heading", "标题下方文字"], "Pick the ones you like. We’ll add them to your message.", "选出感兴趣的合作方式，会自动写进留言里。"],
  annualEmpty: ["partnerRows", ["Message without annual partners", "暂无年度合作伙伴时的提示"], "Become an annual partner of UFCSA’s student programs.", "成为年度合作伙伴，支持佛大学生会的学生活动。"],
  moreEmpty: ["partnerRows", ["Message without more partners", "暂无更多合作伙伴时的提示"], "We welcome partnerships with local businesses and campus organizations.", "欢迎本地商家和校园组织与我们合作。"],
  contactEmail: ["join", ["Email button on the Contact page", "联系页面的邮件按钮"], "Email us", "发送邮件"],
  boardTap: ["campus", ["Writing on the closed board", "黑板关闭时的文字"], "Tap to open", "点击打开"],
  boardHint: ["campus", ["Text at the top of the screen", "屏幕上方文字"], "Pick a topic", "点一点，找到需要的资源"],
  boardClose: ["campus", ["Label of the side panels, which close the board", "两侧黑板的提示（点击可合上黑板）"], "Close board", "合上黑板"],
  guideOpen: ["campus", ["New to UF: button", "初到佛大：按钮"], "Open the guide", "打开指南"],
  boardMore: ["campus", ["Text of a resource’s main link", "资源主要链接的文字"], "Open", "打开"],
  chatJoin: ["campus", ["Student Groupchat: heading over how to join", "学生群聊：加入方式标题"], "How to join", "加入方式"],
  chatHow: ["campus", ["Student Groupchat: how to join", "学生群聊：加入方式"], "Message UFCSA on WeChat (UF_CSA) and tell us which chat you want. Once we verify that you’re a UF student, we’ll add you.", "添加学联微信（UF_CSA），告诉我们你想进哪个群。核实佛大学生身份后，我们会拉你进群。", { long: true }],
  chatNote: ["campus", ["Student Groupchat: small text under how to join", "学生群聊：加入方式下方小字"], "UFCSA never charges a fee to join.", "学联不会收取任何进群费用。", { long: true, blank: true }],
  handbookSignIn: ["campus", ["Student Handbook: message before signing in", "学生手册：登录前的提示"], "Sign in with your student account to read and download the handbook.", "登录学生账号，即可在线阅读和下载手册。", { long: true }],
  handbookSoon: ["campus", ["Student Handbook: message without a file", "学生手册：未上传时的提示"], "The new edition is on its way. Please check back soon.", "新版手册正在准备中，敬请期待。", { long: true }],
  orgsFollow: ["campus", ["Student Orgs: over a club’s social media", "学生社团：社团账号标题"], "Follow", "关注"],
  orgsThrough: ["campus", ["Student Orgs: over UFCSA’s accounts, for clubs without their own", "学生社团：无账号时，学联账号上方的文字"], "Reach them through UFCSA", "通过学联联系"],
  orgsAction: ["campus", ["Student Orgs: button", "学生社团：按钮"], "Join or start a club", "加入或创办社团"],
  helpNote: ["campus", ["Help & Support: text over the numbers", "帮助与支持：电话上方文字"], "In danger right now? Call 911. Say where you are first. You can ask for an interpreter: “Mandarin, please.”", "正处于危险之中？请拨打 911，先说清地点。需要翻译可以说：“Mandarin, please.”", { long: true, blank: true }],
  // From before the board; not shown in the editor.
  chatEmail: ["", ["Student Groupchat: email button", "学生群聊：邮件按钮"], "Email your WeChat ID", "发送微信号到邮箱"],
  directorySearch: ["", ["Search box", "搜索框提示"], "Search programs and resources", "搜索项目和资源"],
  directoryEmpty: ["", ["Message without results", "无结果时的提示"], "No matching entries", "暂无匹配结果"],
  directoryVisit: ["", ["Link in an entry with a link", "有链接的条目按钮"], "Visit website", "访问网站"],
  directoryAsk: ["", ["Link in an entry without one", "无链接的条目按钮"], "Email us", "联系我们"],
  cubeHint: ["about:story", ["Text under the logo cube", "标志立方体下方文字"], "Go on, give it a spin", "拖一拖，转转看"],
  boardOpen: ["about:board", ["Name for an open position", "空缺职位显示的姓名"], "To be announced", "即将公布"],
  aboutMore: ["about:events", ["Button in the event pop-up", "活动弹窗按钮"], "Learn more", "了解更多"],
  hubTagline: ["hub", ["Text under the title", "标题下方文字"], "Pick a place on campus and step inside.", "甘村上河图，点一处，逛一逛。"],
  footerName: ["footer", ["Organization", "组织名称"], "Chinese Student Association", "佛大中国学生会"],
  footerSchool: ["footer", ["School", "学校"], "University of Florida", "佛罗里达大学"],
  footerExplore: ["footer", ["Heading over the page links", "页面链接标题"], "Explore", "探索"],
  footerConnect: ["footer", ["Heading over the contacts", "联系方式标题"], "Connect", "联系我们"],
  footerPlace: ["footer", ["Place in the last line", "底部地点"], "Gainesville, Florida", "佛罗里达州盖恩斯维尔"],
  askAbout: ["footer", ["Ask UFCSA: under the name", "Ask UFCSA：名称下方文字"], "UFCSA website assistant", "UFCSA 官网问答助手"],
  askGreeting: ["footer", ["Ask UFCSA: speech bubble", "Ask UFCSA：气泡文字"], "Hi! Got a question? Ask me!", "你好！有问题就问我吧！"],
  askWelcome: ["footer", ["Ask UFCSA: first message", "Ask UFCSA：第一条消息"], "Hi! Ask me about UFCSA events, how to join, or where to find something on the site.", "你好！可以问我 UFCSA 的活动、加入方式，或者官网上的信息在哪里。", { long: true }],
  guideLabel: ["guide", ["Small text above the title", "标题上方小字"], "New student guide", "UFCSA 新生资源"],
  guideTitle: ["guide", ["Title", "标题"], "First Week at UF", "新生第一周指南"],
  guideIntro: ["guide", ["Introduction", "简介"], "A welcome letter, every step from offer to first class, a checklist and answers to common questions.", "欢迎信、入学步骤、第一周清单和常见问题，都在这里。", { long: true }],
  guideLetter: ["guide", ["Name of the letter", "欢迎信的名称"], "Welcome letter", "欢迎信"],
  guideCongrats: ["guide", ["Large words on the letter", "欢迎信上的大字"], "You did it, Gator!", "金榜题名！", { blank: true }],
  newWelcome: ["guide", ["Welcome letter (a blank line starts a new paragraph, **two stars** around bold words, lines that start with “ become notes)", "欢迎信（空一行另起一段，**两个星号** 之间加粗，以“开头的行显示为便签）"], ...welcomeLetter, { long: true }],
  newStepsTitle: ["guide", ["Heading over the steps", "步骤标题"], "Step by step", "一步一步来"],
  guideList: ["guide", ["Heading over the checklist", "清单标题"], "Your checklist", "我的清单"],
  guideFaqTitle: ["guide", ["Heading over the questions", "常见问题标题"], "Frequently asked questions", "常见问题"],
  guideAskTitle: ["guide", ["Heading over the question form", "提问表单标题"], "Ask a question", "我要提问"],
  guideAskIntro: ["guide", ["Text over the question form", "提问表单简介"], "Didn’t find your answer? Send your question to UFCSA.", "没找到答案？把问题发给学联。", { long: true }],
  guideAskThanks: ["guide", ["Message after sending a question", "提问发送后的提示"], "Thank you. UFCSA has your question.", "谢谢，学联已收到你的问题。", { long: true }],
  guideResources: ["guide", ["Link in the top bar", "顶部链接"], "Resources", "学生资源"],
};

// The parts of the first-week guide, in order, with the text that names each.
export const guideParts = [["letter", "guideLetter"], ["steps", "newStepsTitle"], ["checklist", "guideList"], ["faq", "guideFaqTitle"], ["ask", "guideAskTitle"]];
export const cardDefaults = (data, key) => cardLists[key].items(data);
// A board saved before Student Orgs and Help & Support were added gets both. Without either it counts as saved before.
// A section an editor had already made for one of them becomes that section, so none shows twice.
const sameAs = { orgs: [/^(student|affiliated) (org(ani[sz]ation)?s?|clubs?)\.?$/i, /^(学生)?(社团|组织)$/], help: [/^(help|support)( ?(&|and) ?(help|support))?$/i, /^帮助(与|和|及)?支持$/] };
const defaultIds = ["new", "handbook", "groupchat", "orgs", "mentor", "career", "sports", "campus", "help"];
const oldCheckIn = ({ link, title }) => link === "check-in" && title?.[0]?.trim() === "New Student Check-In";
export function addNewCards(data, key, items) {
  // The check-in button the banner used to come with is gone, also from sites that saved it.
  if (key === "heroButtons" && items.some(oldCheckIn)) return items.filter((entry) => !oldCheckIn(entry));
  if (key === "hubPlaces") return items.map((item, i) => {
    const old = earlierWords[stalls[i]?.[0]], now = old && cardDefaults(data, key)[i];
    const kept = (field) => old?.[field] && item[field]?.every((text, at) => text.trim() === old[field][at]) ? now[field] : item[field];
    return old ? { ...item, title: kept("title"), body: kept("body") } : item;
  });
  if (key !== "resourceBoard") return items;
  const added = cardDefaults(data, key), fresh = !items.some(({ id }) => id === "orgs" || id === "help");
  for (const id of ["orgs", "help"]) {
    const first = added.find((entry) => entry.id === id);
    const own = items.find((entry) => !defaultIds.includes(entry.id) && sameAs[id].some((name, i) => name.test(entry.title[i].trim())));
    if (own) {
      const body = first.body.map((text, i) => own.body?.[i]?.trim() ? own.body[i] : text);
      items = items.filter((entry) => entry.id !== id).map((entry) => entry === own ? { ...own, id, body } : entry);
    } else if (fresh && items.length < cardLists[key].max) {
      const at = id === "orgs" ? items.findIndex((entry) => entry.id === "groupchat") + 1 || items.length : items.length;
      items = [...items.slice(0, at), first, ...items.slice(at)];
    }
  }
  return items;
}
export const cardsOf = (data, key) => data?.cards?.[key] ? addNewCards(data, key, data.cards[key]) : cardDefaults(data, key);
export function textOf(data, key) {
  const [, , en, zh, options] = siteTexts[key];
  const saved = data?.texts?.[key];
  if (!saved) return [en, zh];
  return options?.blank ? saved : saved.map((part, i) => part.trim() ? part : [en, zh][i]);
}
