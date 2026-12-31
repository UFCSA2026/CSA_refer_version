import { pageUrl } from "./layout.js";

export function showNewStudentPreview(lang, { inGuide = false } = {}) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const dialog = document.createElement("dialog");
  dialog.className = "check-in-preview";
  dialog.setAttribute("aria-labelledby", "check-in-title");
  dialog.innerHTML = `
    <div class="check-in-top">
      <span class="check-in-badge">UFCSA</span>
      <button class="check-in-close" type="button" aria-label="${t("Close", "关闭")}">×</button>
    </div>
    <h2 id="check-in-title"></h2>
    <div class="check-in-body"></div>`;
  document.body.append(dialog);
  dialog.querySelector(".check-in-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => dialog.remove(), { once: true });

  const title = dialog.querySelector("h2");
  const body = dialog.querySelector(".check-in-body");
  let email = "";

  async function submit(form, action, payload, onSuccess) {
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    const status = form.querySelector('[role="status"]');
    status.textContent = "";
    try {
      const response = await fetch("/api/check-in/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (response.ok) {
        onSuccess(result);
      } else if (response.status === 429) {
        status.textContent = t("Too many attempts. Please wait a minute.", "尝试次数过多，请稍等一分钟。");
      } else if (result?.error === "code") {
        status.textContent = t("The code is incorrect or expired. You can request a new code.", "验证码错误或已失效，可以重新获取。");
      } else if (result?.error === "mail") {
        status.textContent = t("We couldn’t send the code to that address. Please tell UFCSA this code:", "验证码未能发送到该邮箱，请将此代码告知学联：") + " " + (result.reason || "");
      } else {
        status.textContent = t("Check-in is temporarily unavailable. Please try again.", "暂时无法报到，请重试。");
      }
    } catch {
      status.textContent = t("Unable to connect. Please try again.", "连接失败，请重试。");
    } finally {
      button.disabled = false;
    }
  }

  function showEmail() {
    title.textContent = t("New Student Check-In", "新生报到");
    body.innerHTML = `
      <p>${t("Check in with UFCSA using your UF email.", "用你的 UF 邮箱完成 UFCSA 学生会新生登记。")}</p>
      <form>
        <label for="check-in-email">${t("UF email", "UF 邮箱")}</label>
        <input id="check-in-email" type="email" placeholder="gator@ufl.edu" autocomplete="email" required>
        <p class="check-in-note">${t("UFCSA saves your verified email to record your check-in.", "UFCSA 会保存验证后的邮箱，用于记录报到。")}</p>
        <p role="status"></p>
        <button class="btn" type="submit">${t("Send verification code", "发送验证码")}</button>
      </form>`;
    const input = body.querySelector("input");
    input.value = email;
    input.addEventListener("input", () => input.setCustomValidity(""));
    body.querySelector("form").onsubmit = (event) => {
      event.preventDefault();
      if (!/^[^\s@]+@ufl\.edu$/i.test(input.value.trim())) {
        input.setCustomValidity(t("Enter an @ufl.edu email address.", "请输入 @ufl.edu 邮箱。"));
        input.reportValidity();
        return;
      }
      email = input.value.trim();
      submit(event.currentTarget, "send-code", { email }, showCode);
    };
  }

  function showCode() {
    title.textContent = t("Verify your email", "验证 UF 邮箱");
    body.innerHTML = `
      <p>${t("Check your UF inbox for the verification code. The code expires in 20 minutes.", "请查看 UF 邮箱，输入收到的验证码。验证码 20 分钟内有效。")}</p>
      <form>
        <label for="check-in-code">${t("Verification code", "验证码")}</label>
        <input id="check-in-code" type="text" autocomplete="one-time-code" maxlength="8" pattern="[A-Fa-f0-9]{8}" required>
        <p role="status"></p>
        <div class="check-in-actions">
          <button class="btn" type="submit">${t("Complete check-in", "完成报到")}</button>
          <button class="check-in-back" type="button">${t("Change email or resend", "更换邮箱或重发")}</button>
        </div>
      </form>`;
    const code = body.querySelector("input");
    code.focus();
    code.addEventListener("input", () => code.setCustomValidity(""));
    body.querySelector(".check-in-back").onclick = () => {
      showEmail();
      body.querySelector("input").focus();
    };
    body.querySelector("form").onsubmit = (event) => {
      event.preventDefault();
      submit(event.currentTarget, "verify", { email, code: code.value.trim() }, showSuccess);
    };
  }

  function showSuccess({ already }) {
    title.textContent = t("Welcome to the UFCSA community!", "欢迎加入 UFCSA 社区！");
    title.tabIndex = -1;
    const groups = [
      [t("Main group", "新生主群"), t("Meet other students and get welcome event updates.", "认识新同学，查看迎新通知。")],
      [t("Carpool group", "拼车群"), t("Find or offer a ride.", "找拼车或分享空余座位。")],
      [t("Housing group", "租房群"), t("Find rentals, sublets, or roommates.", "找房、转租或找室友。")],
      [t("Buy & sell group", "二手群"), t("Buy, sell, or give away items.", "买卖二手物品，也可以免费转送。")],
    ];
    body.innerHTML = `
      <p>${t("You’ve completed check-in. Choose any UFCSA WeChat groups you’d like to join.", "你已完成报到。可以按需要选择想加入的微信群。")}</p>
      <div class="check-in-group-list">
        ${groups.map(([name, description]) => `
          <details>
            <summary><strong>${name}</strong><span>${description}</span></summary>
            <figure class="check-in-wechat">
              <div class="check-in-qr"><span>${t("QR code placeholder", "二维码预留位")}</span></div>
              <figcaption>${name}</figcaption>
              <p class="check-in-note">${t("The group’s QR code will appear here.", "之后会在这里显示该群的真实二维码。")}</p>
            </figure>
          </details>`).join("")}
      </div>
      <div class="check-in-actions">
        <a class="btn" href="${pageUrl(lang, { slug: "events" })}">${t("Explore Events", "查看近期活动")}</a>
        <a class="check-in-back" href="${pageUrl(lang, { slug: "resources" })}">${t("Student Resources", "新生资源")}</a>
        ${inGuide
          ? `<button type="button" class="check-in-back" data-return-guide>${t("Back to checklist", "返回清单")}</button>`
          : `<a class="check-in-back" href="/first-week?lang=${lang}">${t("First Week at UF", "新生第一周指南")}</a>`}
      </div>`;
    if (inGuide) body.querySelector("[data-return-guide]").onclick = () => dialog.close();
    if (already) body.querySelector("p").textContent = t("This email is already checked in. You can still view the groups below.", "这个邮箱已完成报到。你仍然可以查看下方群入口。");
    title.focus();
  }

  showEmail();
  dialog.showModal();
}
