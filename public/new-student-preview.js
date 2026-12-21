import { pageUrl } from "./layout.js";

export function showNewStudentPreview(lang) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const dialog = document.createElement("dialog");
  dialog.className = "check-in-preview";
  dialog.setAttribute("aria-labelledby", "check-in-title");
  dialog.innerHTML = `
    <div class="check-in-top">
      <span class="check-in-badge">${t("DEMO", "预览演示")}</span>
      <button class="check-in-close" type="button" aria-label="${t("Close", "关闭")}">×</button>
    </div>
    <h2 id="check-in-title"></h2>
    <div class="check-in-body"></div>`;
  document.body.append(dialog);
  dialog.querySelector(".check-in-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => dialog.remove(), { once: true });

  const title = dialog.querySelector("h2");
  const body = dialog.querySelector(".check-in-body");
  function showEmail() {
    title.textContent = t("New Student Check-In", "新生报到");
    body.innerHTML = `
      <p>${t("Check in with UFCSA using your UF email.", "用你的 UF 邮箱完成 UFCSA 学生会新生登记。")}</p>
      <form>
        <label for="check-in-email">${t("UF email", "UF 邮箱")}</label>
        <input id="check-in-email" type="email" placeholder="gator@ufl.edu" autocomplete="email" required>
        <p class="check-in-note">${t("Preview only. Use gator@ufl.edu to try it. No email is sent.", "仅供预览。可用 gator@ufl.edu 体验，系统不会发邮件。")}</p>
        <button class="btn" type="submit">${t("Send verification code", "发送验证码")}</button>
      </form>`;
    const input = body.querySelector("input");
    input.addEventListener("input", () => input.setCustomValidity(""));
    body.querySelector("form").onsubmit = (event) => {
      event.preventDefault();
      if (!/^[^\s@]+@ufl\.edu$/i.test(input.value.trim())) {
        input.setCustomValidity(t("Enter an @ufl.edu email address.", "请输入 @ufl.edu 邮箱。"));
        input.reportValidity();
        return;
      }
      showCode();
    };
  }

  function showCode() {
    title.textContent = t("Verify your email", "验证 UF 邮箱");
    body.innerHTML = `
      <p>${t("Use the demo code below to finish check-in.", "输入下方的演示验证码，体验完成报到。")}</p>
      <div class="check-in-demo-code">${t("Demo code", "演示验证码")} <strong>123456</strong></div>
      <form>
        <label for="check-in-code">${t("Verification code", "验证码")}</label>
        <input id="check-in-code" type="text" inputmode="numeric" autocomplete="off" maxlength="6" required>
        <div class="check-in-actions">
          <button class="btn" type="submit">${t("Complete check-in", "完成报到")}</button>
          <button class="check-in-back" type="button">${t("Back", "返回")}</button>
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
      if (code.value.trim() !== "123456") {
        code.setCustomValidity(t("Use the demo code 123456.", "请输入演示验证码 123456。"));
        code.reportValidity();
        return;
      }
      showSuccess();
    };
  }

  function showSuccess() {
    title.textContent = t("Welcome to the UFCSA community!", "欢迎加入 UFCSA 社区！");
    title.tabIndex = -1;
    const groups = [
      [t("Main group", "新生主群"), t("Meet other students and get welcome event updates.", "认识新同学，查看迎新通知。")],
      [t("Carpool group", "拼车群"), t("Find or offer a ride.", "找拼车或分享空余座位。")],
      [t("Housing group", "租房群"), t("Find rentals, sublets, or roommates.", "找房、转租或找室友。")],
      [t("Buy & sell group", "二手群"), t("Buy, sell, or give away items.", "买卖二手物品，也可以免费转送。")],
    ];
    body.innerHTML = `
      <p>${t("You’ve completed the demo check-in. Choose any UFCSA WeChat groups you’d like to join.", "你已完成演示报到。可以按需要选择想加入的微信群。")}</p>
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
      </div>`;
    title.focus();
  }

  showEmail();
  dialog.showModal();
}
