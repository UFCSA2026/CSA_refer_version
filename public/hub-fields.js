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

export const cuisines = {
  sichuan: ["Sichuan & Hunan", "川湘菜"], cantonese: ["Cantonese & dim sum", "粤菜早茶"], northern: ["Northern & noodles", "北方面食"], hotpot: ["Hot pot & BBQ", "火锅烧烤"],
  japanese: ["Japanese", "日料"], korean: ["Korean", "韩餐"], southeast: ["Southeast Asian", "东南亚菜"], american: ["American & Western", "美式西餐"], tea: ["Tea & dessert", "奶茶甜品"], other: ["Other", "其他"],
};
export const heartsEachMonth = 3;

// Made by the board in the dashboard.
export const itemKinds = {
  news: ["Announcement", "公告"], raffle: ["Raffle", "抽奖"], vote: ["Competition vote", "评选投票"], survey: ["Survey", "问卷"], stamp: ["Event stamp", "活动印章"],
};
export const questionTypes = { one: ["Pick one", "单选"], many: ["Pick any", "多选"], stars: ["1–5 stars", "1–5 星"], text: ["Written answer", "文字回答"] };
export const resultPolicies = { live: ["Everyone, live", "所有人可见，实时更新"], voted: ["People who voted", "投票后可见"], closed: ["After voting closes", "投票结束后公布"] };
export const itemLimits = { title: 120, body: 2000, option: 100, detail: 400, options: 40, questions: 20, choices: 12, prizes: 12, answer: 600 };
export const catchLimit = 500;

// A pair of [English, Chinese] text; either may stand in for the other.
export const say = (pair, zh) => pair?.[+zh]?.trim() || pair?.[+!zh]?.trim() || "";
