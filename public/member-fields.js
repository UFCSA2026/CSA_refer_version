export const choices = {
  degree: [
    ["Undergrad", "本科生"],
    ["Graduate", "研究生"],
    ["PhD", "博士生"],
    ["UF Alumni", "佛大校友"],
    ["UF Staff", "佛大教职工"],
  ],
  year: [
    ["N/A", "不适用"],
    ...Array.from({ length: 120 }, (_, i) => {
      const y = 2035 - i;
      return [String(y), y + " 届"];
    }),
  ],
  gender: [
    ["Male", "男"],
    ["Female", "女"],
    ["Prefer not to say", "不愿透露"],
  ],
};

export function profileData(value, required = true) {
  const result = {};
  for (const [key, max] of Object.entries({
    english: 80,
    chinese: 80,
    major: 120,
    bio: 600,
    degree: 30,
    year: 10,
    gender: 30,
  })) {
    const field = value?.[key] ?? "";
    if (typeof field !== "string" || field.length > max) return null;
    result[key] = field.trim();
    if (required && !result[key] && !["chinese", "bio"].includes(key))
      return null;
    if (
      choices[key] &&
      result[key] &&
      !choices[key].some(([v]) => v === result[key])
    )
      return null;
  }
  return result;
}

// Everyone fills these in after signing up, and before using the Student Hub.
export const profileComplete = (profile) => ["english", "degree", "year", "major", "gender"].every((key) => profile?.[key]?.trim());
// Members can't change these once they are saved. A Chinese name left blank can still be added.
export const lockedFields = ["english", "chinese", "gender", "year", "degree"];

export const passwordRules = [
  [(password) => password.length >= 12 && password.length <= 128, ["At least 12 characters", "至少 12 个字符"]],
  [(password) => /\p{L}/u.test(password), ["At least one letter", "至少一个字母"]],
  [(password) => /\d/.test(password), ["At least one number", "至少一个数字"]],
];
export const strongPassword = (password) => typeof password === "string" && passwordRules.every(([passes]) => passes(password));

// What admins write for the chatbot (Dashboard → Chatbot).
export const botTopics = {
  general: ["General", "综合"], membership: ["Membership", "会员"], events: ["Events", "活动"], people: ["People", "人员"],
  partners: ["Partners", "合作伙伴"], student: ["Student life", "校园生活"], other: ["Other", "其他"],
};
export const botLimits = { title: 200, body: 3000, link: 500, entries: 300, total: 60000 };
// A web address, or a page on this site.
export const botLink = (link) => link.length <= botLimits.link && !/[\s\\]/.test(link) && (/^\/(?!\/)/.test(link) || (/^https:\/\//.test(link) && URL.canParse(link)));

// Majors are typed by hand, so "computer  science" and "Computer Science" count as one.
export const majorKey = (major = "") => major.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
// Whether a member fits what was chosen in People. Empty choices fit everyone; board members are members too.
export const memberFits = ({ membership, profile = {} }, { group, degree, major, year }) =>
  (!group || (group === "none" ? !["member", "board"].includes(membership) : membership === group || (group === "member" && membership === "board"))) &&
  (!degree || profile.degree === degree) && (!major || majorKey(profile.major) === major) && (!year || profile.year === year);

// Only these display values may appear beside a public post.
const classNames = new Map([
  ["Undergrad", ["undergrad", "本"]],
  ["Graduate", ["grad", "硕"]],
  ["PhD", ["PhD", "博"]],
  ["UF Alumni", ["alumni", "校友"]],
  ["UF Staff", ["staff", "教职工"]],
]);

export function publicName(value) {
  if (typeof value !== "string") return "";
  const name = value.trim();
  if (/[@\p{Cc}\p{Bidi_Control}]/u.test(name.normalize("NFKC")) || !/[\p{L}\p{N}]/u.test(name))
    return "";
  return name;
}

export function forumByline(profile = {}, settings = {}, alias) {
  const real = settings.mode === "real";
  const en = publicName(real ? profile.english : settings.webName) || alias;
  const zh = real ? publicName(profile.chinese) || en : en;
  const year = /^\d{4}$/.test(profile.year) ? profile.year.slice(-2) : "";
  const degree = classNames.get(profile.degree);
  // For the big screen: "Jamie L." and "林＊＊" instead of a real name.
  const short = (name) => /\p{Script=Han}/u.test(name) ? [...name][0] + "＊＊" : name.split(/\s+/).map((part, i) => i ? [...part][0].toUpperCase() + "." : part).slice(0, 2).join(" ");
  return [en, zh].map((author, index) => ({
    author,
    ...(real && author !== alias && { screen: short(author) }),
    classLabel: [year, degree?.[index]].filter(Boolean).join(" "),
  }));
}
