// What people can post and create on the Student Hub. The server checks against the same lists.
export const boards = {
  buddy: {
    categories: {
      event: ["Events", "活动"], food: ["Food", "约饭"], study: ["Study", "学习"], sport: ["Sports", "运动"],
      game: ["Games", "游戏"], travel: ["Trips", "出游"], other: ["Other", "其他"],
    },
  },
  carpool: { categories: { offer: ["Offering a ride", "车找人"], need: ["Looking for a ride", "人找车"] } },
  market: {
    categories: {
      sell: ["For sale", "出"], buy: ["Wanted", "收"], free: ["Free", "赠送"], housing: ["Housing", "租房转租"], lost: ["Lost & found", "失物招领"],
    },
  },
};
export const postLimits = { title: 80, body: 800, contact: 100, note: 100, place: 80, price: 30 };

// Saved with each restaurant: add to these, but keep the keys.
export const cuisines = {
  chinese: ["Chinese", "中餐"], sichuan: ["Sichuan & Hunan", "川湘菜"], cantonese: ["Cantonese & dim sum", "粤菜早茶"], northern: ["Northern & noodles", "北方面食"], hotpot: ["Hot pot & BBQ", "火锅烧烤"],
  japanese: ["Japanese", "日料"], korean: ["Korean", "韩餐"], southeast: ["Southeast Asian", "东南亚菜"],
  indian: ["Indian", "印度菜"], mediterranean: ["Mediterranean", "地中海菜"], latin: ["Mexican & Latin", "墨西哥与拉美菜"], italian: ["Italian & pizza", "意餐披萨"],
  american: ["American", "美式西餐"], steak: ["Steak & BBQ", "牛排烤肉"], breakfast: ["Breakfast & brunch", "早餐早午餐"], tea: ["Tea, coffee & dessert", "奶茶咖啡甜品"], other: ["Other", "其他"],
};
// Styles of Chinese food. They are kept with a restaurant but all belong under Chinese.
const chineseStyles = ["sichuan", "cantonese", "northern", "hotpot"];
export const cuisineOf = (key) => chineseStyles.includes(key) ? "chinese" : key;
export const cuisineGroups = Object.fromEntries(Object.entries(cuisines).filter(([key]) => cuisineOf(key) === key));
// "Chinese · Sichuan & Hunan" for a style, or the cuisine's own name.
export const cuisineNames = Object.fromEntries(Object.entries(cuisines).map(([key, pair]) => [key, cuisineOf(key) === key ? pair : pair.map((words, i) => cuisines.chinese[i] + " · " + words)]));
export const levels = { takeout: ["Takeout", "外带"], dinein: ["Dine-in", "堂食"], finedining: ["Fine dining", "高级餐厅"] };
// What students rate from 1 to 5.
export const ratings = { taste: ["Taste", "味道"], service: ["Service", "服务"], place: ["Environment", "环境"] };
export const eatLimits = { name: 60, dish: 80, address: 120, comment: 500, each: 5, total: 600 };

// Made by the board in the dashboard.
export const itemKinds = {
  news: ["Announcement", "公告"], raffle: ["Raffle", "抽奖"], vote: ["Competition vote", "评选投票"], survey: ["Survey", "问卷"],
};
export const questionTypes = {
  short: ["Short answer", "简短回答"], text: ["Paragraph", "段落回答"], one: ["Multiple choice", "单选"], many: ["Checkboxes", "多选"],
  menu: ["Dropdown", "下拉选择"], scale: ["Linear scale", "数字评分"], stars: ["Star rating", "星级评分"], date: ["Date", "日期"],
};
export const hasChoices = (type) => ["one", "many", "menu"].includes(type);
export const answerEmpty = (answer) => answer === null || answer === undefined || answer === "" || (Array.isArray(answer) && !answer.length);
// Whether a survey answer suits its question. A choice is its place in the list, and words typed for "Other" stay text.
export function answerFits({ type, choices = [], other, scale, required }, answer) {
  if (answer === undefined) return false;
  if (answerEmpty(answer)) return !required;
  const words = (max) => typeof answer === "string" && answer.length <= max && !answer.includes("\0") && Boolean(answer.trim());
  const pick = (value) => typeof value === "string" ? Boolean(other) && Boolean(value.trim()) && value.length <= itemLimits.option && !value.includes("\0")
    : Number.isInteger(value) && value >= 0 && value < choices.length;
  if (type === "many") return Array.isArray(answer) && new Set(answer).size === answer.length && answer.every(pick) && answer.filter((value) => typeof value === "string").length < 2;
  if (type === "one" || type === "menu") return pick(answer);
  if (type === "stars") return Number.isInteger(answer) && answer >= 1 && answer <= 5;
  if (type === "scale") return Number.isInteger(answer) && answer >= scale.low && answer <= scale.high;
  if (type === "date") return typeof answer === "string" && /^\d{4}-\d\d-\d\d$/.test(answer) && new Date(answer + "T00:00Z").toJSON()?.slice(0, 10) === answer;
  return words(type === "short" ? itemLimits.short : itemLimits.answer);
}
export const resultPolicies = { live: ["Everyone, live", "所有人可见，实时更新"], voted: ["People who voted", "投票后可见"], closed: ["After voting closes", "投票结束后公布"] };
export const itemLimits = { title: 120, body: 2000, option: 100, detail: 400, options: 40, questions: 50, choices: 20, prizes: 12, answer: 600, short: 200, passcode: 30 };
export const scoreLimit = 500;

// A pair of [English, Chinese] text; either may stand in for the other.
export const say = (pair, zh) => pair?.[+zh]?.trim() || pair?.[+!zh]?.trim() || "";
