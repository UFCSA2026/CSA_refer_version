import { textOf } from "./site-content.js";
import { bindBoardWall, boardWallHtml } from "./board-wall.js";
import { openViewer } from "./calendar-view.js";
// The About page. Sites use these defaults until someone edits the page in the website editor.
const item = (en, zh, enBody = "", zhBody = "", image = "") => ({ title: [en, zh], body: [enBody, zhBody], image, alt: ["", ""] });
const instagram = (name) => ({ icon: "instagram", name: "@" + name, link: `https://www.instagram.com/${name}/` });
const event = (en, zh, enBody, zhBody, enDetails = "", zhDetails = "") => ({ ...item(en, zh, enBody, zhBody), when: ["", ""], details: [enDetails, zhDetails], link: "" });

// The parts of the About page, each with its own row in the website editor.
export const aboutParts = {
  "about:story": ["Our story", "学联故事"],
  "about:board": ["Board", "理事会"],
  "about:departments": ["Departments", "部门"],
  "about:clubs": ["Clubs", "社团"],
  "about:events": ["A year with UFCSA", "年度活动"],
};

// The board positions, in order. The dashboard assigns people to them.
export const boardPositions = {
  "president": ["President", "主席"],
  "vice-president": ["Vice President", "副主席"],
  "treasurer": ["Treasurer", "财务"],
  "secretary": ["Secretary", "秘书"],
  "tech-lead": ["Tech Department Lead", "技术部部长"],
  "media-lead": ["Media Department Lead", "宣传部部长"],
  "event-lead": ["Event Department Lead", "活动部部长"],
  "pr-lead": ["PR Department Lead", "外联部部长"],
};
// The department each lead runs, by its ID on the dashboard.
export const leadDepartments = { "tech-lead": "ufcsa-technology", "media-lead": "ufcsa-publicity", "event-lead": "ufcsa-events", "pr-lead": "ufcsa-external-relations" };
const seat = (position) => ({ position, title: [...boardPositions[position]], name: "", image: "", alt: ["", ""] });

// Pages saved before positions had keys are matched by their title.
export const boardSeat = (about, position) => about.board.find((entry) => entry.position === position) ||
  about.board.find((entry) => !entry.position && entry.title.some((title, i) => title.trim().toLowerCase() === boardPositions[position][i].toLowerCase()));

export function seatOnBoard(data, position, { name, image, alt }) {
  const about = data.aboutPage ??= newAboutPage();
  if (!about.board.some((entry) => entry.position)) {
    // First use on an earlier page: give the entries their keys and put them in order.
    const seats = Object.keys(boardPositions).map((key) => [key, boardSeat(about, key)]).filter(([, entry]) => entry);
    const places = seats.map(([, entry]) => about.board.indexOf(entry)).sort((a, b) => a - b);
    seats.forEach(([key, entry], i) => { about.board[places[i]] = Object.assign(entry, { position: key }); });
  }
  let entry = boardSeat(about, position);
  if (!entry) {
    if (!name || about.board.length >= aboutLimits.board) return;
    // Someone removed this position in the website editor: put it back in its place.
    const order = Object.keys(boardPositions);
    const next = about.board.findIndex((other) => order.indexOf(other.position) > order.indexOf(position));
    about.board.splice(next < 0 ? about.board.length : next, 0, entry = seat(position));
  }
  Object.assign(entry, { name, image, alt: alt || (image && image === entry.image && entry.alt) || ["", ""] });
}

export const personName = (profile) => [profile?.english, profile?.chinese].filter(Boolean).join(" ").slice(0, 100);
export const namesPerson = (name, profile) => Boolean(name?.trim()) && [profile?.english, profile?.chinese]
  .some((part) => part && name.toLowerCase().includes(part.toLowerCase()));

export const aboutLimits = { milestones: 8, board: 40, departments: 12, clubs: 30, clubPhotos: 8, clubSocials: 6, major: 20, other: 30 };

export const newAboutPage = () => ({
  title: ["University of Florida Chinese Student Association", "佛罗里达大学中国学生会"],
  // The banner uses the original About photo until one is chosen. Other photos have placeholders.
  image: "",
  alt: ["", ""],
  milestones: [
    { year: "1985", body: ["UFCSA is founded at the University of Florida", "佛大中国学生会成立"] },
    { year: "2014", body: ["Officially renamed UFCSA", "正式更名为 UFCSA"] },
  ],
  storyTitle: ["Growing within, reaching beyond", "内外兼修，一路同行"],
  story: [
    "UFCSA is an organization of Chinese international students officially recognized by the Chinese Embassy, and the largest and best-resourced Chinese student association at the University of Florida.\n\nGuided by the principle of growing within and reaching beyond, we work to give Chinese students at UF a warmer, more diverse and more supportive life abroad. We bring campus life, cultural exchange, academic support, career development and shared resources together in one place.\n\nFrom the uncertainty of your first days to standing on your own, from meeting like-minded friends to exploring everything ahead, UFCSA is with you all the way.",
    "作为受到中国大使馆官方认证的华人留学生组织，我们是佛罗里达大学规模最大、资源最丰富的华人学生会。\n\n一直以来，我们秉承“内外兼修”的宗旨，致力于为佛大中国留学生营造更加温暖、多元、互助的留学环境，搭建集校园生活、文化交流、学术互助、职业发展及资源共享于一体的综合性平台。\n\n从初来乍到的迷茫，到独当一面的成长；从结识志同道合的伙伴，到探索无限可能的未来，UFCSA 始终与你一路同行。",
  ],
  quote: ["More than a student organization, we are a second home for students far from their own.",
    "我们不仅是一个学生组织，更是留学生们在异国他乡的第二个家。"],
  boardTitle: ["2026–2027 Board Members", "2026–2027 理事会成员"],
  board: Object.keys(boardPositions).map(seat),
  departmentsTitle: ["Our four departments", "四大部门"],
  departments: [
    { title: ["Event Department", "活动部"], body: ["Plans and runs our events, from the first idea to the last chair put away.", "负责活动的策划与执行，从最初的创意到散场收尾。"], details: [
      "The Event Department plans and runs UFCSA's events, including the new student welcome, Top Ten Singers, the Spring Festival Gala, team bonding and new events on the way. With each carefully designed event, we bring different cultures to campus, help everyone find a place to belong and build a community full of energy and warmth.\nSkills: Project Management, Event Planning, Creative Ideation, Team Leadership",
      "活动部负责策划和组织CSA的各类活动，包括新生见面会、十佳歌手、春节联欢晚会、团建和即将来临的新活动等。我们用一场场精心设计的活动，将多元文化带入校园，让每个人都能在这里找到归属感，营造一个充满活力与温度的团体。\nSkills: Project Management, Event Planning, Creative Ideation, Team Leadership"], image: "", alt: ["", ""] },
    { title: ["Tech Department", "技术部"], body: ["Builds and looks after this website and the tools behind our events.", "开发并维护学联网站，为各项活动提供技术支持。"], details: [
      "The Tech Department is UFCSA's technical support team. We are rebuilding and managing our official website with new features and interactive elements, and we set up and support the equipment at large events. No experience needed: if you're interested, you can join! We often work on projects together and learn by doing. You'll gain real development experience, build a strong portfolio and add solid projects to your résumé, while helping every UFCSA event run better.\nSkills: Web Development, UI/UX Design, AI Programming, Technical Support, Troubleshooting",
      "技术部是CSA的技术支持团队，负责重新开发和管理我们的官方网站，加入更多创新功能和互动元素。同时负责大型活动的IT设备调试和技术支持。无需经验，只要你感兴趣就可以加入！我们内部经常一起做项目，在实践中学习成长。你将积累真实的开发经验，打造出色的作品集，为你的简历增添有力的项目经历。用专业的技术手段，让CSA的每一次活动都更加精彩。\nSkills: Web Development, UI/UX Design, AI Programming, Technical Support, Troubleshooting"], image: "", alt: ["", ""] },
    { title: ["Media Department", "宣传部"], body: ["Tells our story through photography, video, design and social media.", "用摄影、视频、设计和社交媒体记录并分享学联的故事。"], details: [
      "The Media Department is our largest department. Its two branches grow UFCSA's reach: one runs our social media and WeChat articles, and the other makes posters and videos for large events and covers them with photography and filming. As the face of UFCSA, we show our events and culture in many forms, so more people get to know us and join in.\nSkills: Social Media Marketing & Management, Photography, Graphic Design, Video Production",
      "宣传部是我们最大的部门，分为两个分支，负责提升CSA的影响力。一个分支负责社交媒体运营和微信推文制作，一个分支负责大型活动的宣传海报、视频以及现场摄影摄像。我们以多样化的形式展示CSA的精彩活动和文化魅力，作为CSA的形象大使，让更多人了解并参与我们的组织。\nSkills: Social Media Marketing & Management, Photography, Graphic Design, Video Production"], image: "", alt: ["", ""] },
    { title: ["PR Department", "外联部"], body: ["Connects UFCSA with sponsors, local businesses and other organizations.", "联络赞助商、本地商家与其他组织，拓展对外合作。"], details: [
      "The PR Department handles outreach and partnerships, building the bridge between UFCSA and the wider community. We look for sponsors such as restaurants, supermarkets and banks, work with other campus organizations on joint events, and bring in outside resources such as online course platforms. It suits students who want to build a network across many organizations. You'll sharpen your business communication and grow UFCSA's reach.\nSkills: Business Development, Partnership Management, Negotiation, Networking",
      "外联部主要负责对外联系和合作，为CSA搭建与外界沟通的桥梁。我们积极寻找企业赞助（餐厅、超市、银行等），与其他校内组织沟通活动协作，并引入外部资源（网课平台等校外合作）。适合想要在多个组织建立network的同学，在这里你将提升商务沟通能力，扩大组织的社会影响力。\nSkills: Business Development, Partnership Management, Negotiation, Networking"], image: "", alt: ["", ""] },
  ],
  joinAction: ["Join UFCSA", "加入学生会"],
  joinLink: "https://forms.gle/AGWM2Vo57nWd8RD26",
  clubsTitle: ["10+ affiliated clubs", "10+ 附属社团"],
  clubsBody: ["Whatever you love doing, there are people here who love it too.", "无论你热爱什么，这里都有志同道合的伙伴。"],
  clubsAction: ["Ask about joining a club", "咨询加入社团"],
  clubs: [
    { ...item("EFGH · UF Chinese Band", "EFGH · UF 中文乐队", "EFGH is short for “Escape from Grey House”: a band of music lovers who arrange songs, rehearse, perform and try out new styles together. Singers, guitarists, bassists, keyboard players, drummers and anyone with another instrument are welcome. If you love music and want to play with fun people, come and join.",
      "EFGH 取自“Escape from Grey House”，是一支由热爱音乐的小伙伴组成的乐队。我们一起排歌、演出，尝试不同的音乐风格。主唱、吉他、贝斯、键盘、鼓手，或是会其他乐器的你，只要喜欢音乐、想和一群有趣的人玩乐队，都欢迎加入！") },
    { ...item("Meteor.S Dance Crew", "Meteor.S 舞团", "UF’s K-pop dance crew, dancing together since 2016. We perform K-pop, modern and traditional Chinese dance, and hold a workshop every Friday at 7:15 in the Reitz Union Dance Studio.",
      "佛大 K-pop 舞团，成立于 2016 年。我们跳 K-pop、现代舞，也跳中国传统舞。每周五 7:15 在 Reitz Union 舞蹈室开设舞蹈工作坊。"),
      socials: [instagram("meteor.s_"), { icon: "link", name: "linktr.ee/meteor.sdancecrew", link: "https://linktr.ee/meteor.sdancecrew" }] },
    { ...item("Cing A Cappella Club", "嗣音阿卡贝拉人声乐团", "No instruments and no backing track, only harmony and beatboxing. Founded in 2016, Cing brings together sopranos, altos, tenors, basses and beatboxers. We meet regularly to learn music theory, sound engineering and music production. Everyone who loves music is welcome.",
      "无乐器、无伴奏，只用和声与 B-box 完成的纯人声合唱。嗣音成立于 2016 年，汇聚男女高、中、低音和 B-boxer，定期一起学习乐理、音响技术和音乐制作。欢迎每一位热爱音乐的朋友。"),
      socials: [instagram("cingacappella")] },
    { ...item("UF Chinese Ensemble (ICE)", "ICE 民乐社", "ICE, the Instrumental Chinese Ensemble, has shared Chinese music and culture at UF since 2016. We play traditional Chinese instruments and bring their sound to the stage.",
      "ICE 民乐社（Instrumental Chinese Ensemble）成立于 2016 年。我们在佛大演奏民族乐器，用音乐弘扬传统文化。"), socials: [instagram("uf.ice")] },
    item("Board Game & Murder Mystery Group", "桌游剧本杀群", "Gather a table, pick a game or a script, and see who cracks the case first.", "凑一桌人，选一款桌游或一个剧本，看看谁先找到真相。"),
    { ...item("UFCSA Basketball Team", "UFCSA 篮球队", "A team of Chinese students in Gainesville who love the game. We play together, travel to tournaments every year, and make friends with players from all over.",
      "一支由甘村华人学生组成的篮球队。平时一起打球，每年奔赴各地参加比赛，以球会友，结识来自各地的球友。"), socials: [instagram("ufcsacb")] },
    { ...item("Gainesville Chinese Soccer Club", "甘城华人足球社", "Community and sportsmanship on the field. We play casual pickup games at Maguire Field on Saturdays and travel to an East Coast tournament every year.",
      "以球会友，重在参与和体育精神。每周六在 Maguire Field 踢友谊赛，每年还会组队参加美东地区的比赛。"), socials: [instagram("gnvchinesesoccer")] },
    item("Badminton Club", "羽毛球社", "Singles or doubles, first-timers and regulars alike.", "单打双打都可以，新手和老将都欢迎。"),
    item("Esports Club", "电竞社", "Queue up with teammates who live down the road, not across the map.", "和身边的同学组队开黑，从线上打到线下。"),
    { ...item("Chinese Christian Student Association (UF CCSA)", "华人基督徒学生会（UF CCSA）", "A Gainesville community built on friends, shared meals and faith. Members follow Jesus together and hope to be salt and light on campus.",
      "甘村的信仰社群，以友谊、聚餐和信仰相聚。大家一起跟随耶稣，愿在校园里作盐作光。"), socials: [instagram("ufccsa")] },
  ],
  eventsTitle: ["A year with UFCSA", "年度活动"],
  eventsBody: ["Every year we plan a full calendar of campus events, because studying abroad is about more than class. They are a place to show who you are, make friends and share what you love.",
    "每一年，UFCSA 都会精心策划并举办丰富多彩的校园活动，让你的留学生活不止于课堂。我们致力于为每一位同学打造展示自我、结交好友、释放热爱的平台。"],
  majorTitle: ["Signature annual events", "年度大型活动"],
  major: [
    event("Welcome Party", "开学迎新会", "Meet your new friends at the start of the year.", "新学期的第一站，认识新朋友。",
      "New to UF, or just new to UFCSA? Start here. Meet the board, find out what each department and club does, and leave with a few people to have lunch with.",
      "刚到佛大，或是第一次接触学联？就从这里开始。认识学联成员，了解各部门和社团，也认识几个可以一起吃饭的新朋友。"),
    event("Mid-Autumn Gala", "中秋晚会", "Share the full moon with the people around you.", "月圆之夜，与身边的人共度佳节。",
      "Mid-Autumn is a night for reunion. When home is an ocean away, we spend it together.",
      "中秋是团圆的日子。家在大洋彼岸，我们就在佛大一起过节。"),
    event("Spring Festival Gala", "春节联欢晚会", "Ring in the Lunar New Year with a night of performances.", "歌舞齐聚，一起在佛大过大年。",
      "Our clubs and members take the stage to welcome the Lunar New Year. Come to watch, perform or help behind the scenes.",
      "社团和同学们登台演出，一起迎接农历新年。欢迎来看演出、报名表演，或到幕后帮忙。"),
    event("Top Ten Singers", "十佳歌手大赛", "Take the microphone and let the campus hear you.", "拿起话筒，让全校听见你的声音。",
      "A singing competition for anyone at UF who loves to sing. Enter on your own, or come and cheer for your friends.",
      "面向所有热爱唱歌的佛大同学。欢迎报名参赛，也欢迎来现场为朋友加油。"),
    event("Esports Tournament", "电竞大赛", "Bring your team and play for the title.", "带上你的战队，向冠军发起冲击。",
      "Form a team or join one, then play your way through to the final.",
      "自己组队或加入队伍，一路打进决赛。"),
  ],
  otherTitle: ["More to join", "其他活动"],
  other: [
    event("River Tubing", "户外漂流", "An afternoon floating down a clear Florida spring.", "在清澈的佛州泉水里漂一个下午。"),
    event("Board Game Night", "桌游夜", "Pull up a chair. Someone will teach you the rules.", "拉把椅子坐下，不会玩也有人教。"),
    event("Photography Contest", "摄影大赛", "Show us Gainesville through your lens.", "用镜头记录你眼中的盖恩斯维尔。"),
    event("Basketball Tournament", "篮球比赛", "Bring a team or find one on the court.", "带队参赛，或到场上找队友。"),
    event("Badminton Tournament", "羽毛球比赛", "Singles, doubles and a lot of noise from the sidelines.", "单打、双打，还有场边的加油声。"),
  ],
});

// The clubs that sent their own introduction and account, by a word in the English name.
export const clubKinds = [/efgh|\bband\b/i, /meteor|\bdance/i, /cappella/i, /chinese music|ensemble/i, /basketball/i, /soccer|football/i, /christian|ccsa/i];
const kindOf = (entry) => clubKinds.findIndex((words) => words.test(entry.title[0]));
const firstTexts = [
  ["Traditional Chinese instruments, played together an ocean away from home.", "在大洋彼岸，用传统乐器奏响熟悉的乡音。"],
  ["Find a team, find a court and play.", "找到队友，找到球场，一起上场。"],
];
// The club's Instagram, then the other accounts the board added.
const withOwn = (now, club) => [...now.socials, ...(club.socials || []).filter(({ icon, link }) => icon !== "instagram" && !now.socials.some((entry) => entry.link === link))].slice(0, aboutLimits.clubSocials);
// A page saved before then gets them once and keeps its pictures and other accounts. After that the editors' version stays.
function introduceClubs(clubs) {
  const latest = newAboutPage().clubs, told = latest.filter((club) => kindOf(club) >= 0);
  if (!clubs.length) return clubs;
  if (clubs.some((club) => told.some(({ body }) => body.some((text, i) => text === club.body[i])))) {
    // These two sent theirs later. A text the board has rewritten stays.
    const later = clubs.map((club) => {
      const now = firstTexts.some((body) => body.every((text, i) => text === club.body[i])) && told.find((entry) => kindOf(entry) === kindOf(club));
      return now ? { ...club, title: now.title, body: now.body, socials: withOwn(now, club) } : club;
    });
    return later.every((club, i) => club === clubs[i]) ? clubs : later;
  }
  const known = new Set();
  const updated = clubs.map((club) => {
    const kind = kindOf(club), now = kind >= 0 && !known.has(kind) && told.find((entry) => kindOf(entry) === kind);
    if (!now) return club;
    known.add(kind);
    return { ...club, title: now.title, body: now.body, ...((now.socials || club.socials) && { socials: now.socials ? withOwn(now, club) : club.socials }) };
  });
  return [...updated, ...told.filter((club) => !known.has(kindOf(club)))].slice(0, Math.max(clubs.length, aboutLimits.clubs));
}

// The default department an entry began as, also when an editor renamed it.
const departmentOf = ({ title, body }) => newAboutPage().departments.findIndex((entry) => title[0] === entry.title[0]
  || body.some((text, i) => text && (text === entry.body[i] || text === entry.details[i])));
// Rendered 3D scenes, not photographs, stand in until a department has a photo.
const departmentArt = ["event", "tech", "media", "pr"];
const departmentPicture = (entry) => { const name = departmentArt[departmentOf(entry)]; return name ? `<img src="/art/department-${name}.webp" alt="" width="720" height="720" loading="lazy">` : ""; };

// The Chinese names these two departments had before. The English names stayed the same.
const renamed = { "Media Department": ["媒体部", "宣传部"], "Media Department Lead": ["媒体部部长", "宣传部部长"], "PR Department": ["公关部", "外联部"], "PR Department Lead": ["公关部部长", "外联部部长"] };
const upToDate = (entry) => {
  const [before, after] = renamed[entry.title[0]] || [];
  return before && entry.title[1] === before ? { ...entry, title: [entry.title[0], after] } : entry;
};
// A page saved with the old names shows the new ones, and keeps them the next time it is saved.
export function aboutPageFor(data) {
  const about = data.aboutPage;
  if (!about) return newAboutPage();
  // Pages saved before departments had introductions get them, also for a department an editor renamed.
  const { departments: latest } = newAboutPage();
  const introduced = (entry) => {
    const now = latest[departmentOf(entry)];
    if (!now) return entry;
    const body = entry.body.map((text, i) => text === now.details[i] ? now.body[i] : text);
    return entry.details && body.every((text, i) => text === entry.body[i]) ? entry : { ...entry, body, details: entry.details || now.details };
  };
  const board = about.board.map(upToDate), departments = about.departments.map((entry) => introduced(upToDate(entry)));
  const clubs = introduceClubs(about.clubs);
  return clubs === about.clubs && [...about.board, ...about.departments].every((entry, i) => entry === [...board, ...departments][i]) ? about : { ...about, board, departments, clubs };
}

// Plain text for Ask UFCSA.
export function aboutText(data, index) {
  const about = aboutPageFor(data);
  const names = (items) => items.map((entry) => entry.title[index]).join(index ? "、" : ", ");
  return {
    summary: about.story[index],
    full: [
      about.title[index],
      ...about.milestones.map((entry) => entry.year + ": " + entry.body[index]),
      about.story[index], about.quote[index],
      about.boardTitle[index] + ": " + about.board.filter((entry) => entry.name.trim()).map((entry) => entry.title[index] + " " + entry.name).join("; "),
      about.departmentsTitle[index] + ": " + names(about.departments),
      about.clubsTitle[index] + ": " + names(about.clubs),
      about.majorTitle[index] + ": " + names(about.major),
      about.otherTitle[index] + ": " + names(about.other),
      ...[...about.major, ...about.other].map((entry) => [entry.title[index], entry.when?.[index], entry.details?.[index]].filter(Boolean).join(" · ")),
    ].filter(Boolean).join("\n"),
  };
}

const person = `<svg viewBox="0 0 80 80" fill="currentColor" aria-hidden="true"><circle cx="40" cy="32" r="14"/><path d="M12 80c2-19 13-28 28-28s26 9 28 28z"/></svg>`;

// The logo is a cube seen from one corner. These are its three faces, laid flat.
const face = (matrix, paths) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="matrix(${matrix})">${paths.map(([fill, d]) => `<path fill="${fill}" d="${d}"/>`).join("")}</g></svg>`;
const blue = "#284582", red = "#d9212b", dark = "#35282e";
const logoFaces = {
  left: face(".5319 -.2762 0 .4808 -101.06 -90.3", [[red, "M190 317Q190 297 209 307L361 395Q379 405 378 428V436Q378 453 358 443L249 381Q231 372 231 391V471Q231 492 251 504L362 565Q379 575 378 595V604Q378 620 360 610L208 525Q190 515 190 494Z"]]),
  front: face(".5405 .2807 0 .4808 -205.4 -302.8", [
    [blue, "M402 591V429Q402 407 422 394L544 324Q565 310 565 333V347Q565 362 548 371L465 418Q443 429 443 450V459Q443 477 462 468L544 423Q565 410 565 433V441Q565 458 549 467L462 514Q443 524 443 543V561C443 588 402 617 402 591Z"],
    [red, "M525 520V355Q525 334 545 323Q565 311 565 332V493C565 519 525 546 525 520Z"],
    [dark, "M525 384V355Q525 334 545 323Q565 311 565 332V347Q565 362 548 371Z"], [dark, "M525 480V433L544 423Q565 410 565 433V441Q565 458 549 467Z"]]),
  top: face(".2667 .2667 -.4673 .4673 87.2 -188.5", [
    [blue, "M223 278 360 198C385 184 420 202 396 217L302 271C280 285 307 306 337 294L429 239C453 224 497 249 472 262L336 341Q318 350 300 341L224 298Q208 289 223 278Z"],
    [red, "M468 283 429 261Q414 251 430 240Q450 227 473 241L547 285Q563 295 547 305L412 384C389 398 344 379 368 362L468 303Q480 293 468 283Z"],
    [dark, "M451 273 429 261Q414 251 430 240Q450 227 473 241Q488 253 472 262Z"]]),
};

// The Board folder's pictures. Until it has some, the photos already on the About page, or the site's own.
function wallPhotos(data, about, images) {
  const library = (data.boardPhotos || []).filter((src) => /^\/media\/[a-z0-9/-]+$/.test(src));
  if (library.length) return library.map((src) => ({ src }));
  const chosen = [about.image || data.about.image, ...about.board.map(({ image }) => image)].filter(Boolean);
  return [...new Set([...chosen, ...(chosen.length > 2 ? [] : ["/campus.jpg", "/1.jpg", "/2.jpg", "/3.jpg"])])].map((image) => ({ src: images[image] || image }));
}

export function aboutHtml(data, { lang, marker, heading, tr, esc, photo, contact, images = {} }) {
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const about = aboutPageFor(data);
  const paragraphs = (pair) => tr(pair).split(/\n+/).filter((line) => line.trim()).map((line) => `<p>${line}</p>`).join("");
  // The logo marks where a photo will go.
  const picture = (entry) => photo(entry) || `<span class="about-no-photo"><img src="/csa.svg" alt=""></span>`;
  const year = (entry) => entry ? `<strong>${esc(entry.year)}</strong><span>${tr(entry.body)}</span>` : "<strong>UFCSA</strong>";
  const middle = (about.major.length - 1) / 2, joinLink = about.joinLink ?? newAboutPage().joinLink;

  return `<div id="about" class="about" ${marker}>
    ${boardWallHtml(wallPhotos(data, about, images), lang, heading)}
    <section class="about-wrap about-story" data-builder-section="about:story">
      <div class="about-story-text">
        <h2>${tr(about.title)}</h2>
        ${about.milestones.length ? `<ol>${about.milestones.map((entry) => `<li><strong>${esc(entry.year)}</strong> ${tr(entry.body)}</li>`).join("")}</ol>` : ""}
        <h3>${tr(about.storyTitle)}</h3>
        ${paragraphs(about.story)}
      </div>
      <div class="about-cube-side">
        <div class="about-cube-stage" tabindex="0" role="group" aria-label="${t("UFCSA logo cube. Drag it or use the arrow keys to turn it.", "学联标志立方体，可拖动或用方向键旋转。")}">
          <div class="about-cube" aria-hidden="true">
            <div class="is-front">${logoFaces.front}</div><div class="is-left">${logoFaces.left}</div><div class="is-top">${logoFaces.top}</div>
            <div class="is-right">${year(about.milestones[0])}</div><div class="is-back">${year(about.milestones[1])}</div><div class="is-bottom"><strong>UFCSA</strong></div>
          </div>
        </div>
        <p class="about-cube-hint">${tr(textOf(data, "cubeHint"))}</p>
      </div>
      ${tr(about.quote) ? `<blockquote>${tr(about.quote)}</blockquote>` : ""}
    </section>
    ${about.board.length ? `<section class="about-wrap about-board" data-builder-section="about:board">
      <h2>${tr(about.boardTitle)}</h2>
      <ul>${about.board.map((entry, i) => `<li data-tilt data-builder-item="board-${i}">
        <div class="about-window"><div>${photo(entry) || person}</div></div>
        <h3>${entry.name.trim() ? esc(entry.name) : tr(textOf(data, "boardOpen"))}</h3>
        <p>${tr(entry.title)}</p></li>`).join("")}</ul>
    </section>` : ""}
    ${about.departments.length ? `<section class="about-departments" data-builder-section="about:departments"><div class="about-wrap">
      <h2>${tr(about.departmentsTitle)}</h2>
      <ul class="about-screen">${about.departments.map((entry, i) => `<li data-builder-item="departments-${i}">
        <div class="about-picture">${photo(entry) || departmentPicture(entry) || picture(entry)}</div>
        <div><h3>${tr(entry.title)}</h3>${paragraphs(entry.body)}
        ${tr(entry.details) ? `<button type="button" class="about-more" aria-haspopup="dialog" aria-label="${tr(textOf(data, "aboutMore"))}: ${tr(entry.title)}" data-about-event="departments-${i}">${tr(textOf(data, "aboutMore"))} <span aria-hidden="true">→</span></button>` : ""}</div></li>`).join("")}</ul>
      ${joinLink ? `<a class="btn about-join" href="${esc(joinLink)}" target="_blank" rel="noopener">${tr(about.joinAction || newAboutPage().joinAction)} <span aria-hidden="true">→</span></a>` : ""}
    </div></section>` : ""}
    ${about.clubs.length ? `<section class="about-wrap about-clubs" data-builder-section="about:clubs">
      <h2>${tr(about.clubsTitle)}</h2><p class="about-note">${tr(about.clubsBody)}</p>
      ${about.clubs.map((entry, i) => `${i ? `<svg class="about-thread" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M20 0C20 70 80 30 80 100"/></svg>` : ""}
      <article class="about-club" data-builder-item="clubs-${i}"><div class="about-picture" data-tilt>${picture(entry)}</div>
        <div><h3>${tr(entry.title)}</h3>${paragraphs(entry.body)}</div></article>`).join("")}
      <a class="about-ask" href="${contact}">${tr(about.clubsAction || newAboutPage().clubsAction)} <span aria-hidden="true">→</span></a>
    </section>` : ""}
    ${about.major.length || about.other.length ? `<section class="about-events" data-builder-section="about:events"><div class="about-wrap">
      <h2>${tr(about.eventsTitle)}</h2><div class="about-note">${paragraphs(about.eventsBody)}</div>
      ${about.major.length ? `<h3>${tr(about.majorTitle)}</h3>
      <ul class="about-fan${about.major.length > 6 ? " is-wrapped" : ""}">${about.major.map((entry, i) => `<li style="--turn:${i - middle};--drop:${(i - middle) ** 2}">
        <button type="button" aria-haspopup="dialog" data-about-event="major-${i}" data-builder-item="major-${i}"><span class="about-picture">${picture(entry)}</span><strong>${tr(entry.title)}</strong><span>${tr(entry.body)}</span></button></li>`).join("")}</ul>` : ""}
      ${about.other.length ? `<div class="about-other"><h3>${tr(about.otherTitle)}</h3>
      <ul>${about.other.map((entry, i) => `<li><button type="button" aria-haspopup="dialog" data-about-event="other-${i}" data-builder-item="other-${i}">
        <span class="about-picture">${picture(entry)}</span><strong>${tr(entry.title)}</strong><span>${tr(entry.body)}</span><b aria-hidden="true">→</b></button></li>`).join("")}</ul></div>` : ""}
    </div></section>` : ""}
  </div>`;
}

export function bindAbout(root, data, { lang, tr, esc, photo, images = {} }) {
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const about = aboutPageFor(data);
  const board = wallPhotos(data, about, images).map(({ src }) => ({ src, alt: t("UFCSA board photo", "学联理事会照片") }));
  bindBoardWall(root, board, lang, (start) => openViewer(root, board, start, t("Board photos", "理事会照片"), lang));
  for (const button of root.querySelectorAll("[data-about-event]")) button.onclick = () => {
    const [list, index] = button.dataset.aboutEvent.split("-");
    const entry = about[list][index];
    const text = tr(entry.details) || tr(entry.body);
    const dialog = document.createElement("dialog");
    dialog.className = "about-dialog";
    dialog.setAttribute("aria-labelledby", "about-event-name");
    dialog.innerHTML = `<button type="button" aria-label="${t("Close", "关闭")}">×</button>
      ${photo(entry) || (list === "departments" ? departmentPicture(entry) : "")}
      <div><h2 id="about-event-name">${tr(entry.title)}</h2>
      ${tr(entry.when) ? `<p class="about-when">${tr(entry.when)}</p>` : ""}
      ${text.split(/\n+/).filter((line) => line.trim()).map((line) => `<p>${line}</p>`).join("").replace(/<p>(Skills|技能)\s*[:：]\s*(.*?)<\/p>/, '<p class="about-skills"><b>$1</b>$2</p>')}
      ${/^https:\/\//i.test(entry.link || "") ? `<a class="btn" href="${esc(entry.link)}" target="_blank" rel="noopener noreferrer">${tr(textOf(data, "aboutMore"))} <span aria-hidden="true">↗</span></a>` : ""}</div>`;
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.onclick = (event) => { if (event.target === dialog) dialog.close(); };
    dialog.onclose = () => dialog.remove();
    root.append(dialog);
    dialog.showModal();
  };

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still && matchMedia("(hover: hover)").matches) for (const card of root.querySelectorAll("[data-tilt]")) {
    card.onpointermove = (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--tilt-y", ((event.clientX - box.left) / box.width - .5) * 26 + "deg");
      card.style.setProperty("--tilt-x", (.5 - (event.clientY - box.top) / box.height) * 26 + "deg");
    };
    card.onpointerleave = () => { card.style.removeProperty("--tilt-x"); card.style.removeProperty("--tilt-y"); };
  }
  bindCube(root.querySelector(".about-cube-stage"), still);
}

// Rests in the logo's own angle. It can be thrown, and settles back after a while.
function bindCube(stage, still) {
  if (!stage) return;
  const cube = stage.firstElementChild;
  const rest = { x: -35.26, y: 45 };
  let x = rest.x, y = rest.y, speedX = 0, speedY = 0, drag, frame, released = 0, settled;
  const draw = () => { cube.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`; };
  const run = () => { frame ||= requestAnimationFrame(step); };
  function step(now) {
    frame = 0;
    if (!stage.isConnected) return;
    if (!drag) {
      x = Math.max(-90, Math.min(90, x + speedX));
      y += speedY;
      speedX *= .95;
      speedY *= .95;
      if (now - released > 2500) {
        // The nearest full turn, so it never unwinds.
        const home = rest.y + Math.round((y - rest.y) / 360) * 360;
        x += (rest.x - x) * .05;
        y += (home - y) * .05;
        if (Math.abs(x - rest.x) + Math.abs(y - home) < .05) { ({ x, y } = rest); speedX = speedY = 0; draw(); return settled?.(); }
      }
    }
    draw();
    run();
  }
  const turn = (dx, dy) => {
    if (still) { x = Math.max(-90, Math.min(90, x - dy)); y += dx; return draw(); }
    speedX = -dy / 8;
    speedY = dx / 8;
    released = performance.now();
    run();
  };
  stage.onpointerdown = (event) => {
    if (event.button) return;
    drag = { x: event.clientX, y: event.clientY };
    speedX = speedY = 0;
    stage.setPointerCapture(event.pointerId);
  };
  stage.onpointermove = (event) => {
    if (!drag) return;
    speedY = (event.clientX - drag.x) * .5;
    speedX = -(event.clientY - drag.y) * .5;
    x = Math.max(-90, Math.min(90, x + speedX));
    y += speedY;
    drag = { x: event.clientX, y: event.clientY };
    draw();
  };
  stage.onpointerup = stage.onpointercancel = () => {
    if (!drag) return;
    drag = undefined;
    released = performance.now();
    if (still) speedX = speedY = 0;
    else run();
  };
  stage.onkeydown = (event) => {
    const move = { ArrowLeft: [-45, 0], ArrowRight: [45, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[event.key];
    if (!move) return;
    event.preventDefault();
    turn(...move);
  };
  draw();
  if (still) return;
  // Every few seconds, while on screen and left alone, it suddenly spins once around.
  let visible = false, timer, way = 1;
  function wait(delay) {
    clearTimeout(timer);
    if (visible) timer = setTimeout(spin, delay);
  }
  function spin() {
    if (!stage.isConnected || !visible || drag || frame) return;
    // Slowing by 5% a frame, a speed of 18 adds up to one full turn.
    speedY = 18 * way;
    way = -way;
    released = performance.now() - 1000;
    run();
  }
  settled = () => wait(2000);
  new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    if (!frame && !drag) wait(400);
  }, { threshold: .6 }).observe(stage);
}
