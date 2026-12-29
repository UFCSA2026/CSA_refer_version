// The look of each kind of event: its paper, ink and edge colours, and the words that choose it.
// Its picture is public/art/event-<key>.webp, drawn by tools/event-art.py.
// An event keeps the design chosen in the editor; without one, words in its title pick it.
// Order matters: the first entry whose words match wins.
const style = (en, zh, [paper, ink, edge], words) => ({ name: [en, zh], paper, ink, edge, words });
export const eventStyles = {
  lunar: style("Lunar New Year", "春节", ["#ffefe4", "#8a1210", "#b3211a"], /lunar|new year|spring festival|春节|新年|过年|除夕|春晚/i),
  lantern: style("Lantern Festival", "元宵灯会", ["#fff2d6", "#7c2d08", "#b8450b"], /lantern|元宵|灯会|灯谜|花灯/i),
  moon: style("Mid-Autumn", "中秋", ["#e9edf6", "#1c2f63", "#3f5590"], /mid-?autumn|moon|中秋|月饼|赏月/i),
  dragonboat: style("Dragon Boat", "端午龙舟", ["#e2f5ed", "#0b4a3c", "#0f6b55"], /dragon ?boat|端午|龙舟|粽/i),
  halloween: style("Halloween", "万圣节", ["#f3eaf0", "#472449", "#77436f"], /halloween|spooky|haunted|costume|万圣|鬼屋/i),
  winter: style("Winter holidays", "冬日节庆", ["#e8f3fa", "#124a5c", "#1b6a80"], /christmas|holiday|winter|snow|圣诞|冬|雪/i),
  graduation: style("Graduation", "毕业", ["#f0edfb", "#2b2166", "#43349a"], /graduat|commencement|毕业/i),
  gameday: style("Gators game day", "Gators 比赛日", ["#ffeee3", "#0a2a7a", "#0a2a7a"], /tailgate|football|game ?day|go gators|gators? (?:game|vs)|gators? sports? day|橄榄球|校运会/i),
  boardgame: style("Board games & mahjong", "桌游麻将", ["#f5f1e4", "#17324f", "#2b5d46"], /board ?game|game night|mah-?jong|poker|chess|trivia|桌游|麻将|狼人杀|棋|扑克|剧本杀/i),
  hotpot: style("Hotpot & BBQ", "火锅烧烤", ["#ffe9df", "#8a1f0c", "#b82e12"], /hot ?pot|bbq|barbecue|cookout|火锅|烧烤|烤肉|麻辣/i),
  valentine: style("Valentine's & matchmaking", "情人节联谊", ["#ffecef", "#86182f", "#b52a48"], /valentine|matchmak|speed dat|blind date|情人节|七夕|非诚勿扰|相亲/i),
  tea: style("Tea & boba", "奶茶茶会", ["#f7eee0", "#53351c", "#7a4e2b"], /\btea\b|boba|bubble tea|coffee|奶茶|茶|咖啡/i),
  dumpling: style("Dumplings & food", "饺子美食", ["#fff5e6", "#6b3a12", "#93501a"], /dumpling|cook|food|potluck|dinner|brunch|lunch|饺子|包子|美食|聚餐|做饭|烹饪|小吃/i),
  movie: style("Movie night", "电影之夜", ["#ebecef", "#1d2233", "#4a5268"], /movie|film|screening|电影|观影/i),
  music: style("Karaoke & music", "K歌音乐", ["#f3e9ff", "#47207a", "#6a33a8"], /karaoke|ktv|sing(?:ing|er|\b)|a ?cappella|concert|music|\bband\b|k歌|卡拉|合唱|阿卡贝拉|音乐|唱|歌/i),
  stage: style("Gala & performance", "晚会演出", ["#fff1ec", "#7a1230", "#a31a41"], /gala|show\b|perform|danc|talent|theat|opera|drama|晚会|演出|舞|表演|戏|话剧/i),
  market: style("Fair & night market", "市集游园", ["#fff0da", "#7a2c0c", "#b5430f"], /market|\bfair\b|bazaar|carnival|夜市|市集|集市|游园|摆摊/i),
  sports: style("Sports", "体育运动", ["#e6f4ff", "#0d3f66", "#14608f"], /basketball|badminton|soccer|volleyball|ping ?pong|table tennis|pickleball|sport|tournament|marathon|\brun\b|球|运动|跑步|比赛/i),
  beach: style("Beach day", "沙滩海边", ["#e4f4f5", "#0c4654", "#146c80"], /beach|沙滩|海边|海滩/i),
  outdoor: style("Trips & outdoors", "出游户外", ["#ebf6e3", "#244d18", "#3b7027"], /\btrip\b|hik|picnic|camp(?:ing|fire)|springs\b|\blake\b|outing|kayak|tubing|郊游|爬山|野餐|露营|出游|旅行|漂流|徒步/i),
  welcome: style("Welcome & orientation", "迎新", ["#fff3dc", "#0b3a75", "#0b55a5"], /orientation|welcome|freshm|new student|迎新|新生|见面会|开学/i),
  recruit: style("Recruitment & meetings", "招新大会", ["#e7eeff", "#1c2f7a", "#2c46b0"], /audition|recruit|interview|general body|meeting|\bgbm\b|club fair|招新|招募|面试|大会|会议/i),
  study: style("Study session", "自习复习", ["#f3f1ea", "#2f3b4a", "#4a5a70"], /study|finals|tutor|library|exam|自习|学习|考试|复习/i),
  art: style("Arts & crafts", "艺术创作", ["#fbf0e2", "#5a2a1a", "#a3482a"], /\barts?\b|crafts?\b|paint|pottery|drawing|艺术|绘画|画画|陶艺|手工/i),
  photo: style("Photography", "摄影", ["#eef0ea", "#26352f", "#4b6358"], /photo|摄影|拍照|写真/i),
  career: style("Career & talks", "职业讲座", ["#ecf1f6", "#16324a", "#24516f"], /career|resume|workshop|network|intern|speaker|panel|lecture|\btalk\b|求职|职业|简历|讲座|分享会|实习/i),
  volunteer: style("Volunteering", "志愿公益", ["#ffecf1", "#86203f", "#b02d55"], /volunteer|donat|charity|fundrais|clean ?up|义工|志愿|公益|捐|义卖/i),
  culture: style("Chinese culture & crafts", "传统文化", ["#faf5e8", "#2b2b2b", "#8c2a1c"], /calligraph|hanfu|paper ?cut|cultur|qipao|kung ?fu|书法|汉服|剪纸|文化|国画|旗袍|古风/i),
  party: style("Party & social", "派对联谊", ["#ffeffa", "#7d1763", "#a52383"], /party|mixer|social|formal|birthday|派对|舞会|联谊|交友|生日|聚会/i),
  classic: style("UFCSA classic", "学联经典", ["#edf3fc", "#09285a", "#174887"], null),
};

export const validEventStyle = (value) => typeof value === "string" && Object.hasOwn(eventStyles, value);
export function styleFor(title) {
  const words = (title || []).join(" ");
  return Object.keys(eventStyles).find((key) => eventStyles[key].words?.test(words)) || "classic";
}
export const styleOf = (item) => validEventStyle(item.style) ? item.style : styleFor(item.title);
// Each kind of event is marked with a carved seal of one character.
const seals = { lunar: "春", lantern: "灯", moon: "月", dragonboat: "舟", halloween: "夜", winter: "冬", graduation: "毕", gameday: "鳄", boardgame: "弈", hotpot: "锅", tea: "茶", dumpling: "食", movie: "影", music: "歌", stage: "演", market: "市", sports: "赛", valentine: "缘", photo: "摄", beach: "海", art: "艺", outdoor: "游", welcome: "迎", recruit: "聚", study: "学", career: "业", volunteer: "善", culture: "文", party: "乐", classic: "联" };
export const styleSeal = (key) => `<svg class="ev-seal" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 5.500Q3.500 2.500 7 3L19 2.300 33 3.200Q37.500 2.800 37 7L37.800 19 37 33.500Q37.400 37.600 33 37L20 37.800 7 37Q2.300 37.500 3 33L2.200 20Z" fill="#a8231c"/><path d="M6 6.500 20 5.600 34 6.400 34.500 20 33.700 33.800 20 34.500 6.300 33.700 5.500 20Z" fill="none" stroke="#fbeee0" stroke-width="1"/><path d="M2 13.500l2.500.6M38.300 25l-2.600.5M14 2l.4 2M27.500 38.300l-.5-2.200" stroke="#fffaf0" stroke-width="1.300"/><text x="20" y="28.300" text-anchor="middle" font-size="24" font-weight="bold" fill="#fdf3e6" lang="zh-Hans">${seals[key]}</text></svg>`;
export function styleColours(key) {
  const { paper, ink, edge } = eventStyles[key];
  return `data-style="${key}" style="--paper:${paper};--ink:${ink};--edge:${edge}"`;
}
