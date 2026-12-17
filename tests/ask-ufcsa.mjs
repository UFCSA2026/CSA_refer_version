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

test("calendar uses Gainesville midnight and excludes unnamed draft cards", () => {
  const before = sourcesFor(site, "en", new Date("2027-01-30T04:59:00Z"));
  const after = sourcesFor(site, "en", new Date("2027-01-30T05:00:00Z"));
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
  ]) {
    const result = await askUfcsa(request(question, lang), { ...env, GEMINI_API_KEY: "" },
      async () => site, () => assert.fail("called Gemini for a direct answer"));
    assert.equal(result.status, 200);
    const body = await result.json();
    assert.ok(body.answer);
    assert.equal(body.links[0].href, path);
  }
});
