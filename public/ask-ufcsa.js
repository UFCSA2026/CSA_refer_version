import { textOf } from "./site-content.js";
import { sessionKey } from "./members.js";

let transcript = [];
let greeted = false;

// What the mascot may say while it plays a random animation.
const remarks = {
  wave: [null, ["New to UF? I can help!", "刚到佛大？我来帮你！"]],
  look: [["Looking for the next event?", "在找下一个活动吗？"]],
  jump: [["Go Gators!", "Go Gators！加油！"]],
  dance: [["Want to join UFCSA? Ask me how!", "想加入学生会？问问我！"]],
  shy: [["You can ask me anything!", "什么都可以问我哦！"]],
  yawn: [["So quiet… come say hi!", "好安静呀…来聊聊天吧！"]],
};
// Questions a visitor can send with one tap before writing one.
const starters = [["What’s the next event?", "下一个活动是什么？"], ["How do I join?", "怎么加入学生会？"], ["I’m new to UF", "我是新生"], ["What clubs are there?", "有哪些社团？"]];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function mountAskUfcsa(root, lang, data) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const greeting = textOf(data, "askGreeting");
  remarks.wave[0] = greeting;
  const widget = document.createElement("section");
  widget.className = "ask-ufcsa";
  widget.innerHTML = `
    <button class="ask-launcher" type="button" aria-label="Ask UFCSA"
      aria-expanded="false" aria-controls="ask-ufcsa-panel">
      <img src="/ask-gator.webp" alt="" width="168" height="200">
      <span class="ask-name">Ask UFCSA</span>
      <span class="ask-bubble" aria-hidden="true"></span>
    </button>
    <section class="ask-panel" id="ask-ufcsa-panel" aria-labelledby="ask-ufcsa-title" hidden>
      <div class="ask-heading">
        <span class="ask-face" aria-hidden="true"></span>
        <div><h2 id="ask-ufcsa-title">Ask UFCSA</h2>
        <p data-text="askAbout"></p></div>
        <button class="ask-close" type="button" aria-label="${t("Close chat", "关闭对话")}">×</button>
      </div>
      <div class="ask-thread" role="log" aria-label="${t("Conversation", "对话记录")}">
        <div class="ask-row"><span class="ask-face" aria-hidden="true"></span><p class="ask-message" data-text="askWelcome"></p></div>
        <div class="ask-starters">${starters.map((words) => `<button type="button">${t(...words)}</button>`).join("")}</div>
      </div>
      <form class="ask-form">
        <input aria-label="${t("Your question", "你的问题")}" name="question"
          placeholder="${t("Type a question…", "输入你的问题…")}" maxlength="500" required>
        <button type="submit" aria-label="${t("Send", "发送")}"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M21 3 3 10.5l7 3.200L21 3Zm0 0-7.300 18-3.700-7.300"/></svg></button>
      </form>
    </section>`;
  for (const place of widget.querySelectorAll("[data-text]")) place.textContent = t(...textOf(data, place.dataset.text));
  root.append(widget);
  const launcher = widget.querySelector(".ask-launcher");
  const close = widget.querySelector(".ask-close");
  const panel = widget.querySelector(".ask-panel");
  const thread = widget.querySelector(".ask-thread");
  const form = widget.querySelector("form");
  const input = form.elements.question;
  const send = form.querySelector("button");
  const suggestions = widget.querySelector(".ask-starters");
  const mascot = launcher.querySelector("img");
  mascot.addEventListener("error", () => { mascot.hidden = true; }, { once: true });

  // The 3D mascot replaces its picture once it is ready. Without 3D the picture stays.
  const bubble = launcher.querySelector(".ask-bubble");
  const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gator, idleActions, bubbleTimer, previous;
  function say(words, time = 5000) {
    clearTimeout(bubbleTimer);
    if (words && !panel.hidden) return;
    if (words) bubble.textContent = t(...words);
    bubble.classList.toggle("show", Boolean(words));
    if (words) bubbleTimer = setTimeout(say, time);
  }
  const act = (name) => { if (moving) gator?.play(name); };
  function idle() {
    if (!widget.isConnected) return;
    if (panel.hidden && !document.hidden && !gator.busy && gator.canvas.parentElement === launcher && !bubble.classList.contains("show")) {
      previous = pick(idleActions.filter((name) => name !== previous));
      act(previous);
      if (remarks[previous] && Math.random() < .5) say(pick(remarks[previous]));
    }
    setTimeout(idle, 6000 + Math.random() * 6000);
  }
  (window.requestIdleCallback || setTimeout)(async () => {
    try {
      const model = await import("./gator.js");
      idleActions = model.idleActions;
      gator = await model.loadGator();
    } catch { /* The picture stays. */ }
    if (!widget.isConnected) return;
    if (gator) {
      // On the Student Hub the mascot stands on the stage while that is in view.
      if (!document.querySelector(".hub-spot.is-3d")) gator.enter(launcher, moving);
      if (moving) setTimeout(idle, 9000);
    }
    if (!greeted) setTimeout(() => { act("wave"); say(greeting, 6000); }, 900);
    greeted = true;
  });
  launcher.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || !panel.hidden) return;
    act("wave");
    say(greeting);
  });

  const make = (tag, className, text = "") => Object.assign(document.createElement(tag), { className, textContent: text });
  function scrollToLatest(smooth) {
    thread.scrollTo({ top: thread.scrollHeight, behavior: smooth && moving ? "smooth" : "auto" });
  }
  // A new bubble pops in from its own side, and an answer then appears word by word.
  function renderMessage({ answer, links = [], user = false }, fresh) {
    const row = make("div", "ask-row" + (user ? " is-user" : "") + (fresh ? " is-new" : ""));
    const bubble = make("div", user ? "ask-message ask-user" : "ask-message");
    const words = make("span", "ask-words", answer);
    bubble.append(words);
    if (!user) row.append(Object.assign(make("span", "ask-face"), { ariaHidden: "true" }));
    let wait = 0;
    if (fresh && !user && moving) {
      const parts = answer.match(/\p{Script=Han}|[^\s\p{Script=Han}]+|\s+/gu) || [];
      const step = Math.min(34, 1500 / parts.length);
      words.replaceChildren(...parts.map((part, i) => {
        const word = make("span", "ask-word", part);
        word.style.animationDelay = 160 + i * step + "ms";
        return word;
      }));
      wait = 260 + parts.length * step;
    }
    if (links.length) {
      const list = make("span", "ask-links");
      links.forEach((source, i) => {
        const link = Object.assign(make("a", "", source.label), { href: source.href });
        if (link.host !== location.host) Object.assign(link, { target: "_blank", rel: "noopener" });
        link.style.animationDelay = wait + i * 90 + "ms";
        list.append(link);
      });
      bubble.append(list);
    }
    row.append(bubble);
    thread.append(row);
    // Once it has played, reopening the chat doesn't play it again.
    if (fresh) setTimeout(() => row.classList.remove("is-new"), wait + 900);
    return row;
  }
  function appendMessage(message) {
    transcript.push(message);
    transcript = transcript.slice(-20);
    return renderMessage(message, true);
  }
  // Three dots while the gator thinks, and a word about why when that takes a while.
  function renderPending() {
    const row = make("div", "ask-row is-new"), bubble = make("div", "ask-message ask-typing"), dots = make("span", "ask-dots");
    dots.ariaHidden = "true";
    dots.append(make("i", ""), make("i", ""), make("i", ""));
    bubble.append(dots, make("span", "ask-wait", t("Looking through UFCSA’s website…", "正在翻看学生会官网…")));
    row.append(Object.assign(make("span", "ask-face"), { ariaHidden: "true" }), bubble);
    thread.append(row);
    return row;
  }
  suggestions.hidden = Boolean(transcript.length);
  transcript.forEach((message) => renderMessage(message));

  let closing;
  function setOpen(open) {
    clearTimeout(closing);
    panel.classList.toggle("is-closing", !open);
    if (open) panel.hidden = false;
    else closing = setTimeout(() => { panel.hidden = true; panel.classList.remove("is-closing"); }, moving ? 170 : 0);
    launcher.setAttribute("aria-expanded", String(open));
    say();
    if (open) {
      act("nod");
      input.focus();
      scrollToLatest();
    } else {
      gator?.rest();
      launcher.focus();
    }
  }
  launcher.addEventListener("click", () => setOpen(launcher.getAttribute("aria-expanded") !== "true"));
  close.addEventListener("click", () => setOpen(false));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  suggestions.addEventListener("click", (event) => {
    if (event.target.tagName !== "BUTTON" || send.disabled) return;
    input.value = event.target.textContent;
    form.requestSubmit();
    input.focus();
  });
  const ready = () => { form.classList.toggle("is-ready", Boolean(input.value.trim())); };
  input.addEventListener("input", ready);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;
    // Finished questions with their answers, so a follow-up makes sense.
    const history = transcript.flatMap((message, i) => message.user && transcript[i + 1]?.links ? [{ question: message.answer, answer: transcript[i + 1].answer }] : []).slice(-6);
    const previousQuestion = history.at(-1)?.question;
    const token = sessionStorage.getItem(sessionKey);
    suggestions.hidden = true;
    appendMessage({ answer: question, user: true });
    input.value = "";
    ready();
    send.disabled = true;
    const pending = renderPending();
    scrollToLatest(true);
    act("think");
    try {
      const response = await fetch("/api/ask-ufcsa", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
        body: JSON.stringify({ question, previousQuestion, history, lang }),
      });
      const message = response.ok && await response.json();
      pending.remove();
      if (response.status === 429) {
        appendMessage({ answer: t("Too many questions. Try again in a minute.", "提问太频繁，请一分钟后再试。") });
      } else {
        if (!response.ok) throw new Error("Ask UFCSA unavailable");
        appendMessage(message);
      }
      act("talk");
    } catch {
      gator?.rest();
      pending.remove();
      appendMessage({ answer: t("Ask UFCSA is temporarily unavailable. Please try again.", "Ask UFCSA 暂时不可用，请稍后再试。") });
    } finally {
      send.disabled = false;
      scrollToLatest(true);
    }
  });
}
