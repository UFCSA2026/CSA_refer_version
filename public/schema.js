export function valid(data, model) {
  function check(value, template, key) {
    if (Array.isArray(template)) {
      if (!Array.isArray(value)) return false;
      if (key === "events")
        return (
          value.length <= 60 && value.every((item) => check(item, template[0]))
        );
      return value.length === 2 && value.every((s) => check(s, ""));
    }
    if (typeof template === "object") {
      return (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(value).length === Object.keys(template).length &&
        Object.keys(template).every((k) => check(value[k], template[k], k))
      );
    }
    if (typeof value !== "string" || value.length > 4000) return false;
    if (key === "email") return /^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(value);
    if (key === "image" && /^\/(campus|[123])\.jpg$/.test(value)) return true;
    if (key === "link" && !value) return true;
    if (["image", "link", "instagram", "links"].includes(key)) {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }
    return !!value.trim();
  }
  return check(data, model);
}
