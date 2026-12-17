let transcript = [];

export function mountAskUfcsa(root, lang) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const widget = document.createElement("section");
  widget.className = "ask-ufcsa";
  widget.innerHTML = `
    <button class="ask-launcher" type="button" aria-label="Ask UFCSA"
      aria-expanded="false" aria-controls="ask-ufcsa-panel">
      <img src="/ask-ufcsa-mascot.png" alt="" width="152" height="152">
      <span>Ask UFCSA</span>
    </button>
    <section class="ask-panel" id="ask-ufcsa-panel" aria-labelledby="ask-ufcsa-title" hidden>
      <div class="ask-heading">
        <div><h2 id="ask-ufcsa-title">Ask UFCSA</h2>
        <p>${t("UFCSA website assistant", "UFCSA 官网问答助手")}</p></div>
        <button class="ask-close" type="button" aria-label="${t("Close chat", "关闭对话")}">×</button>
      </div>
      <div class="ask-thread" role="log" aria-label="${t("Conversation", "对话记录")}">
        <p class="ask-message">${t("Hi! Ask me about UFCSA events, how to join, or where to find something on the site.",
          "你好！可以问我 UFCSA 的活动、加入方式，或者官网上的信息在哪里。")}</p>
      </div>
      <form class="ask-form">
        <input aria-label="${t("Your question", "你的问题")}" name="question"
          placeholder="${t("Type a question…", "输入你的问题…")}" maxlength="500" required>
        <button type="submit">${t("Send", "发送")}</button>
      </form>
    </section>`;
  root.append(widget);
  const launcher = widget.querySelector(".ask-launcher");
  const close = widget.querySelector(".ask-close");
  const panel = widget.querySelector(".ask-panel");
  const thread = widget.querySelector(".ask-thread");
  const form = widget.querySelector("form");
  const input = form.elements.question;
  const send = form.querySelector("button");
  const mascot = launcher.querySelector("img");
  mascot.addEventListener("error", () => { mascot.hidden = true; }, { once: true });

  function scrollToLatest() {
    thread.scrollTop = thread.scrollHeight;
  }
  function renderMessage({ answer, links = [], user = false }) {
    const bubble = document.createElement("div");
    bubble.className = user ? "ask-message ask-user" : "ask-message";
    bubble.textContent = answer;
    for (const source of links) {
      const link = document.createElement("a");
      link.href = source.href;
      link.textContent = source.label;
      bubble.append(link);
    }
    thread.append(bubble);
    return bubble;
  }
  function appendMessage(message) {
    transcript.push(message);
    transcript = transcript.slice(-20);
    return renderMessage(message);
  }
  transcript.forEach(renderMessage);

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    if (open) {
      input.focus();
      scrollToLatest();
    } else {
      launcher.focus();
    }
  }
  launcher.addEventListener("click", () => setOpen(panel.hidden));
  close.addEventListener("click", () => setOpen(false));
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || send.disabled) return;
    const previousQuestion = transcript.findLast((message) => message.user)?.answer;
    appendMessage({ answer: question, user: true });
    input.value = "";
    send.disabled = true;
    const pending = renderMessage({ answer: t("Checking UFCSA’s website…", "正在查找 UFCSA 官网资料…") });
    scrollToLatest();
    try {
      const response = await fetch("/api/ask-ufcsa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, previousQuestion, lang }),
      });
      if (response.status === 429) {
        appendMessage({ answer: t("Too many questions. Try again in a minute.", "提问太频繁，请一分钟后再试。") });
      } else {
        if (!response.ok) throw new Error("Ask UFCSA unavailable");
        appendMessage(await response.json());
      }
    } catch {
      appendMessage({ answer: t("Ask UFCSA is temporarily unavailable. Please try again.", "Ask UFCSA 暂时不可用，请稍后再试。") });
    } finally {
      pending.remove();
      send.disabled = false;
      scrollToLatest();
    }
  });
}
