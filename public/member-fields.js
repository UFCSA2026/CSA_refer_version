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
