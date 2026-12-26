// Lantern riddles for the Student Hub. One is up each day in each language; the answers stay on the server.
const chinese = [
  ["麻屋子，红帐子，里头住着个白胖子。（打一食物）", "花生"],
  ["千条线，万条线，掉到水里看不见。（打一自然现象）", "雨", "下雨", "雨水"],
  ["一口咬掉牛尾巴。（打一字）", "告"],
  ["小小诸葛亮，独坐军中帐，摆下八卦阵，专捉飞来将。（打一动物）", "蜘蛛"],
  ["有水能养鱼虾，有土能种庄稼，有人不是你我，有马奔跑天下。（打一字）", "也"],
  ["弟兄七八个，围着柱子坐，大家一分手，衣服就扯破。（打一食物）", "大蒜", "蒜", "蒜头"],
  ["十五天。（打一字）", "胖"],
  ["五个兄弟，住在一起，名字不同，高矮不齐。（打一身体部位）", "手指", "手"],
  ["身穿绿衣裳，肚里水汪汪，生的子儿多，个个黑脸膛。（打一水果）", "西瓜"],
  ["千里相逢。（打一字）", "重"],
  ["独木造高楼，没瓦没砖头，人在水下走，水在人上流。（打一日用品）", "雨伞", "伞"],
  ["画时圆，写时方，冬时短，夏时长。（打一字）", "日"],
  ["早晨开门，晚上关门，走近看看，里面有人。（打一身体部位）", "眼睛", "眼"],
  ["有面没有口，有脚没有手，虽有四只脚，自己不会走。（打一家具）", "桌子", "桌"],
  ["一加一不是二。（打一字）", "王"],
  ["红公鸡，绿尾巴，身体钻到地底下。（打一蔬菜）", "胡萝卜", "红萝卜", "萝卜"],
  ["身披花棉袄，唱歌呱呱叫，田里捉害虫，丰收立功劳。（打一动物）", "青蛙"],
  ["不洗有人吃，洗了没人吃。（打一日常物）", "水"],
  ["白嫩小宝宝，洗澡吹泡泡，洗洗身体小，再洗不见了。（打一日用品）", "香皂", "肥皂"],
  ["天上一面鼓，藏在云深处，响时先冒火，声音震山谷。（打一自然现象）", "雷", "打雷", "雷电"],
  ["耳朵长，尾巴短，只吃菜，不吃饭。（打一动物）", "兔子", "兔"],
  ["你哭它也哭，你笑它也笑。（打一日用品）", "镜子", "镜"],
  ["有头没有颈，身上冷冰冰，有翅不能飞，无脚也能行。（打一动物）", "鱼"],
];
const english = [
  ["What has keys but can’t open a single lock?", "piano", "keyboard"],
  ["The more of them you take, the more you leave behind. What are they?", "footsteps", "steps", "footprints"],
  ["What has hands but can’t clap?", "clock", "watch"],
  ["What gets wetter the more it dries?", "towel"],
  ["What has to be broken before you can use it?", "egg", "eggs"],
  ["I’m tall when I’m young and short when I’m old. What am I?", "candle"],
  ["What is full of holes but still holds water?", "sponge"],
  ["What goes up but never comes down?", "age"],
  ["What travels around the world while staying in its corner?", "stamp"],
  ["What has a head and a tail but no body?", "coin"],
  ["Which building has the most stories?", "library"],
  ["What has many teeth but can’t bite?", "comb"],
  ["What runs all around a yard without moving?", "fence"],
  ["What can you catch but never throw?", "cold"],
  ["What has one eye but can’t see?", "needle"],
  ["What begins with T, ends with T and has T in it?", "teapot"],
  ["What has a neck but no head?", "bottle", "shirt"],
  ["Which invention lets you look right through a wall?", "window"],
  ["I have branches, but no fruit, trunk or leaves. What am I?", "bank"],
  ["What belongs to you, but other people use it more than you do?", "name"],
  ["What can fill a room but takes up no space?", "light"],
];
const plain = (text) => text.toLowerCase().replace(/[\s\p{P}]/gu, "").replace(/^(an?|the|its|itsan?)(?=[a-z]{3})/, "");

// `day` is a UF date such as 2026-09-01.
export function riddle(day, zh) {
  const list = zh ? chinese : english;
  const [question, ...answers] = list[Math.floor(Date.parse(day + "T00:00Z") / 864e5) % list.length];
  return {
    question, answer: answers[0], size: zh ? answers[0].length : 0,
    solves: (guess) => typeof guess === "string" && guess.length <= 60 && answers.some((answer) => plain(answer) === plain(guess)),
  };
}
