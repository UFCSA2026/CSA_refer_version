import assert from "node:assert/strict";
import { forumByline, publicName } from "../public/member-fields.js";

const fallback = "Gator 12345678";
const profile = { english: "Jamie Lin", chinese: "林月", year: "2028", degree: "Undergrad" };
const real = { mode: "real" };
const web = { mode: "web", webName: "Blue 蓝" };
for (const [degree, year, en, zh] of [
  ["Undergrad", "2028", "28 undergrad", "28 本"],
  ["Graduate", "2029", "29 grad", "29 硕"],
  ["PhD", "2030", "30 PhD", "30 博"],
  ["UF Alumni", "2026", "26 alumni", "26 校友"],
  ["UF Staff", "N/A", "staff", "教职工"],
  ["Graduate", "N/A", "grad", "硕"],
]) {
  const p = { ...profile, year, degree };
  for (const mode of [web, real, undefined]) {
    const lines = forumByline(p, mode, fallback);
    assert.deepEqual(lines.map((l) => l.classLabel), [en, zh]);
    assert.deepEqual(lines.map((l) => l.author), mode === real
      ? [profile.english, profile.chinese]
      : [mode?.webName || fallback, mode?.webName || fallback]);
  }
}
assert.equal(forumByline({ ...profile, chinese: "" }, real, fallback)[1].author, profile.english);
for (const address of ["someone@ufl.edu", "x＠example.org", "a﹫example.com"]) {
  assert.equal(publicName(address), "");
  const names = forumByline({ english: address, chinese: address }, real, fallback);
  assert(names.every((line) => line.author === fallback));
}
console.log("Forum display names, class abbreviations and address filters passed.");
