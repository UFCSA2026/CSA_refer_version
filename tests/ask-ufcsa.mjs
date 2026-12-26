import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { askUfcsa, sourcesFor } from "../ask-ufcsa.js";

const site = JSON.parse(await readFile(new URL("../public/content.json", import.meta.url), "utf8"));
const env = {
  ASK_UFCSA_ENABLED: "true",
  GEMINI_API_KEY: "test-only",
  GEMINI_MODEL: "test-model",
  AUTH_LIMIT: { limit: async () => ({ success: true }) },
};
const request = (question, lang = "zh") => {
  const body = JSON.stringify({ question, lang });
  return new Request("https://ufcsa.org/api/ask-ufcsa", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) },
    body,
  });
};

test("calendar uses Gainesville start time and excludes unnamed draft cards", () => {
  const before = sourcesFor(site, "en", new Date("2027-01-29T23:29:59Z"));
  const after = sourcesFor(site, "en", new Date("2027-01-29T23:30:00Z"));
  assert.ok(before.some(({ content }) => content.startsWith("Upcoming · 2027-01-29")));
  assert.ok(after.some(({ content }) => content.startsWith("Past · 2027-01-29")));
  assert.ok(!after.some(({ content }) => content.includes("New event")));
});

function geminiAnswer(answer, sourceIds) {
  return Response.json({ candidates: [{ content: { parts: [
    { thought: true, text: "Internal reasoning" },
    { text: JSON.stringify({ answer, sourceIds }) },
  ] } }] });
}

test("answers use published website links and discard unknown source IDs", async () => {
  const result = await askUfcsa(request("想参加 CSA 的志愿活动，有什么办法？"), env, async () => site, async (url, options) => {
    assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent");
    assert.equal(options.headers["x-goog-api-key"], "test-only");
    const payload = JSON.parse(options.body);
    assert.equal(payload.generationConfig.responseMimeType, "application/json");
    const { sources } = JSON.parse(payload.contents[0].parts[0].text);
    const join = sources.find(({ content }) => content.includes("欢迎发邮件"));
    assert.ok(join);
    return geminiAnswer("可以先发邮件介绍自己。", [join.id, "unknown"]);
  });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), {
    answer: "可以先发邮件介绍自己。",
    links: [{ href: "/zh/contact", label: "联系我们" }],
  });
});

test("missing evidence and disabled preview do not return a model answer", async () => {
  const result = await askUfcsa(request("Where is the Mars festival?", "en"), env, async () => site,
    async () => geminiAnswer("fabricated", []));
  assert.deepEqual(await result.json(), {
    answer: "I couldn’t find an answer in the published UFCSA website content.", links: [],
  });
  const disabled = await askUfcsa(request("Hello"), {}, () => assert.fail("loaded site while disabled"));
  assert.equal(disabled.status, 404);
});


test("common questions answer from the site without calling Gemini", async () => {
  for (const [question, lang, path] of [
    ["我怎么加入CSA呢？", "zh", "/zh/contact"],
    ["How do I join UFCSA?", "en", "/en/contact"],
    ["What's the next UFCSA event?", "en", "/en/events"],
    ["What's the next event?", "en", "/en/events"],
    ["When is your next event?", "en", "/en/events"],
    ["Next event", "en", "/en/events"],
    ["CSA是什么？", "zh", "/zh/about"],
    ["What is UFCSA?", "en", "/en/about"],
    ["之前的活动有哪些？", "zh", "/zh/events"],
    ["What were the past CSA events?", "en", "/en/events"],
    ["When is Board Game Night?", "en", "/en/events"],
    ["下一个活动是什么意思？", "zh", "/zh/events"],
    ["请问，下次 CSA 活动是几点？", "zh", "/zh/events"],
    ["下一场活动在哪里举行？", "zh", "/zh/events"],
    ["Where will the next CSA event be held?", "en", "/en/events"],
    ["What time does the next event start?", "en", "/en/events"],
    ["What is your next event about?", "en", "/en/events"],
    ["接下来有什么活动？", "zh", "/zh/events"],
    ["Do you have any events coming up?", "en", "/en/events"],
    ["能列出以前举办过哪些活动吗？", "zh", "/zh/events"],
    ["Could you show me previous events?", "en", "/en/events"],
    ["上一场活动是什么时候？", "zh", "/zh/events"],
    ["When was the last event?", "en", "/en/events"],
    ["桌游之夜在哪里举办？", "zh", "/zh/events"],
    ["Can you tell me where Board Game Night is?", "en", "/en/events"],
    ["请问我该如何加入学生会？", "zh", "/zh/contact"],
    ["Could you tell me how to join the Chinese Student Association?", "en", "/en/contact"],
    ["我想了解一下佛大中国学生会", "zh", "/zh/about"],
    ["Can you tell me what UFCSA does?", "en", "/en/about"],
  ]) {
    const result = await askUfcsa(request(question, lang), { ...env, GEMINI_API_KEY: "" },
      async () => site, () => assert.fail("called Gemini for a direct answer"));
    assert.equal(result.status, 200);
    const body = await result.json();
    assert.ok(body.answer);
    assert.equal(body.links[0].href, path, question);
  }
});

test("ambiguous or unsupported event questions never select an unrelated event", async () => {
  for (const [question, lang] of [
    ["event", "en"], ["活动", "zh"], ["What is an event?", "en"],
    ["How much does the next event cost?", "en"], ["下一场活动怎么报名？", "zh"],
    ["What is the next football event?", "en"], ["What events are coming up tomorrow?", "en"],
  ]) {
    const result = await askUfcsa(request(question, lang), { ...env, GEMINI_API_KEY: "" },
      async () => site, () => assert.fail("called Gemini without a key"));
    const body = await result.json();
    assert.equal(body.links[0].href, `/${lang}/contact`, question);
  }
});

{
  // The mascot: every part is a closed surface with outward normals, inside its box.
  const { parts, sculpt } = await import("../public/gator-model.js");
  for (const [name, part] of Object.entries(parts)) {
    const { points, normals, shade, index } = sculpt(part);
    assert(index.length > 300 && shade.length < 65536, name);
    assert.equal(points.length, shade.length * 3, name);
    assert(points.every(Number.isFinite) && normals.every(Number.isFinite), name);
    const edges = new Set();
    let volume = 0;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = index.subarray(i, i + 3);
      for (const [from, to] of [[a, b], [b, c], [c, a]]) edges.add(from * 65536 + to);
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = [a, b, c].flatMap((v) => [...points.subarray(v * 3, v * 3 + 3)]);
      volume += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    const open = [...edges].filter((edge) => !edges.has(edge % 65536 * 65536 + Math.floor(edge / 65536))).length;
    assert(open < edges.size * .01, `${name} has ${open} open edges`);
    assert(volume > 0, name);
    const [, low, high, cell] = part;
    points.forEach((value, i) => assert(value > low[i % 3] - cell / 2 && value < high[i % 3] + cell / 2, name));
  }
  console.log("Mascot model passed.");
}
