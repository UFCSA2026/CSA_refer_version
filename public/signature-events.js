// Signature Events on the Events page: the yearly events, each with its pictures, what happens and what there is to win.
// The wording here is where they start. Editors change it under Edit website → Events → Signature Events (`cards.signature`).
import { styleFor, styleSeal } from "./event-styles.js";

const part = (en, zh, body, bodyZh) => ({ title: [en, zh], body: [body, bodyZh] });

export const signatureEvents = () => [
  {
    title: ["Orientation", "开学迎新会"], action: ["Start of the school year", "新学期第一站"],
    image: "/campus.jpg", alt: ["Students laughing together near Century Tower", "同学们在世纪塔旁开怀大笑"],
    body: ["New to UF? Your year starts here. Meet the people behind every UFCSA club, find the campus resources you'll use all semester, then stay for a full hour of live performances.",
      "刚到佛大？新学期从这里开始。认识学联各个社团的同学，了解整个学期都用得上的校园资源，再留下来看一场整整一小时的现场演出。"],
    points: [
      part("Club & resource fair", "社团与资源展位", "For the first hour, all of our clubs set up tables, from music and dance to sports, board games and esports, alongside other UF organizations and campus resources. Collect a stamp at each table and trade them for raffle tickets.",
        "第一个小时，学联旗下所有社团集体摆台，从音乐、舞蹈到体育、桌游、电竞应有尽有，还有佛大其他组织和校园资源展位。逛展位、集印章，换取稍后的抽奖券。"),
      part("Live performances", "社团演出", "Then take a seat for an hour with the A Cappella Group, the Chinese Ensemble, the Chinese Christian Student Association, EFGH Band and Meteor.s Dance Crew.",
        "随后入场就座，欣赏一小时精彩演出：阿卡贝拉合唱团、民乐团、华人基督徒学生会、EFGH 乐队和 Meteor.s 舞团轮番登台。"),
    ],
    photos: [{ image: "/art/card-campus.webp", alt: ["Painting of Century Tower and the campus", "世纪塔与校园画卷"] }, { image: "/art/card-fair.webp", alt: ["Painting of stalls on campus", "校园摊位画卷"] }],
  },
  {
    title: ["Mid-Autumn Festival", "中秋晚会"], action: ["Under the full moon", "月圆之夜"],
    image: "/2.jpg", alt: ["A full moon over a Chinese pavilion and osmanthus blossoms", "圆月高悬，桂花与楼阁相映"],
    body: ["Mid-Autumn is a night for reunion. When home is an ocean away, we save you a seat at our table: a free dinner, a show and games with friends old and new.",
      "中秋是团圆的日子。家在大洋彼岸，我们在这里为你留一个座位：免费晚餐、精彩演出和趣味游戏，与新朋老友共度佳节。"],
    points: [
      part("Free dinner", "免费晚餐", "Come hungry. Dinner is on us.", "空着肚子来就好，这顿我们请。"),
      part("Performances", "节目演出", "Sit back and enjoy a festive show by fellow students.", "看同学们登台献艺，一起感受节日气氛。"),
      part("Festival games", "趣味游戏", "Play a few rounds and leave with new friends.", "玩上几轮游戏，认识几位新朋友。"),
    ],
    photos: [{ image: "/3.jpg", alt: ["Friends making dumplings together", "朋友们一起包饺子"] }, { image: "/art/card-reunion.webp", alt: ["Painting of a full moon over a bridge", "桥上圆月画卷"] }],
  },
  {
    title: ["Esports Competition", "电竞大赛"], action: ["Two stages, one champion", "两个阶段，一个冠军"],
    image: "/signature-esports.svg", alt: ["Illustration of two teams facing off on an esports stage around a golden trophy", "插画：两支战队在电竞舞台上对决，中央是金色奖杯"],
    body: ["Bring your squad and settle it on stage. Teams face off in several popular games, and every match moves you closer to the grand final.",
      "带上你的战队，舞台上见真章。多款热门游戏同场竞技，每一场胜利都让你离总决赛更近一步。"],
    points: [
      part("Double-elimination bracket", "双败淘汰赛", "Every team that signs up enters the bracket. Lose once and you still have a way back. Lose twice and you're out.",
        "所有报名队伍进入双败赛程。输一场，还有机会从败者组杀回来；输两场，才会被淘汰。"),
      part("Grand final", "总决赛", "The last two teams standing play each other for the title.", "最后两支队伍正面交锋，争夺冠军。"),
    ],
    photos: [{ image: "/art/card-swamp.webp", alt: ["Painting of the stadium lit up at night", "夜色中的体育场画卷"] }],
  },
  {
    title: ["Spring Festival Gala", "春节联欢晚会"], action: ["Our biggest night · 500+ guests every year", "年度最大盛典 · 每年 500+ 人到场"],
    image: "/1.jpg", alt: ["A red lion dance costume in front of lanterns", "红灯笼前的舞狮"],
    body: ["The biggest event of our year. More than 500 people come together to welcome the Lunar New Year, and everyone who walks in goes home with a goodie bag of Chinese New Year merch.",
      "全年最盛大的活动！每年都有 500 多人欢聚一堂，共迎农历新年。到场的每一位都能领取一份新春主题周边福袋。"],
    points: [
      part("New Year fair", "新春游园会", "The first hour is a fair of Chinese New Year games. Go from table to table and play them all.",
        "第一个小时是热闹的新春游园会，各式新年小游戏等你逐一挑战。"),
      part("The gala show", "晚会演出", "Then the lights go down for about an hour and a half of solos, choirs, folk and modern dance, live bands and stand-up comedy by our clubs and student performers.",
        "随后灯光暗下，约一个半小时的晚会正式开场：独唱、合唱、民族舞、现代舞、乐队、脱口秀，由社团和同学们倾情呈现。"),
    ],
    photos: [{ image: "/3.jpg", alt: ["Friends making dumplings together", "朋友们一起包饺子"] }, { image: "/art/card-night-fair.webp", alt: ["Painting of a lantern-lit night fair", "灯火通明的夜市画卷"] }],
  },
  {
    title: ["Top Ten Singers", "十佳歌手"], action: ["The stage is yours, and so is the vote", "舞台属于你，投票权也属于你"],
    image: "/signature-singers.svg", alt: ["Illustration of a microphone in the spotlight before a crowd waving light sticks", "插画：聚光灯下的麦克风与挥舞荧光棒的观众"],
    body: ["One microphone, ten finalists and a room full of voters. Sing your way to the final, or come and help decide who takes the crown.",
      "一支话筒，十位决赛选手，满场观众投票。来唱进决赛，或者来亲手选出你心中的冠军。"],
    points: [
      part("Preliminary round", "初赛", "Everyone who signs up sings for a panel of student representatives and professors. The ten highest scores go through.",
        "所有报名选手登台演唱，由学生代表和教授担任评委，得分最高的十位晋级决赛。"),
      part("Final, first song", "决赛第一轮", "All ten finalists sing, and the top five move on.", "十强选手依次献唱，前五名进入下一轮。"),
      part("Final, second song", "决赛第二轮", "The last five sing once more for the final ranking.", "五强选手演唱第二首歌，决出最终名次。"),
    ],
    photos: [{ image: "/art/card-pavilion.webp", alt: ["Painting of a pavilion under the moon", "月下亭台画卷"] }], prize: ["In the final, everyone in the audience votes, and more professors from UF's music department join the judges",
      "决赛现场，全体观众均可投票，更有多位佛大音乐系教授加入评委席"],
  },
];

// Every signature event has an address of its own on the Events page, from its English name, or its characters without one.
export const signatureAnchor = (event) => "signature-" + (event.title[0].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
  [...event.title[0].trim()].slice(0, 12).map((letter) => letter.codePointAt(0).toString(36)).join("-"));
const festivals = [/spring (?:festival|gala)|(?:chinese|lunar) new year|\b[cl]ny\b|春节|春晚|新春|农历新年/i, /mid.?autumn|moon ?(?:cake|festival)|中秋/i];
// Where a banner slide's button leads: the link chosen for it. Without one, or with one to the Events or About page as a whole,
// the signature event with the slide's name or of the same festival.
export function slideLink(events, title, link = "") {
  const page = /^(?:https:\/\/(?:www\.)?ufcsa\.org)?(?:\/(?:en|zh))?\/(?:events|about)\/?(?:#(.*))?$/i.exec(link);
  if (link && !page || events.some((event) => signatureAnchor(event) === page?.[1])) return link;
  const festival = festivals.find((name) => name.test(title.join(" ")));
  const found = events.find((event) => event.title.some((part, i) => part.trim().toLowerCase() === title[i].trim().toLowerCase())) ||
    festival && events.find((event) => festival.test(event.title.join(" ")));
  return found ? "/events#" + signatureAnchor(found) : festival && events.length ? "/events#events" : link;
}

// A deck of picture cards. The front card is the button that opens the picture; the ones behind it wait their turn (see shuffleSignature).
export function pictureDeck(shown, { name, index, list = "signature", photo, t }) {
  const card = (at) => `<button type="button" class="sig-card" data-signature="${index}" data-list="${list}" data-picture="${at}" style="--p:${at}" aria-haspopup="dialog" aria-label="${t("View photo", "查看图片")}${shown.length > 1 ? ` ${at + 1}` : ""} · ${name}"${at ? ' tabindex="-1" aria-hidden="true"' : ""}>${photo(shown[at])}</button>`;
  return shown.length ? `<div class="sig-pictures"><div class="sig-deck">${shown.map((_, at) => card(at)).join("")}</div>
      ${shown.length > 1 ? `<div class="sig-dots">${shown.map((_, at) => `<button type="button" data-sig-dot="${at}" aria-label="${t("Show photo", "显示图片")} ${at + 1} · ${name}" aria-pressed="${!at}"></button>`).join("")}</div>` : ""}</div>` : "";
}

export const signatureHtml = (events, { tr, photo, item, pictures, t }) => `<div class="sig-list">${events.map((event, i) => {
  const name = tr(event.title);
  return `<article class="sig" id="${signatureAnchor(event)}" ${item("signature", i)}>
    ${pictureDeck(pictures(event), { name, index: i, photo, t })}
    <div class="sig-words">${styleSeal(styleFor(event.title))}
      ${event.action && tr(event.action) ? `<small>${tr(event.action)}</small>` : ""}
      <h3>${name}</h3>
      ${event.body && tr(event.body) ? `<p>${tr(event.body)}</p>` : ""}
      ${event.points?.length ? `<ol>${event.points.map((point) => `<li><strong>${tr(point.title)}</strong>${tr(point.body) ? `<span>${tr(point.body)}</span>` : ""}</li>`).join("")}</ol>` : ""}
      ${event.prize && tr(event.prize) ? `<div class="sig-ticket"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z"/></svg><span>${tr(event.prize)}</span></div>` : ""}
    </div></article>`;
}).join("")}</div>`;

// Brings one picture to the front, the next one unless told which. The old front card slides out and goes to the back of the deck.
function turn(deck, to) {
  const cards = [...deck.children], count = cards.length, front = cards.findIndex((card) => !card.hasAttribute("aria-hidden"));
  const next = to ?? (front + 1) % count;
  if (count < 2 || next === front) return;
  cards.forEach((card, i) => {
    card.style.setProperty("--p", (i - next + count) % count);
    card.classList.toggle("is-leaving", i === front);
    card.tabIndex = i === next ? 0 : -1;
    if (i === next) card.removeAttribute("aria-hidden"); else card.setAttribute("aria-hidden", "true");
  });
  deck.nextElementSibling.childNodes.forEach((dot, i) => dot.setAttribute("aria-pressed", i === next));
}
const rest = 5000;
let timer;
// Every deck turns 5 seconds after its last change, unless someone is on it, it is out of sight, or motion is turned off.
export function shuffleSignature(main) {
  const due = new WeakMap(), still = matchMedia("(prefers-reduced-motion: reduce)");
  // The page can be drawn again into the same place, so only the latest timer runs.
  clearInterval(timer);
  if (main.querySelector(".sig-dots")) timer = setInterval(() => {
    if (!main.isConnected) return clearInterval(timer);
    const now = performance.now(), away = document.hidden || still.matches || document.querySelector("dialog[open]");
    for (const deck of main.querySelectorAll(".sig-deck")) {
      const { top, bottom } = deck.getBoundingClientRect();
      if (away || !due.has(deck) || bottom < 60 || top > innerHeight - 60 || deck.parentNode.matches(":hover, :has(:focus-visible)")) due.set(deck, now + rest);
      else if (now >= due.get(deck)) { turn(deck); due.set(deck, now + rest); }
    }
  }, 200);
  return (dot) => {
    const deck = dot.closest(".sig-pictures").firstElementChild;
    turn(deck, Number(dot.dataset.sigDot));
    due.set(deck, performance.now() + rest);
  };
}
