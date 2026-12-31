// The Student Hub's features, each a UF landmark. Signs and descriptions can be changed in the website editor.
// key, name, what it is for, its landmark, and where that stands in the picture (its middle, its foot and its scale)
export const stalls = [
  ["news", ["News", "公告栏"], ["The latest from the UFCSA board.", "学联最新消息。"], ["Century Tower", "世纪塔"], [298, 428, .95]],
  ["games", ["Games", "游戏"], ["Catch red envelopes in our Chinese New Year game.", "过大年，抢红包！"], ["The old live oak", "老橡树"], [112, 692, .86]],
  ["buddy", ["Buddies", "找搭子"], ["Events, meals, study or sports. Go together.", "活动、约饭、学习、运动，找个人一起。"], ["Lake Alice", "爱丽丝湖"], [946, 716, .88]],
  ["eats", ["Gator Eats", "美食榜"], ["Gainesville restaurants, rated by students.", "甘村餐厅大全，同学打分点评。"], ["Archer Road", "阿彻路"], [1056, 612, .9]],
  ["carpool", ["Carpool", "拼车"], ["Share a ride to the airport, a show or Orlando.", "去机场、看演出、逛奥兰多，一起拼车。"], ["Museum Road", "博物馆路"], [322, 718, .94]],
  ["vote", ["Vote", "评选投票"], ["Pick your favorites in our competitions.", "给喜欢的选手和作品投票。"], ["The Swamp", "沼泽体育场"], [1172, 428, .94]],
  ["raffle", ["Raffles", "抽奖"], ["Put your name in and win something.", "报名抽奖，试试手气。"], ["The Bat House", "蝙蝠屋"], [1362, 498, .92]],
  ["forum", ["Anonymous Forum", "匿名论坛"], ["Ask, share and chat without showing your name.", "不显示姓名，放心提问、分享、聊天。"], ["Plaza of the Americas", "美洲广场"], [410, 596, .82]],
  ["market", ["Market", "跳蚤市场"], ["Used goods, housing, lost and found.", "二手闲置、租房转租、失物招领。"], ["Turlington Plaza", "特灵顿广场"], [1256, 676]],
  ["survey", ["Surveys", "问卷"], ["Tell the board what you’d like to see.", "你的意见，学联想听。"], ["Smathers Library", "斯马瑟斯图书馆"], [114, 460, .82]],
];
// What the hub said before these changed. A site that saved the old words shows the new ones.
export const earlierWords = {
  games: { body: ["Riddles, fortune sticks, event stamps and party tools.", "灯谜、求签、集章，还有活动小工具。"] },
  eats: { body: ["Gainesville restaurants, ranked by students.", "同学们投出来的甘村餐厅榜。"] },
  forum: { title: ["Forum", "论坛"], body: ["Ask, share and chat with other students.", "提问、分享、聊聊校园生活。"] },
};
