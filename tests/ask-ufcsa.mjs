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


const claude = { ...env, ANTHROPIC_API_KEY: " test-claude ", CLAUDE_MODEL: "test-claude-model" };
const claudeAnswer = (answer, sourceIds, stop_reason = "end_turn") => Response.json({ stop_reason, content: [
  { type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify({ answer, sourceIds }) },
] });
const chat = (body, headers = {}) => {
  const text = JSON.stringify(body);
  return new Request("https://ufcsa.org/api/ask-ufcsa", { method: "POST", body: text,
    headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(text), ...headers } });
};

test("Claude answers every question from the whole site, posts, answered questions and the hub", async () => {
  const more = {
    posts: [{ slug: "gala", title: "春晚招募", english: { title: "Perform at the Gala" }, publishAt: Date.UTC(2026, 11, 20, 18), body: "<style>p{}</style><p>Auditions &amp; sign-up at Room 2365</p>" }],
    questions: [{ title: ["Is parking free?", "停车免费吗？"], body: ["After 4:30 PM.", "下午四点半以后。"] }],
    votes: { "food-fest": [7, 2] },
    notes: [{ title: "How much is membership?", body: "Twenty gator dollars.", link: "https://example.com/pay", members: false }, { title: "Locker code", body: "Ask at the desk on Fridays.", link: "", members: true }],
    hub: {
      news: [{ title: ["Office moved", "办公室搬家"], body: ["To Suite 300.", "搬到 300 室。"] }],
      items: [{ kind: "vote", state: "open", title: ["Best poster", "最佳海报"], body: ["", ""], total: 12, options: [{ id: "a", title: ["Blue", "蓝"] }], tally: { a: 9 }, picks: ["a"] },
        { kind: "raffle", state: "open", title: ["Raffle", "抽奖"], body: ["", ""], total: 3, prizes: [{ name: ["Mug", "杯子"], count: 2 }], winners: [{ author: "Secret Winner", code: "XYZ" }] }],
      eats: [{ name: ["Yummy House", "好味"], cuisine: "cantonese", level: "dinein", address: "3102 SW 34th St", total: 2, taste: 4.5, service: 4, place: 3.5, mine: { body: "private note" } }],
    },
  };
  const result = await askUfcsa(chat({ question: "When is the next event?", lang: "en", history: [
    { question: "Hi", answer: "Hello!" }, { question: "no answer" }, "junk",
  ] }), claude, async () => site, async (url, options) => {
    assert.equal(url, "https://api.anthropic.com/v1/messages");
    assert.equal(options.headers["x-api-key"], "test-claude");
    const body = JSON.parse(options.body);
    assert.equal(body.model, "test-claude-model");
    assert.deepEqual(body.messages.map(({ role }) => role), ["user", "assistant", "user"]);
    assert.match(body.messages.at(-1).content, /^\[Gainesville time \d{4}-\d\d-\d\d \d\d:\d\d, site language English\]\nWhen is the next event\?$/);
    const [, shared, member] = body.system.map(({ text }) => text);
    for (const part of ["Perform at the Gala", "Auditions & sign-up at Room 2365", "Is parking free?", "After 4:30 PM.", "Twenty gator dollars.", "7 / 2", "Media Department", "Skills:", "Badminton Club", "SEVIS", "Room 2335"])
      assert.ok(shared.includes(part), part);
    for (const part of ["Ask at the desk on Fridays.", "Office moved", "Blue: 9 votes", "Prize: Mug × 2", "Yummy House / 好味", "taste 4.5"]) {
      assert.ok(member.includes(part), part);
      assert.ok(!shared.includes(part), "the shared part holds no hub content: " + part);
    }
    assert.ok(!/Secret Winner|XYZ|private note/.test(options.body), "names, codes and members' own entries stay out");
    const id = /<record id="(\d+)" page="Contact">/.exec(shared)[1];
    const note = (text, title) => new RegExp(`<record id="(\\d+)" page="${title}`).exec(text)[1];
    return claudeAnswer("Board Game Night!", [id, id, "unknown", note(member, "Locker code"), note(shared, "How much is membership")]);
  }, async () => more);
  assert.deepEqual(await result.json(), { answer: "Board Game Night!", links: [{ href: "/en/contact", label: "Contact" }, { href: "https://example.com/pay", label: "How much is membership?" }] }, "a note without a link gets no button");
});

test("Claude may answer without a source, and a failure falls back to the site's own answers", async () => {
  const hello = await askUfcsa(chat({ question: "你好", lang: "zh" }), claude, async () => site, async () => claudeAnswer("你好呀！", []));
  assert.deepEqual(await hello.json(), { answer: "你好呀！", links: [] });
  for (const broken of [
    () => Response.json({ error: { type: "authentication_error" } }, { status: 401 }),
    () => claudeAnswer("cut", [], "schema_enforcement_failed"), () => claudeAnswer(" ", []),
    () => { throw new TypeError("network"); },
  ]) {
    const result = await askUfcsa(chat({ question: "How do I join UFCSA?", lang: "en" }), { ...claude, GEMINI_API_KEY: "" }, async () => site, async () => broken());
    assert.equal(result.status, 200);
    assert.equal((await result.json()).links[0].href, "/en/contact");
  }
});

test("opening the address says whether Claude is connected, and why not", async () => {
  const check = async (settings, model) => (await askUfcsa(new Request("https://ufcsa.org/api/ask-ufcsa"), settings, () => assert.fail("loaded site"), model)).json();
  assert.equal((await check(env)).claude, "off");
  assert.deepEqual(await check(claude, async () => claudeAnswer("Hi!", [])), { claude: "working" });
  const failed = await check(claude, async () => Response.json({ error: { type: "invalid_request_error", message: "Your credit balance is too low" } }, { status: 400 }));
  assert.equal(failed.reason, "Claude returned HTTP 400 invalid_request_error: Your credit balance is too low");
  assert.ok(!JSON.stringify(failed).includes("test-claude"));
});

test("student advice reaches Claude, and its button opens the page it names", async () => {
  const result = await askUfcsa(chat({ question: "Which Quest class is easy?", lang: "en" }), claude, async () => site, async (_, options) => {
    const shared = JSON.parse(options.body).system[1].text;
    for (const part of ["Oxford Manor", "free airport pickup", "DIG1627", "Holiday Inn"]) assert.ok(shared.includes(part), part);
    return claudeAnswer("Try DIG1627.", [/<record id="(\d+)" page="Fall 2027 Quest 1 classes">/.exec(shared)[1]]);
  });
  assert.deepEqual((await result.json()).links, [{ href: "https://quest.ufl.edu/students/quest-courses/fall-2027-quest-1-courses/", label: "Fall 2027 Quest 1 classes" }]);
});

test("every suggested question has an answer without a model", async () => {
  const chatWindow = await readFile(new URL("../public/ask-ufcsa.js", import.meta.url), "utf8");
  const starters = JSON.parse(/const starters = (\[\[.+\]\]);/.exec(chatWindow)[1]);
  assert.equal(starters.length, 4);
  for (const pair of starters) for (const [i, question] of pair.entries()) {
    const { answer } = await (await askUfcsa(request(question, i ? "zh" : "en"), { ...env, GEMINI_API_KEY: "" }, async () => site)).json();
    assert.doesNotMatch(answer, /can’t answer|暂时无法|does not currently|目前没有/, question);
  }
});

test("built-in event answers read as short lines", async () => {
  const result = await askUfcsa(request("hi, what is the next event", "en"), { ...env, GEMINI_API_KEY: "" }, async () => ({ ...site, layout: undefined }));
  assert.match((await result.json()).answer, /^[^·\n]+\n\w{3}, \w{3} \d+, \d{4} · .+\n.+/);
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
