// Emails to students: a named sender, and the same words as plain text and as simple HTML. Mail filters trust that
// more than bare text from an unnamed address.
export const mailFrom = { email: "accounts@ufcsa.org", name: "UFCSA - UF Chinese Student Association" };
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// `code` is set large on its own line. `link` is a web address in the text that should open when tapped.
export function letter(text, { code, link } = {}) {
  const footer = "UF Chinese Student Association (UFCSA) · 佛罗里达大学中国学生会\nhttps://ufcsa.org";
  const show = (part) => {
    let html = escape(part).replaceAll("\n", "<br>");
    if (link) html = html.replaceAll(escape(link), `<a href="${escape(link)}" style="color:#0b3a8f;word-break:break-all">${escape(link)}</a>`);
    return html;
  };
  return {
    text: text + "\n\n--\n" + footer,
    html: `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:24px;font:16px/1.6 Arial,sans-serif;color:#14264c"><div style="max-width:520px">${
      code ? `<p style="margin:0 0 20px;font-size:28px;font-weight:bold;letter-spacing:4px">${escape(code)}</p>` : ""}${
      text.split("\n\n").map((part) => `<p style="margin:0 0 16px">${show(part)}</p>`).join("")}<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid #d5dbe6;font-size:13px;color:#5a6680">${escape(footer).replace("\n", "<br>")}</p></div></body></html>`,
  };
}
