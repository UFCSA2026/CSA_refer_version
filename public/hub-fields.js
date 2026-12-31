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
export const questionTypes = { one: ["Pick one", "单选"], many: ["Pick any", "多选"], stars: ["1–5 stars", "1–5 星"], text: ["Written answer", "文字回答"] };
export const resultPolicies = { live: ["Everyone, live", "所有人可见，实时更新"], voted: ["People who voted", "投票后可见"], closed: ["After voting closes", "投票结束后公布"] };
export const itemLimits = { title: 120, body: 2000, option: 100, detail: 400, options: 40, questions: 20, choices: 12, prizes: 12, answer: 600 };
export const scoreLimit = 500;

// A pair of [English, Chinese] text; either may stand in for the other.
export const say = (pair, zh) => pair?.[+zh]?.trim() || pair?.[+!zh]?.trim() || "";
