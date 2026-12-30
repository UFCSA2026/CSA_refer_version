// The cards, buttons and labels that come with the website. Each keeps the wording here until
// an editor changes it; changes are saved with the site under `cards` and `texts`.
import { campusLinks, iconNames, socialIconNames } from "./student-resources.js";
import { resourceGroups } from "./resource-groups.js";
import { stalls } from "./hub-places.js";
import { signatureEvents } from "./signature-events.js";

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
  if (/^\/first-week(?:$|[?#])/.test(link)) return { href: "/first-week?lang=" + lang };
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
    section: ["hero"], name: ["Shortcut above the title", "标题上方的快捷入口"], item: ["shortcut", "快捷入口"], max: 1,
    fields: { title: ["Button text", "按钮文字"], icon: iconNames, link },
    items: () => [card("New Student Guide", "新生第一周指南", undefined, undefined, { icon: "book", link: "/first-week" })],
  },
  heroButtons: {
    section: ["hero"], name: ["Buttons", "按钮"], item: ["button", "按钮"], max: 4,
    fields: { title: ["Button text", "按钮文字"], link },
    // The first two go away while their section on Home is hidden.
    items: (data) => {
      const hidden = (id) => data?.layout?.home?.some((block) => block.id === id && block.hidden);
      return [!hidden("events") && card("Explore Events", "浏览活动", undefined, undefined, { link: "/events" }),
        !hidden("about") && card("About Us", "关于我们", undefined, undefined, { link: "/about" }),
        card("New Student Check-In", "新生报到", undefined, undefined, { link: "check-in" })].filter(Boolean);
    },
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
      card("Ask the community", "问问大家", "Post a question or share a resource in the Student Hub forum.", "在学生中心的论坛提问，或分享实用资源。",
        { icon: "forum", action: ["Visit the forum", "前往论坛"], link: "/forum" }),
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
    note: ["Each one is a button on the board’s screen and a section below it, in this order. The first half stands left of the logo and the rest right. The page name and the board’s photo are under Page settings.", "每一项都是黑板屏幕上的一个按钮，也是黑板下方的一个板块，顺序相同。前一半显示在会徽左侧，其余在右侧。页面名称和黑板照片在页面设置里。"],
    fields: { title: ["Name", "名称"], icon: iconNames, body, image: ["Picture, such as a QR code", "图片，如二维码"], link: ["Main link", "主要链接"], links: 8 },
    items: (data) => {
      const pop = (id, icon, en, zh, words, wordsZh, links, more) => card(en, zh, words, wordsZh, { id, icon, link: "", image: "", links, ...more });
      const to = (en, zh, link) => ({ title: [en, zh], link });
      const wechat = cardsOf(data, "popups")[0];
      return [
        pop("new", "star", "New to UF", "初到佛大", "Follow the checklist for your first week on campus.", "跟着清单，安排好开学第一周。", [to("Open the first week guide", "打开新生第一周指南", "/first-week")]),
        pop("handbook", "book", "Student Handbook", "学生手册", "Email us and we’ll send you the student handbook.", "给我们发邮件，即可领取学生手册。", [to("Email us", "发送邮件", "email")]),
        pop("groupchat", "forum", "Student Groupchat", "学生群聊", "Scan the code to add UFCSA on WeChat, then ask us to add you to the student group chat.", "扫码添加学联微信，我们会邀请你加入学生群。", [], { image: wechat.image, alt: [...wechat.alt || wechat.title] }),
        pop("mentor", "people", "Mentor & Mentee", "学长学姐计划", "Pair up for a semester of academic guidance, campus tips and friendship.", "与学长学姐结对，在一个学期里交流学习经验和校园生活。", [to("Email us to join", "发邮件报名", "email")]),
        pop("career", "briefcase", "Career & Internships", "职业与实习", "Find internships, résumé help and career advice.", "查找实习机会，获取简历修改和求职建议。", [to("UF Career Connections Center", "佛大职业发展中心", "https://career.ufl.edu/"), to("Ask UFCSA", "咨询学联", "email")]),
        pop("sports", "trophy", "Sports & Activities", "体育与活动", "Find a team, a gym or something to do this week.", "找队友、找健身房，或看看这周有什么活动。", [to("Upcoming events", "近期活动", "/events"), to("UF RecSports", "佛大体育中心", "https://recsports.ufl.edu/")]),
        pop("campus", "map", "Campus Resources", "校园资源", "UF pages you’ll use all semester.", "整个学期都用得上的佛大网站。",
          [...cardsOf(data, "campusLinks").slice(0, 7).map(({ title, link }) => ({ title: [...title], link })), to("Student organizations", "学生组织", "https://studentinvolvement.ufl.edu/")]),
      ];
    },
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
};

// key: [section, what it is, English, Chinese, options]. Left blank, a text goes back to the wording
// here, unless `blank` lets it disappear.
export const siteTexts = {
  heroDetails: ["hero", ["Button on event slides", "活动幻灯片按钮"], "View details", "查看详情"],
  postsTitle: ["posts", ["Posts heading", "文章标题"], "Posts", "最新文章"],
  signatureLabel: ["events", ["Small text above the heading", "标题上方小字"], "Campus life", "校园生活"],
  signatureLink: ["events", ["Link beside the heading", "标题旁的链接"], "Event updates", "活动动态"],
  signatureEmpty: ["events", ["Message without events", "暂无活动时的提示"], "Check back for new events.", "敬请期待新活动。"],
  eventButton: ["events", ["Button in the event pop-up", "活动弹窗按钮"], "Event information", "活动信息"],
  // Everything under the statistics button opens in a pop-up.
  statStudents: ["partners", ["First number", "第一个数字"], "Students served", "服务学生"],
  statStudentsUnit: ["partners", ["First number: letter after it", "第一个数字后的单位"], "", "", { blank: true }],
  statFollowers: ["partners", ["Second number", "第二个数字"], "Social media followers", "社交媒体关注者"],
  statFollowersUnit: ["partners", ["Second number: letter after it (K = thousands)", "第二个数字后的单位（K 表示千）"], "K", "K", { blank: true }],
  statTeam: ["partners", ["Third number", "第三个数字"], "Selected team members", "选拔入队的成员"],
  statTeamUnit: ["partners", ["Third number: letter after it", "第三个数字后的单位"], "", "", { blank: true }],
  formTitle: ["partners", ["Message form heading", "留言表单标题"], "Send us a message", "给我们留言"],
  formWechat: ["partners", ["Message form: WeChat heading", "留言表单：微信标题"], "Prefer WeChat?", "想用微信联系？"],
  formScan: ["partners", ["Message form: under the QR code", "留言表单：二维码下方文字"], "Scan to add us, or search for UF_CSA", "扫码添加好友，或搜索微信号 UF_CSA"],
  formSent: ["partners", ["Message form: after sending", "留言表单：发送后标题"], "Message sent", "留言已发送"],
  formThanks: ["partners", ["Message form: thank-you text", "留言表单：致谢文字"], "Thank you. We’ll reply to the email address you gave us.", "谢谢您的来信，我们会回复到您填写的邮箱。", { long: true }],
  sponsorLabel: ["sponsor", ["Small text above the title", "标题上方小字"], "UFCSA", "UFCSA"],
  sponsorWaysTitle: ["sponsor", ["Heading over the boxes", "合作方式标题"], "Ways to partner with UFCSA", "如何与我们合作"],
  sponsorEmail: ["sponsor", ["Email button", "邮件按钮"], "Email us", "邮件联系"],
  annualEmpty: ["partnerRows", ["Message without annual partners", "暂无年度合作伙伴时的提示"], "Become an annual partner of UFCSA’s student programs.", "成为年度合作伙伴，支持佛大学生会的学生活动。"],
  moreEmpty: ["partnerRows", ["Message without more partners", "暂无更多合作伙伴时的提示"], "We welcome partnerships with local businesses and campus organizations.", "欢迎本地商家和校园组织与我们合作。"],
  contactEmail: ["join", ["Email button on the Contact page", "联系页面的邮件按钮"], "Email us", "发送邮件"],
  boardTap: ["campus", ["Writing on the closed board", "黑板关闭时的文字"], "Tap to open", "点击打开"],
  boardHint: ["campus", ["Text at the top of the screen", "屏幕上方文字"], "Pick a topic", "点一点，找到需要的资源"],
  boardClose: ["campus", ["Label of the side panels, which close the board", "两侧黑板的提示（点击可合上黑板）"], "Close board", "合上黑板"],
  boardMore: ["campus", ["Text of a resource’s main link", "资源主要链接的文字"], "Open", "打开"],
  // From before the board; not shown in the editor.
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
  guideIntro: ["guide", ["Introduction", "简介"], "Four things to do as you settle into campus life.", "刚到佛大？从这四件小事开始。", { long: true }],
  guideList: ["guide", ["Heading over the checklist", "清单标题"], "Your checklist", "我的清单"],
  guideResources: ["guide", ["Link in the top bar", "顶部链接"], "Resources", "学生资源"],
};

export const cardDefaults = (data, key) => cardLists[key].items(data);
export const cardsOf = (data, key) => data?.cards?.[key] ?? cardDefaults(data, key);
export function textOf(data, key) {
  const [, , en, zh, options] = siteTexts[key];
  const saved = data?.texts?.[key];
  if (!saved) return [en, zh];
  return options?.blank ? saved : saved.map((part, i) => part.trim() ? part : [en, zh][i]);
}
