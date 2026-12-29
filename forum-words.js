// The forum refuses a post or a web name that uses these. The list stays on the server, so no page carries it.
// It covers swearing, slurs, sexual terms and telling someone to die. Ordinary words that only contain
// one of them (Scunthorpe, 去死海, 做爱心餐) must stay allowed: tests/forum.mjs lists them.

// Latin letters. In "whole" the word stands alone; "inside" also matches within a longer word.
const inside = ["fuck", "bitch", "asshole", "arsehole", "bastard", "faggot", "dickhead", "blowjob", "handjob", "cumshot", "porn", "wetback"];
const whole = [
  "(?:bull|horse|dog|ape|dip|bat)?shi+t(?:s|ty|ting|head|heads|hole|show|face|bag)?", "cunts?", "whores?", "slut(?:s|ty)?", "fags?",
  "nigg(?:er|a)[sz]?", "chinks?", "gooks?", "spics?", "kikes?", "japs", "trann(?:y|ies)", "retard(?:s|ed)?", "puss(?:y|ies)",
  "wankers?", "twats?", "stfu", "kys", "fck(?:ing|ed)?", "fuk(?:ing)?", "nmsl", "wdnmd", "cnmb", "nmlgb",
];
const starred = ["fuck", "fucks", "fucked", "fucker", "fucking", "shit", "shitty", "bullshit", "bitch", "bitches", "asshole", "cunt", "whore", "slut", "nigger", "nigga", "faggot", "retard", "pussy"];
const fine = /\bchinks? in\b|\bspic and span\b|\bpussy ?(?:willows?|cats?)\b/g;
const phrases = /\b(?:kill (?:yourself|urself|yourselves)|go (?:and )?die|hope (?:you|u) die|suck my (?:dick|cock)|dick pics?|send (?:me )?nudes)\b/g;
// Each letter may be drawn out (fuuuck). A doubled letter has to stay doubled, or Niger would match.
const stretch = (word) => word.replace(/([a-z])\1(?![?*+])/g, "$1{2,}").replace(/([a-z])(?![a-z]*\)?\{|[?{])/g, "$1+");
const insideTest = new RegExp(inside.map(stretch).join("|"));
const wholeTest = new RegExp("^(?:" + whole.join("|") + ")$");

const lookalikes = { а: "a", е: "e", о: "o", с: "c", р: "p", х: "x", у: "y", і: "i", к: "k", ѕ: "s" };
const digits = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };

function latin(value) {
  const found = [];
  const line = value.normalize("NFKD").replace(/[\p{M}\p{Cf}]/gu, "").toLowerCase()
    .replace(/[аеосрхуікѕ]/g, (letter) => lookalikes[letter]).replace(fine, " ");
  for (const [match] of line.matchAll(phrases)) found.push(match);
  const words = (line.match(/[a-z0-9@$!*]+/g) || []);
  // Spelled out with spaces or dots: f u c k, f.u.c.k, fu-ck.
  for (const [match] of line.matchAll(/(?<![a-z0-9])[a-z](?:[\s._*-]+[a-z](?![a-z0-9])){2,}/g)) words.push(match);
  for (const [match] of line.matchAll(/[a-z0-9]+(?:[._-]+[a-z0-9]+)+/g)) words.push(match);
  for (const word of words) {
    const bare = word.replace(/!+$/, "");
    if (!/[a-z]/.test(bare)) continue;
    const plain = bare.replace(/[^a-z0-9]/g, "");
    const read = bare.replace(/[\s._*-]/g, "").replace(/[013457@$!]/g, (mark) => digits[mark]);
    const squeezed = read.replace(/(.)\1{2,}/g, "$1$1"), single = read.replace(/(.)\1{2,}/g, "$1");
    if ([plain, read].some((text) => insideTest.test(text)) || [plain, read, squeezed, single].some((text) => wholeTest.test(text))) found.push(word);
    else if (/^[a-z][a-z*]*\*[a-z*]*$/.test(bare) && bare.replaceAll("*", "").length > 1) {
      const hidden = new RegExp("^" + bare.replaceAll("*", "[a-z]") + "$");
      if (starred.some((text) => hidden.test(text))) found.push(word);
    }
  }
  return found;
}

const simple = Object.fromEntries([..."媽妈幹干賤贱雞鸡雜杂種种殘残腦脑屄逼肏操艹操滾滚約约賣卖亂乱愛爱黃黄妳你麗丽較较習习澤泽東东鄧邓錦锦濤涛蔣蒋經经國国賴赖馬马龍龙張张藝艺興兴劉刘華华陳陈傑杰倫伦軍军強强溫温寶宝來来楊杨趙赵麗丽穎颖張张學学聰聪雲云騰腾劍剑愛爱凱凯韜韬戰战謙谦範范勳勋蓮莲飛飞鳳凤陽阳紹绍機机遲迟寧宁羅罗遠远陸陆幫帮"].reduce((pairs, letter, i, all) => i % 2 ? pairs : [...pairs, [letter, all[i + 1]]], []));
const chinese = [
  /傻(?:逼|b(?![a-z])|叉|屌|吊|缺|比(?![较不得谁]))/g, /[煞沙]笔/g, /(?:大|个|是|你|真|这|那|群|帮)s\s?b(?![a-z])/g,
  /(?<![体早曹课])操(?:[你他她](?:妈|娘|大爷|老母|祖宗|全家)|妈的|蛋)/g, /草(?:[你他她](?:妈|娘|大爷)|[泥尼]马)/g,
  /(?<![今明昨生节假工周每当平])日[你他她](?:妈|娘|大爷|先人|仙人)/g, /干[你他她](?:娘|妈(?!妈)|老母)/g,
  /他妈的(?!妈|手|生日|病|朋友|电话|工作|公司|家|车|菜|饭|身体|名字|话|意思|同事|照片)/g, /(?<![妈姑姨舅大干他她你我的])妈的(?!妈)/g,
  /[你尼]妈(?:逼(?![他她它你我着婚学考孩迫问人])|死|b(?![a-z])|的(?=[，。！？!,.\s]|$))/g, /[臭骚烂贱狗]逼/g,
  /(?:你|都|快|滚|不)去死(?![海亡])/g, /死全家|全家死/g, /[贱骚][人货]/g, /[绿茶心机臭]*婊[子砸]?/g, /鸡巴|狗日的|狗娘养|王八蛋|龟孙子/g,
  /(?<![人工])智障(?![人者儿学群服机])/g, /弱智(?![儿人])/g, /脑残(?!粉)/g, /杂种(?![优犬狗猫水稻])/g, /(?<![牲家])畜[生牲](?![道病])/g,
  /黑鬼|尼哥|高丽棒子|死基佬/g, /(?<![一这两几每哪])支那(?![样边些个种么])/g,
  /约炮|裸聊|援交|卖淫|嫖娼|肛交|乱伦/g, /做爱(?![心好国吃豆玩看情])/g, /(?<![路入出街门窗])口交(?![通汇警叉接界费流易])/g, /(?<!蛋)黄片(?!区)/g,
  /(?<![a-z])(?:cnm|tmd|rnm|mlgb)(?![a-z])/g,
];

function han(value) {
  if (!/\p{Script=Han}/u.test(value)) return [];
  const line = value.normalize("NFKC").replace(/\p{Cf}/gu, "").toLowerCase().replace(/\p{Script=Han}/gu, (letter) => simple[letter] || letter)
    .replace(/(?<=\p{Script=Han})[ \t*._~·|+-]+(?=[\p{Script=Han}a-z])/gu, "");
  return chinese.flatMap((test) => line.match(test) || []);
}

// The words to change, as the writer typed them or close to it. Empty when the text is fine.
export const improper = (...texts) => [...new Set(texts.filter(Boolean).flatMap((value) => [...latin(value), ...han(value)]))].slice(0, 5);

/* Web names. People choose these, so they are held to more than a post is: nothing crude, and nobody famous. */
const crude = /^(?:dick|cock|penis|vagina|boobs?|tits|anal|anus|sex|sexy|nude|cum|horny|rape|rapist|nazi|isis|hamas|alqaeda|kkk|pedo|pedophile|ass|damn|dildo|milf|hentai)$/;
const crudeChinese = /色情|强奸|迷奸|性交|性奴|阴茎|阴道|阴蒂|乳房|奶子|屁眼|肛门|(?<![体早曹课])操(?![场作心盘])|屌|逼$|滚蛋|白痴|变态|色狼|恐怖分子|纳粹|法轮功|台独|港独|藏独|疆独/;
// Found anywhere in the name, with spaces, marks and numbers left out.
const famous = new RegExp([
  // Leaders
  "maozedong", "zedongmao", "maotsetung", "chairmanmao", "xijinping", "xidada", "dengxiaoping", "xiaopingdeng", "jiangzemin", "zeminjiang", "hujintao", "wenjiabao", "zhouenlai", "likeqiang",
  "pengliyuan", "boxilai", "chiangkaishek", "jiangjieshi", "sunyatsen", "sunzhongshan", "caiyingwen", "tsaiingwen", "laiqingde", "laichingte", "mayingjeou", "trump(?!et)", "bidenjoe", "joebiden", "obama", "kamalaharris", "hillaryclinton",
  "billclinton", "georgebush", "jdvance", "ronaldreagan", "desantis", "vladimirputin", "zelensky", "netanyahu", "narendramodi", "kimjongun", "kimjongil", "kimilsung", "hitler", "mussolini", "josephstalin", "binladen", "saddamhussein", "jeffreyepstein", "charliekirk",
  // Stars and business
  "caixukun", "xukuncai", "zhangyixing", "huangzitao", "jacksonyee", "yiyangqianxi", "wangjunkai", "jaychou", "zhoujielun", "linjunjie", "wangleehom", "wanglihong", "easonchan", "chenyixun",
  "andylau", "liudehua", "jackiechan", "stephenchow", "zhouxingchi", "dilireba", "dilraba", "liuyifei", "fanbingbing", "zhaoliying", "luozhixiang", "wangsicong", "mahuateng", "eileengu",
  "elonmusk", "markzuckerberg", "billgates", "stevejobs", "jeffbezos", "samaltman", "jensenhuang", "taylorswift", "kanyewest", "justinbieber", "beyonce", "rihanna", "arianagrande", "kimkardashian", "kyliejenner", "eminem", "lebronjames", "kobebryant", "stephencurry", "stephcurry", "cristianoronaldo", "lionelmessi",
].join("|"));
// Short, or the start of longer ordinary names (xiaozhan, Xiao Zhang), so only when they are the whole name.
const famousWhole = /^(?:trumps?|biden|putin|stalin|lenin|musk|zuckerberg|bezos|messi|ronaldo|luhan|clinton|ikun|jinpingxi|jintaohu|keqiangli|wuyifan|kriswu|wangyibo|xiaozhan|jjlin|brucelee|jetli|yangmi|jackma|yaoming|dingzhen|guailing)$/;
const famousChinese = new RegExp([
  "毛泽东", "毛主席", "毛爷爷", "习近平", "习大大", "习主席", "习总书记", "习包子", "刁近平", "邓小平", "江泽民", "胡锦涛", "温家宝", "朱镕基", "周恩来", "刘少奇", "李克强", "彭丽媛", "薄熙来", "王岐山", "赵紫阳", "胡耀邦", "华国锋", "蒋介石", "蒋经国", "孙中山", "蔡英文", "赖清德", "马英九", "李登辉", "陈水扁", "李家超", "林郑月娥",
  "特朗普", "川普", "川建国", "懂王", "拜登", "奥巴马", "卡玛拉", "希拉里", "克林顿", "普京", "泽连斯基", "内塔尼亚胡", "莫迪", "金正恩", "金正日", "金日成", "希特勒", "墨索里尼", "斯大林", "列宁", "本拉登", "萨达姆",
  "蔡徐坤", "吴亦凡", "张艺兴", "黄子韬", "易烊千玺", "王俊凯", "王一博", "肖战", "鹿晗", "周杰伦", "林俊杰", "王力宏", "陈奕迅", "薛之谦", "华晨宇", "邓紫棋", "刘德华", "张学友", "郭富城", "周星驰", "李小龙", "李连杰", "黄晓明", "罗志祥", "李易峰", "范冰冰", "李冰冰", "杨幂", "赵丽颖", "迪丽热巴", "古力娜扎", "刘亦菲", "章子怡", "杨超越",
  "王思聪", "马化腾", "任正非", "刘强东", "李彦宏", "黄仁勋", "马斯克", "扎克伯格", "比尔盖茨", "乔布斯", "丁真", "孙笑川", "谷爱凌", "全红婵", "樊振东", "孙颖莎", "张继科", "泰勒斯威夫特", "霉霉", "詹姆斯哈登", "科比", "梅西",
].join("|"));
const famousWholeChinese = /^(?:马云|雷军|姚明|刘翔|成龙|王源|郎平|林彪|江青|王菲|那英)$/;

// Whether a chosen forum name can be shown. An empty name is fine: it becomes a Gator nickname.
export function nameAllowed(name) {
  if (typeof name !== "string" || !name.trim()) return true;
  if (improper(name).length) return false;
  const line = name.normalize("NFKD").replace(/[\p{M}\p{Cf}]/gu, "").toLowerCase().replace(/[аеосрхуікѕ]/g, (letter) => lookalikes[letter]);
  const letters = line.replace(/[^a-z]/g, ""), read = line.replace(/[013457@$!]/g, (mark) => digits[mark]).replace(/[^a-z]/g, "");
  if ([letters, read].some((text) => famous.test(text) || famousWhole.test(text) || improper(text).length)) return false;
  if (line.split(/[^a-z]+/).concat(letters, read).some((word) => crude.test(word) || /^(?:trump|putin|hitler)$/.test(word))) return false;
  const chinese = [...name.normalize("NFKC")].filter((letter) => /\p{Script=Han}/u.test(letter)).map((letter) => simple[letter] || letter).join("");
  return !crudeChinese.test(chinese) && !famousChinese.test(chinese) && !famousWholeChinese.test(chinese);
}
