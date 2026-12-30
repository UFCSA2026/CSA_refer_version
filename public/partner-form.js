import { partnerInquiries, partnerMessageLimits as limits } from "./layout.js";
import { cardsOf, textOf } from "./site-content.js";

const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

// The message form. The Partners page shows it at its end; the pop-up has it too.
export function partnerFields(data, lang) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const words = (key) => esc(t(...textOf(data, key)));
  return `<form class="partner-fields">
        <h3 data-builder-item="partners-texts">${words("formTitle")}</h3>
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
      </form>`;
}

// "Partner with us": a message form, or WeChat for those who prefer it.
export function openPartnerForm(button, { lang, title, body, email, data }) {
  const words = (key) => esc(t(...textOf(data, key)));
  const code = cardsOf(data, "popups")[0];
  const t = (en, zh) => lang === "zh" ? zh : en;
  const dialog = document.createElement("dialog");
  dialog.className = "partner-form-dialog";
  dialog.setAttribute("aria-labelledby", "partner-form-title");
  dialog.innerHTML = `
    <button type="button" class="partner-close" aria-label="${t("Close", "关闭")}">×</button>
    <div class="partner-form-intro"><h2 id="partner-form-title"></h2><p data-intro></p></div>
    <div class="partner-form-grid">
      ${partnerFields(data, lang)}
      <aside>
        <h3>${words("formWechat")}</h3>
        ${code.image ? `<img src="${esc(code.image)}" width="888" height="1131" alt="${esc(t(...(code.alt || ["", ""])))}">` : ""}
        <p>${words("formScan").replace("UF_CSA", "<strong>UF_CSA</strong>")}</p>
      </aside>
    </div>`;
  dialog.querySelector("#partner-form-title").textContent = title;
  dialog.querySelector("[data-intro]").textContent = body;
  bindPartnerFields(dialog.querySelector("form"), { lang, email, data });
  // Clicking outside doesn't close it, so a half-written message isn't lost.
  dialog.querySelector(".partner-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.remove();
    if (button.isConnected) button.focus({ preventScroll: true });
  };
  document.body.append(dialog);
  dialog.showModal();
}

// Sends the form. `extra` gives lines to put above the message, such as the chosen ways to partner.
export function bindPartnerFields(form, { lang, email, data, extra = () => "" }) {
  const t = (en, zh) => lang === "zh" ? zh : en;
  const words = (key) => esc(t(...textOf(data, key)));
  const values = () => {
    const entries = Object.fromEntries(new FormData(form));
    const above = extra();
    return { ...entries, message: (above ? `${above}\n\n${entries.message}` : entries.message).slice(0, limits.message) };
  };
  const status = form.querySelector(".partner-form-status");

  function failed(text, offerEmail) {
    status.className = "partner-form-status is-error";
    status.textContent = text;
    if (!offerEmail) return;
    // Their words stay in the form, and this link carries them into an email.
    const link = document.createElement("a");
    const { organization, message } = values();
    link.href = `mailto:${email}?subject=${encodeURIComponent("Partner with us: " + organization)}&body=${encodeURIComponent(message)}`;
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
        body: JSON.stringify(values()),
      });
      if (response.ok) {
        const done = document.createElement("div");
        done.className = "partner-form-done";
        done.innerHTML = `<h3 tabindex="-1">${words("formSent")}</h3>
          <p>${words("formThanks")}</p>`;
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
}
