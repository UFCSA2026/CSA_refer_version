// Sculpts the mascot and what it wears off the main thread, so the page never stutters.
import { parts, sculpt } from "./gator-model.js";

onmessage = async ({ data: names }) => {
  let wear;
  for (const name of names || Object.keys(parts)) {
    if (!parts[name]) wear ||= (await import("./gator-wardrobe.js")).wear;
    const mesh = sculpt(parts[name] || wear[name]);
    postMessage({ name, mesh }, Object.values(mesh).map((list) => list.buffer));
  }
  postMessage({ done: true });
};
