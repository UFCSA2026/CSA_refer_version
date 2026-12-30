// The student handbook on the Resources page: page by page, for signed-in students only.
// pdf.js (public/pdfjs) is loaded when the section comes near the screen.
const token = () => sessionStorage.getItem("ufcsa.student");
const load = (query = "") => fetch("/api/handbook" + query, { headers: { Authorization: "Bearer " + token() }, cache: "no-store" });

export function mountHandbook(main, lang) {
  const root = main.querySelector("[data-handbook]");
  if (!root || root.dataset.preview !== undefined) return;
  const t = (en, cn) => lang === "zh" ? cn : en;
  const note = root.querySelector(".handbook-note p"), actions = root.querySelector(".handbook-actions"), closed = root.querySelector(".handbook-closed");
  const make = (tag, props, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const say = (text, ...buttons) => { note.textContent = text; actions.replaceChildren(...buttons); };
  const press = (text, onclick, className = "resource-button") => make("button", { type: "button", className, onclick }, text);

  const signedOut = () => say(root.dataset.signIn, press(t("Sign in", "登录"), () => document.dispatchEvent(new CustomEvent("ufcsa:sign-in", { detail: start }))));
  const failed = () => say(t("The handbook couldn’t be loaded.", "手册加载失败。"), press(t("Try again", "重试"), start));
  async function start() {
    if (!root.isConnected) return;
    if (!token()) return signedOut();
    say(t("Opening the handbook…", "正在打开手册…"));
    try {
      const response = await load("?info");
      if (response.status === 401) return signedOut();
      if (!response.ok) throw new Error("handbook");
      if (!(await response.json()).size) return say(root.dataset.soon);
      // The opened book takes this much room, so sections below it don't jump when it loads.
      const width = root.clientWidth, wide = width >= 820;
      closed.style.boxSizing = "border-box";
      closed.style.minHeight = Math.round((wide ? Math.min(560, width - 128) : Math.min(560, width - (innerWidth <= 720 ? 16 : 128))) * 210 / 148 + 140) + "px";
      const watcher = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        open().catch((error) => { console.error("Handbook", error); if (root.isConnected) failed(); });
      }, { rootMargin: "500px" });
      watcher.observe(root);
    } catch { failed(); }
  }

  async function open() {
    const [pdfjs, response] = await Promise.all([import("./pdfjs/pdf.min.mjs"), load()]);
    if (response.status === 401) return signedOut();
    if (!response.ok) throw new Error("handbook");
    const file = await response.blob();
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    if (!root.isConnected) return pdf.loadingTask.destroy();

    const pages = make("div", { className: "handbook-pages" }), number = make("span", { className: "handbook-number" });
    number.setAttribute("role", "status");
    const step = (text, label, by) => {
      const button = press(text, () => turn(by), "handbook-turn");
      button.setAttribute("aria-label", label);
      return button;
    };
    const back = step("‹", t("Previous page", "上一页"), -1), next = step("›", t("Next page", "下一页"), 1);
    const address = URL.createObjectURL(file);
    const save = make("a", { className: "resource-button", href: address, download: "UFCSA-Student-Handbook.pdf" }, t("Download PDF", "下载 PDF"));
    const chapters = make("select");
    chapters.setAttribute("aria-label", t("Chapters", "章节"));
    chapters.append(new Option(t("Chapters", "目录"), ""));
    const pageOf = async (dest) => {
      const target = typeof dest === "string" ? await pdf.getDestination(dest) : dest;
      return target ? await pdf.getPageIndex(target[0]) + 1 : 0;
    };
    for (const entry of await pdf.getOutline() || []) {
      const page = await pageOf(entry.dest).catch(() => 0);
      if (page) chapters.append(new Option(entry.title, page));
    }
    chapters.hidden = chapters.options.length < 2;
    chapters.onchange = () => { if (chapters.value) go(Number(chapters.value)); chapters.value = ""; };
    const book = make("div", { className: "handbook-book", tabIndex: 0 }, back, pages, next);
    book.setAttribute("role", "group");
    book.setAttribute("aria-label", t("Student handbook. Use the arrow keys to turn pages.", "学生手册，可用左右方向键翻页。"));
    book.onkeydown = (event) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (by) { event.preventDefault(); turn(by); }
    };
    // A sideways swipe turns the page, unless the page is zoomed in.
    let touch;
    pages.addEventListener("touchstart", (event) => { touch = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
    pages.addEventListener("touchend", (event) => {
      if (!touch || (visualViewport?.scale || 1) > 1.05) return;
      const x = event.changedTouches[0].clientX - touch.clientX, y = event.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) turn(x < 0 ? 1 : -1);
    }, { passive: true });

    closed.remove();
    root.append(book, make("div", { className: "handbook-bar" }, chapters, number, save));

    // Wide screens show an open book: the cover alone, then two pages at a time.
    let current = 1, drawing = 0, wide;
    const first = (page) => wide && page > 1 ? page - page % 2 : page;
    const shown = () => wide && current > 1 && current < pdf.numPages ? [current, current + 1] : [current];
    const turn = (by) => go(by < 0 ? first(current) - 1 : shown().at(-1) + 1);
    function go(page) {
      if (page < 1 || page > pdf.numPages) return;
      current = first(page);
      draw();
    }
    async function draw() {
      const turnNumber = ++drawing, list = shown();
      back.disabled = current === 1;
      next.disabled = list.at(-1) === pdf.numPages;
      number.textContent = t(`Page${list.length > 1 ? "s" : ""} ${list.join("–")} of ${pdf.numPages}`, `第 ${list.join("–")} 页，共 ${pdf.numPages} 页`);
      const sheets = await Promise.all(list.map(sheet));
      if (turnNumber !== drawing || !root.isConnected) return;
      pages.classList.toggle("is-spread", list.length > 1);
      pages.replaceChildren(...sheets);
      // The next pages are ready before they are asked for.
      for (const page of [list.at(-1) + 1, list.at(-1) + 2]) if (page <= pdf.numPages) pdf.getPage(page);
    }
    async function sheet(index) {
      const page = await pdf.getPage(index), size = page.getViewport({ scale: 1 });
      const width = Math.min(book.clientWidth / (wide ? 2 : 1), 640) * Math.min(3, Math.max(2, devicePixelRatio * 1.25));
      const view = page.getViewport({ scale: width / size.width });
      const canvas = make("canvas", { width: Math.round(view.width), height: Math.round(view.height) });
      canvas.setAttribute("aria-hidden", "true");
      const [, text, notes] = await Promise.all([page.render({ canvas, viewport: view }).promise, page.getTextContent(), page.getAnnotations()]);
      const paper = make("div", { className: "handbook-page" }, canvas, make("p", { className: "only-read", lang: "zh-Hans" }, text.items.map((item) => item.str).join("")));
      for (const entry of notes) {
        if (entry.subtype !== "Link" || !entry.url && !entry.dest) continue;
        const [x1, y1] = view.convertToViewportPoint(entry.rect[0], entry.rect[1]), [x2, y2] = view.convertToViewportPoint(entry.rect[2], entry.rect[3]), link = make("a");
        if (entry.url) Object.assign(link, { href: entry.url, target: "_blank", rel: "noopener noreferrer" });
        else Object.assign(link, { href: "#handbook", onclick: async (event) => { event.preventDefault(); go(await pageOf(entry.dest)); } });
        link.setAttribute("aria-label", entry.url || t("Go to chapter", "前往章节"));
        Object.assign(link.style, { left: Math.min(x1, x2) / view.width * 100 + "%", top: Math.min(y1, y2) / view.height * 100 + "%", width: Math.abs(x2 - x1) / view.width * 100 + "%", height: Math.abs(y2 - y1) / view.height * 100 + "%" });
        paper.append(link);
      }
      return paper;
    }
    let last = 0;
    new ResizeObserver(([entry], observer) => {
      if (!root.isConnected) {
        observer.disconnect();
        URL.revokeObjectURL(address);
        pdf.loadingTask.destroy();
        return;
      }
      const width = Math.round(entry.contentRect.width);
      if (!width || Math.abs(width - last) < 40) return;
      last = width;
      wide = width >= 820;
      current = first(current);
      draw();
    }).observe(root);
  }
  start();
}
