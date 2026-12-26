import { partnerInquiries, partnerMessageLimits as limits } from "./layout.js";

// "Partner with us" on the home page: a message form, or WeChat for those who prefer it.
export function openPartnerForm(button, { lang, title, body, email }) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const dialog = document.createElement("dialog");
  dialog.className = "partner-form-dialog";
  dialog.setAttribute("aria-labelledby", "partner-form-title");
  dialog.innerHTML = `
    <button type="button" class="partner-close" aria-label="${t("Close", "关闭")}">×</button>
    <div class="partner-form-intro"><h2 id="partner-form-title"></h2><p data-intro></p></div>
    <div class="partner-form-grid">
      <form>
        <h3>${t("Send us a message", "给我们留言")}</h3>
        <div class="partner-form-pair">
          <label>${t("Name", "姓名")}<input name="name" autocomplete="name" maxlength="${limits.name}" required></label>
          <label>${t("Organization", "机构名称")}<input name="organization" autocomplete="organization" maxlength="${limits.organization}" required></label>
          <label>${t("Your email", "您的邮箱")}<input name="email" type="email" autocomplete="email" maxlength="${limits.email}" required></label>
          <label>${t("Partner type", "合作类型")}<select name="type" required>
            <option value="">${t("Choose one", "请选择")}</option>
            ${partnerInquiries.map(([id, label]) => `<option value="${id}">${label[lang === "zh" ? 1 : 0]}</option>`).join("")}
          </select></label>
        </div>
        <label>${t("Message", "留言")}<textarea name="message" rows="5" maxlength="${limits.message}" required></textarea></label>
        <div class="partner-form-trap" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <p class="partner-form-status" role="status"></p>
        <button class="btn" type="submit">${t("Send", "发送")}</button>
      </form>
      <aside>
        <h3>${t("Prefer WeChat?", "想用微信联系？")}</h3>
        <img src="/ufcsa-wechat-contact.jpg" width="888" height="1131" alt="${t("QR code to add UFCSA on WeChat", "添加 UFCSA 微信好友的二维码")}">
        <p>${t("Scan to add us, or search for", "扫码添加好友，或搜索微信号")} <strong>UF_CSA</strong></p>
      </aside>
    </div>`;
  dialog.querySelector("#partner-form-title").textContent = title;
  dialog.querySelector("[data-intro]").textContent = body;
  const form = dialog.querySelector("form");
  const status = dialog.querySelector(".partner-form-status");

  function failed(text, offerEmail) {
    status.className = "partner-form-status is-error";
    status.textContent = text;
    if (!offerEmail) return;
    // Their words stay in the form, and this link carries them into an email.
    const link = document.createElement("a");
    const values = Object.fromEntries(new FormData(form));
    link.href = `mailto:${email}?subject=${encodeURIComponent("Partner with us: " + values.organization)}&body=${encodeURIComponent(values.message)}`;
    link.textContent = t("Email us instead", "改用邮件联系");
    status.append(" ", link);
  }

  form.onsubmit = async (event) => {
    event.preventDefault();
    const send = form.querySelector("button[type=submit]");
    send.disabled = true;
    status.className = "partner-form-status";
    status.textContent = t("Sending…", "正在发送…");
    try {
      const response = await fetch("/api/partner-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (response.ok) {
        const done = document.createElement("div");
        done.className = "partner-form-done";
        done.innerHTML = `<h3 tabindex="-1">${t("Message sent", "留言已发送")}</h3>
          <p>${t("Thank you. We’ll reply to the email address you gave us.", "谢谢您的来信，我们会回复到您填写的邮箱。")}</p>`;
        form.replaceWith(done);
        done.querySelector("h3").focus();
        return;
      }
      const result = await response.json().catch(() => null);
      if (response.status === 400 && result?.field) {
        failed(t("Please check this field and send again.", "请检查该项内容后重新发送。"));
        form.elements[result.field]?.focus();
      } else if (response.status === 429) {
        failed(t("Too many messages were sent recently. Please try again later.", "近期发送次数过多，请稍后再试。"), true);
      } else {
        failed(t("Your message couldn’t be sent.", "留言未能发送。"), true);
      }
    } catch {
      failed(t("Unable to connect. Please try again.", "连接失败，请重试。"), true);
    } finally {
      send.disabled = false;
    }
  };
  // Clicking outside doesn't close it, so a half-written message isn't lost.
  dialog.querySelector(".partner-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.remove();
    if (button.isConnected) button.focus({ preventScroll: true });
  };
  document.body.append(dialog);
  dialog.showModal();
}
