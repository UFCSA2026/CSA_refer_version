// Sculpts the mascot off the main thread, so the page never stutters while it is made.
import { parts, sculpt } from "./gator-model.js";

for (const name in parts) {
  const mesh = sculpt(parts[name]);
  postMessage({ name, mesh }, Object.values(mesh).map((list) => list.buffer));
}
postMessage({ done: true });
