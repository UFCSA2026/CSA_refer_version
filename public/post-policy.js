// One allowlist for post HTML. The Worker applies it with HTMLRewriter before
// saving; browsers apply it again with DOMPurify when pasting and rendering.
// Anything not listed here is removed. Keep both sides in sync by editing only this file.

import { gatorConnect } from "./layout.js";

export const postBodyLimit = 1_000_000;
export const postRequestLimit = 1_300_000;
export const postFieldLimits = { title: 200, subtitle: 300, summary: 600, coverAlt: 300, slug: 80 };

const svgTags = ["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text",
  "tspan", "defs", "lineargradient", "radialgradient", "stop", "clippath", "use", "image", "desc"];

export const allowedTags = new Set([
  "a", "abbr", "article", "aside", "b", "bdi", "bdo", "blockquote", "br", "caption", "center", "cite",
  "code", "col", "colgroup", "dd", "del", "div", "dl", "dt", "em", "figcaption", "figure", "font",
  "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "i", "img", "ins", "kbd", "li", "mark",
  "ol", "p", "pre", "q", "s", "section", "small", "span", "strike", "strong", "sub", "sup", "table",
  "tbody", "td", "tfoot", "th", "thead", "time", "tr", "u", "ul", "wbr", "video", "audio", "source",
  "iframe", ...svgTags,
]);

// Removed together with everything inside them. Other unknown tags are unwrapped.
export const droppedTags = new Set([
  "script", "style", "noscript", "template", "object", "embed", "applet", "form", "input", "button",
  "select", "option", "optgroup", "textarea", "meta", "link", "base", "head", "title", "frame",
  "frameset", "math", "animate", "animatetransform", "animatemotion", "set", "foreignobject", "xmp",
  "plaintext", "portal", "dialog", "canvas", "slot", "mpvoice", "mpvideo", "mp-common-profile",
  "mp-miniprogram", "qqmusic",
]);

const globalAttributes = new Set(["style", "class", "id", "title", "lang", "dir", "align", "valign", "width",
  "height", "bgcolor", "border", "cellpadding", "cellspacing", "colspan", "rowspan", "span", "color",
  "face", "size", "start", "type", "reversed", "datetime", "name"]);
const svgAttributes = new Set(["viewbox", "preserveaspectratio", "xmlns", "xmlns:xlink", "version", "x", "y",
  "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "fx", "fy", "d", "points", "fill", "fill-opacity",
  "fill-rule", "stroke", "stroke-width", "stroke-opacity", "stroke-linecap", "stroke-linejoin",
  "stroke-dasharray", "stroke-dashoffset", "stroke-miterlimit", "opacity", "transform", "gradientunits",
  "gradienttransform", "spreadmethod", "offset", "stop-color", "stop-opacity", "clip-path", "clip-rule",
  "clippathunits", "font-size", "font-family", "font-weight", "font-style", "text-anchor",
  "dominant-baseline", "letter-spacing", "dx", "dy", "href", "xlink:href", "visibility", "display",
  "overflow", "vector-effect", "textlength", "lengthadjust"]);
// Attributes that only make sense on some tags.
const tagAttributes = {
  href: ["a", "use", "image"], "xlink:href": ["use", "image"], target: ["a"], rel: ["a"],
  src: ["img", "video", "audio", "source", "iframe"], alt: ["img"], "data-src": ["img"],
  controls: ["video", "audio"], poster: ["video"], preload: ["video", "audio"], loop: ["video", "audio"],
  muted: ["video"], playsinline: ["video"], allowfullscreen: ["iframe"], frameborder: ["iframe"],
};
export const allowedAttributes = new Set([...globalAttributes, ...svgAttributes, ...Object.keys(tagAttributes)]);

// Video hosts whose players may stay in a post. Everything else is removed.
export const iframeHosts = ["v.qq.com", "player.bilibili.com", "www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"];
// Dedicated H5 pages may only embed Xiumi's own hosts.
export const embedHost = (host) => host === "xiumi.us" || host.endsWith(".xiumi.us");

const parseUrl = (value) => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};
// Browsers ignore tabs, newlines and control characters inside URLs. Remove them before checking.
const compact = (value) => String(value).replace(/[\u0000-\u0020\u007f-\u009f]/g, "");

// Images and media: HTTPS, protocol-relative, or a same-site path. http:// is upgraded.
export function mediaUrl(value) {
  let url = compact(value);
  if (url.startsWith("//")) url = "https:" + url;
  if (/^http:\/\//i.test(url)) url = "https://" + url.slice(7);
  if (/^\/(?!\/)[\w\-./%]*$/.test(url)) return url;
  const parsed = parseUrl(url);
  return parsed?.protocol === "https:" ? parsed.href : null;
}

export function linkUrl(value) {
  const url = compact(value);
  if (url.startsWith("#") || /^\/(?!\/)/.test(url)) return url;
  const parsed = parseUrl(url.startsWith("//") ? "https:" + url : url);
  return parsed && ["https:", "http:", "mailto:", "tel:"].includes(parsed.protocol) && !gatorConnect(parsed.href) ? parsed.href : null;
}

export function iframeUrl(value) {
  const parsed = parseUrl(mediaUrl(value) || "");
  return parsed && iframeHosts.includes(parsed.hostname) ? parsed.href : null;
}

export const externalUrl = (url) => /^https:\/\//i.test(url);

const cssProperties = new Set(["color", "background", "background-color", "background-image",
  "background-size", "background-position", "background-position-x", "background-position-y",
  "background-repeat", "background-clip", "background-origin", "background-attachment", "font",
  "font-family", "font-size", "font-style", "font-weight", "font-variant", "line-height",
  "letter-spacing", "word-spacing", "text-align", "text-align-last", "text-decoration",
  "text-decoration-line", "text-decoration-color", "text-decoration-style", "text-indent",
  "text-transform", "text-shadow", "text-overflow", "text-underline-offset", "white-space",
  "word-break", "word-wrap", "overflow-wrap", "hyphens", "vertical-align", "direction", "writing-mode",
  "margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "padding", "padding-top",
  "padding-right", "padding-bottom", "padding-left", "border", "border-top", "border-right",
  "border-bottom", "border-left", "border-width", "border-style", "border-color", "border-radius",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius",
  "border-bottom-right-radius", "border-collapse", "border-spacing", "box-sizing", "box-shadow",
  "outline", "width", "min-width", "max-width", "height", "min-height", "max-height", "display",
  "float", "clear", "overflow", "overflow-x", "overflow-y", "visibility", "opacity", "position", "top",
  "right", "bottom", "left", "z-index", "transform", "transform-origin", "flex", "flex-direction",
  "flex-wrap", "flex-flow", "flex-grow", "flex-shrink", "flex-basis", "order", "justify-content",
  "justify-items", "justify-self", "align-items", "align-content", "align-self", "place-items",
  "place-content", "gap", "row-gap", "column-gap", "grid-template-columns", "grid-template-rows",
  "grid-column", "grid-row", "grid-area", "list-style", "list-style-type", "list-style-position",
  "table-layout", "caption-side", "empty-cells", "object-fit", "object-position", "aspect-ratio",
  "fill", "stroke", "stroke-width", "isolation", "mix-blend-mode", "filter", "zoom", "columns",
  "column-count", "column-width", "-webkit-text-stroke", "-webkit-text-fill-color",
  "-webkit-background-clip", "-webkit-box-orient", "-webkit-line-clamp", "caret-color",
  "clip-path", "shape-outside"]);
// Bordered borders and margins have many longhands, such as border-top-width.
const cssPrefixes = ["border-", "margin-", "padding-", "font-", "text-", "background-", "grid-", "list-style-"];

// Returns safe CSS declarations, or "" when nothing safe remains.
export function cleanStyle(style) {
  if (typeof style !== "string" || style.length > 12000) return "";
  const css = style.replace(/\/\*[\s\S]*?\*\//g, "");
  if (/[\\<>]|expression|javascript:|vbscript:|@import|behavior|-moz-binding/i.test(css)) return "";
  const kept = [];
  for (const declaration of splitDeclarations(css)) {
    const colon = declaration.indexOf(":");
    if (colon < 1) continue;
    const name = declaration.slice(0, colon).trim().toLowerCase();
    const value = declaration.slice(colon + 1).trim();
    if (!value || !/^-?[a-z][a-z-]*$/.test(name)) continue;
    if (!cssProperties.has(name) && !cssPrefixes.some((prefix) => name.startsWith(prefix))) continue;
    if (name === "position" && !/^(static|relative|absolute)(\s*!important)?$/i.test(value)) continue;
    if (/(^|[^-\w])(image-set|element|paint|attr|env)\(/i.test(value)) continue;
    let safe = true;
    const rewritten = value.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (_, quote, inner) => {
      const url = name === "clip-path" || name === "fill" || name === "stroke"
        ? (/^#[\w-]+$/.test(inner) ? inner : null) : mediaUrl(inner);
      if (!url) safe = false;
      return `url("${url}")`;
    });
    if (safe) kept.push(`${name}: ${rewritten}`);
  }
  return kept.join("; ");
}

function splitDeclarations(css) {
  const parts = [];
  let depth = 0, quote = "", start = 0;
  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "(") depth++;
    else if (char === ")") depth = Math.max(0, depth - 1);
    else if (char === ";" && !depth) {
      parts.push(css.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(css.slice(start));
  return parts;
}

const svgReference = (value) => /^url\(\s*['"]?#[\w-]+['"]?\s*\)$/i.test(value.trim());

// Returns the attribute value to keep, or null to remove it.
export function cleanAttribute(tag, name, value) {
  if (!allowedAttributes.has(name) || typeof value !== "string" || value.length > 4000) return null;
  if (tagAttributes[name] && !tagAttributes[name].includes(tag)) return null;
  if (svgAttributes.has(name) && !globalAttributes.has(name) && !tagAttributes[name] && !svgTags.includes(tag)) return null;
  switch (name) {
    case "style": return cleanStyle(value) || null;
    case "id": case "name": return /^[A-Za-z][\w:.-]{0,80}$/.test(value) ? value : null;
    case "class": return value.split(/\s+/).filter((part) => /^[\w-]{1,60}$/.test(part)).join(" ") || null;
    case "href":
    case "xlink:href":
      if (tag === "a") return linkUrl(value);
      if (tag === "use") return /^#[\w-]+$/.test(value) ? value : null;
      if (tag === "image") return mediaUrl(value);
      return null;
    case "src": return tag === "iframe" ? iframeUrl(value) : mediaUrl(value);
    case "data-src": case "poster": return mediaUrl(value);
    case "target": return "_blank";
    case "rel": return "noopener noreferrer";
    case "fill": case "stroke": case "clip-path":
      return /url\(/i.test(value) ? (svgReference(value) ? value : null) : (/^[#\w\s().,%-]*$/.test(value) ? value : null);
    case "width": case "height": case "border": case "cellpadding": case "cellspacing":
    case "colspan": case "rowspan": case "span": case "size": case "start":
      return /^[\d.]+(%|px|em|rem)?$/.test(value.trim()) ? value.trim() : null;
    default:
      return /[<>]|javascript:|expression\(/i.test(value) ? null : value;
  }
}

// Adds what a kept element must carry, such as a sandbox on video players.
export function requiredAttributes(tag, attributes) {
  if (tag === "a" && /^(https?:)?\/\//i.test(attributes.href || "")) return { target: "_blank", rel: "noopener noreferrer" };
  if (tag === "iframe") return { sandbox: "allow-scripts allow-same-origin allow-presentation allow-popups", referrerpolicy: "no-referrer", loading: "lazy" };
  if (tag === "img") return { loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" };
  return {};
}

// External images in a sanitized body: <img>, <svg><image> and CSS backgrounds.
export function externalImages(html) {
  const found = new Set();
  for (const match of html.matchAll(/<(?:img|image)\b[^>]*?\s(?:src|href|xlink:href)="(https:\/\/[^"]+)"/gi)) found.add(match[1]);
  for (const match of html.matchAll(/url\(&quot;(https:\/\/[^&]+?)&quot;\)|url\("(https:\/\/[^"]+?)"\)/gi)) found.add(match[1] || match[2]);
  return [...found];
}

export function mediaIds(html) {
  return [...new Set([...String(html).matchAll(/\/media\/([0-9a-f]{32})(?![0-9a-f])/g)].map((m) => m[1]))];
}

export const postSlug = (value) => typeof value === "string" && value.length <= postFieldLimits.slug &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
