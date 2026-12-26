// The About page. Sites use these defaults until someone edits the page in the website editor.
const item = (en, zh, enBody = "", zhBody = "", image = "") => ({ title: [en, zh], body: [enBody, zhBody], image, alt: ["", ""] });
const member = (en, zh) => ({ title: [en, zh], name: "", image: "", alt: ["", ""] });

export const aboutLimits = { milestones: 8, board: 40, departments: 12, clubs: 30, major: 20, other: 30 };

export const newAboutPage = () => ({
  // Chinese titles wrap only at spaces, so the space marks the line break.
  title: ["University of Florida Chinese Student Association", "佛罗里达大学 中国学生会"],
  lead: ["The largest and best-resourced Chinese student association at UF, and a second home for students far from their own.",
    "佛罗里达大学规模最大、资源最丰富的华人学生会，也是留学生们在异国他乡的第二个家。"],
  // Photos are added in the website editor. Each one has a placeholder until then.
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
  board: [
    member("President", "主席"),
    member("Vice President", "副主席"),
    member("Treasurer", "财务"),
    member("Secretary", "秘书"),
    member("Event Department Lead", "活动部部长"),
    member("Tech Department Lead", "技术部部长"),
    member("Media Department Lead", "媒体部部长"),
    member("PR Department Lead", "公关部部长"),
  ],
  departmentsTitle: ["Our four departments", "四大部门"],
  departments: [
    { title: ["Event Department", "活动部"], body: ["Plans and runs our events, from the first idea to the last chair put away.", "负责活动的策划与执行，从最初的创意到散场收尾。"] },
    { title: ["Tech Department", "技术部"], body: ["Builds and looks after this website and the tools behind our events.", "开发并维护学联网站，为各项活动提供技术支持。"] },
    { title: ["Media Department", "媒体部"], body: ["Tells our story through photography, video, design and social media.", "用摄影、视频、设计和社交媒体记录并分享学联的故事。"] },
    { title: ["PR Department", "公关部"], body: ["Connects UFCSA with sponsors, local businesses and other organizations.", "联络赞助商、本地商家与其他组织，拓展对外合作。"] },
  ],
  clubsTitle: ["10+ affiliated clubs", "10+ 附属社团"],
  clubsBody: ["Whatever you love doing, there are people here who love it too.", "无论你热爱什么，这里都有志同道合的伙伴。"],
  clubs: [
    item("EFGH Band", "EFGH 乐队", "Our Chinese band. Guitars, drums and vocals, with songs you already know by heart.", "学联的中文乐队。吉他、鼓点与人声，把熟悉的旋律带上佛大的舞台。"),
    item("Dance Club", "舞蹈社", "Learn the choreography, rehearse together and step into the lights.", "一起学舞、一起排练，再一起站到聚光灯下。"),
    item("A Cappella Group", "阿卡贝拉合唱团", "No instruments, only voices finding their way into harmony.", "没有伴奏，只用人声，唱出层层叠叠的和声。"),
    item("Chinese Music Club", "民乐社", "Traditional Chinese instruments, played together an ocean away from home.", "在大洋彼岸，用传统乐器奏响熟悉的乡音。"),
    item("Board Game & Murder Mystery Group", "桌游剧本杀群", "Gather a table, pick a game or a script, and see who cracks the case first.", "凑一桌人，选一款桌游或一个剧本，看看谁先找到真相。"),
    item("Basketball Club", "篮球社", "Find a team, find a court and play.", "找到队友，找到球场，一起上场。"),
    item("Soccer Club", "足球社", "Ninety minutes on the grass is the quickest way to make friends.", "绿茵场上跑一场，是认识朋友最快的方式。"),
    item("Badminton Club", "羽毛球社", "Singles or doubles, first-timers and regulars alike.", "单打双打都可以，新手和老将都欢迎。"),
    item("Esports Club", "电竞社", "Queue up with teammates who live down the road, not across the map.", "和身边的同学组队开黑，从线上打到线下。"),
  ],
  eventsTitle: ["A year with UFCSA", "年度活动"],
  eventsBody: ["Every year we plan a full calendar of campus events, because studying abroad is about more than class. They are a place to show who you are, make friends and share what you love.",
    "每一年，UFCSA 都会精心策划并举办丰富多彩的校园活动，让你的留学生活不止于课堂。我们致力于为每一位同学打造展示自我、结交好友、释放热爱的平台。"],
  majorTitle: ["Signature annual events", "年度大型活动"],
  major: [
    item("Spring Festival Gala", "春节联欢晚会", "Ring in the Lunar New Year with a night of performances.", "歌舞齐聚，一起在佛大过大年。"),
    item("Welcome Party", "开学迎新会", "Meet your new friends at the start of the year.", "新学期的第一站，认识新朋友。"),
    item("Mid-Autumn Gala", "中秋晚会", "Share the full moon with the people around you.", "月圆之夜，与身边的人共度佳节。"),
    item("Top Ten Singers Competition", "十佳歌手大赛", "Take the microphone and let the campus hear you.", "拿起话筒，让全校听见你的声音。"),
    item("Esports Tournament", "电竞大赛", "Bring your team and play for the title.", "带上你的战队，向冠军发起冲击。"),
  ],
  otherTitle: ["More to join", "其他活动"],
  other: [
    item("River Tubing", "户外漂流", "", ""),
    item("Board Game Night", "桌游夜", "", ""),
    item("Photography Contest", "摄影大赛"),
    item("Basketball Tournament", "篮球比赛"),
    item("Badminton Tournament", "羽毛球比赛"),
  ],
});

export const aboutPageFor = (data) => data.aboutPage || newAboutPage();

// Plain text for Ask UFCSA.
export function aboutText(data, index) {
  const about = aboutPageFor(data);
  const names = (items) => items.map((entry) => entry.title[index]).join(index ? "、" : ", ");
  return {
    summary: about.story[index] || about.lead[index],
    full: [
      about.title[index], about.lead[index],
      ...about.milestones.map((entry) => entry.year + ": " + entry.body[index]),
      about.story[index], about.quote[index],
      about.boardTitle[index] + ": " + about.board.filter((entry) => entry.name.trim()).map((entry) => entry.title[index] + " " + entry.name).join("; "),
      about.departmentsTitle[index] + ": " + names(about.departments),
      about.clubsTitle[index] + ": " + names(about.clubs),
      about.majorTitle[index] + ": " + names(about.major),
      about.otherTitle[index] + ": " + names(about.other),
    ].filter(Boolean).join("\n"),
  };
}

const person = `<svg viewBox="0 0 80 80" fill="currentColor" aria-hidden="true"><circle cx="40" cy="30" r="14"/><path d="M12 76c2-18 13-27 28-27s26 9 28 27z"/></svg>`;
const departmentIcons = ["M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5 M9 15l2 2 4-4", "m8 7-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16",
  "M3 7h4l2-3h6l2 3h4v13H3z M12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8", "M8 12l4-4 4 4 M3 8l4-3 5 3 5-3 4 3v8l-9 5-9-5z"];

export function aboutHtml(data, { lang, marker, tr, esc, photo, contact }) {
  const zh = lang === "zh";
  const t = (en, cn) => zh ? cn : en;
  const about = aboutPageFor(data);
  const paragraphs = (pair) => tr(pair).split(/\n+/).filter((line) => line.trim()).map((line) => `<p>${line}</p>`).join("");
  // The logo marks where a photo will go.
  const picture = (entry) => photo(entry) || `<span class="about-no-photo"><img src="/csa.svg" alt=""></span>`;
  const sections = [
    ["story", t("Our story", "学联故事"), true],
    ["board", t("Board", "理事会"), about.board.length],
    ["departments", t("Departments", "部门"), about.departments.length],
    ["clubs", t("Clubs", "社团"), about.clubs.length],
    ["events", t("Events", "活动"), about.major.length || about.other.length],
  ].filter(([, , shown]) => shown);
  const has = (id) => sections.some(([key]) => key === id);

  return `<div id="about" class="about" ${marker}>
    <section class="about-hero">
      <div class="wrap about-hero-grid">
        <div>
          <p class="sponsor-kicker">${t("About us", "关于我们")}</p>
          <h1>${tr(about.title)}</h1>
          <p class="about-lead">${tr(about.lead)}</p>
          <nav class="about-jump" aria-label="${t("On this page", "本页内容")}">${sections.map(([id, label]) => `<a href="#about-${id}">${label}</a>`).join("")}</nav>
        </div>
        <div class="about-hero-photo">${photo(about, true) || `<div class="about-hero-blank" aria-hidden="true"><img src="/csa.svg" alt=""></div>`}</div>
      </div>
    </section>
    <section id="about-story" class="wrap about-section about-story">
      <div>
        <h2>${tr(about.storyTitle)}</h2>
        ${about.milestones.length ? `<ol class="about-milestones">${about.milestones.map((entry) =>
          `<li><strong>${esc(entry.year)}</strong><span>${tr(entry.body)}</span></li>`).join("")}</ol>` : ""}
      </div>
      <div class="about-story-text">${paragraphs(about.story)}${tr(about.quote) ? `<blockquote>${tr(about.quote)}</blockquote>` : ""}</div>
    </section>
    ${has("board") ? `<section id="about-board" class="about-board"><div class="wrap about-section">
      <h2>${tr(about.boardTitle)}</h2>
      <ul>${about.board.map((entry) => `<li>
        <div class="about-portrait">${photo(entry) || person}</div>
        <h3>${entry.name.trim() ? esc(entry.name) : t("To be announced", "即将公布")}</h3>
        <p>${tr(entry.title)}</p></li>`).join("")}</ul>
    </div></section>` : ""}
    ${has("departments") ? `<section id="about-departments" class="wrap about-section about-departments">
      <h2>${tr(about.departmentsTitle)}</h2>
      <ul>${about.departments.map((entry, i) => `<li>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${departmentIcons[i % departmentIcons.length]}"/></svg>
        <h3>${tr(entry.title)}</h3><p>${tr(entry.body)}</p></li>`).join("")}</ul>
    </section>` : ""}
    ${has("clubs") ? `<section id="about-clubs" class="about-clubs"><div class="wrap about-section">
      <div class="about-intro"><h2>${tr(about.clubsTitle)}</h2><p>${tr(about.clubsBody)}</p></div>
      ${about.clubs.map((entry) => `<article class="about-club"><div class="about-picture">${picture(entry)}</div>
        <div class="about-club-text"><h3>${tr(entry.title)}</h3>${paragraphs(entry.body)}</div></article>`).join("")}
      <p class="about-more"><a class="btn" href="${contact}">${t("Ask about joining a club", "咨询加入社团")} <span aria-hidden="true">→</span></a></p>
    </div></section>` : ""}
    ${has("events") ? `<section id="about-events" class="wrap about-section about-events">
      <div class="about-intro"><h2>${tr(about.eventsTitle)}</h2><p>${tr(about.eventsBody)}</p></div>
      ${about.major.length ? `<h3 class="about-group">${tr(about.majorTitle)}</h3>
      <ul class="about-major">${about.major.map((entry) => `<li>${picture(entry)}<div><h4>${tr(entry.title)}</h4>${paragraphs(entry.body)}</div></li>`).join("")}</ul>` : ""}
      ${about.other.length ? `<h3 class="about-group">${tr(about.otherTitle)}</h3>
      <ul class="about-other">${about.other.map((entry) => `<li><div class="about-picture">${picture(entry)}</div><h4>${tr(entry.title)}</h4>${paragraphs(entry.body)}</li>`).join("")}</ul>` : ""}
    </section>` : ""}
  </div>`;
}
