// Draws public/gator-wardrobe.webp, the small pictures in the Student Hub's dressing room.
// Run it after changing public/gator-wardrobe.js, with the site running locally and Playwright installed:
//   node scripts/gator-pictures.mjs [http://localhost:8787]
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.argv[2] || "http://localhost:8787";
const browser = await chromium.launch();
const pages = await Promise.all([0, 1].map(() => browser.newPage()));
// Two pages draw every other picture each, so it takes half as long.
const halves = await Promise.all(pages.map(async (page, turn) => { await page.goto(base + "/en/first-week"); return page.evaluate(async (turn) => {
  const [{ loadGator }, { pictures, pictureColumns, sets, wardrobe }] = await Promise.all([import("/gator.js"), import("/gator-wardrobe.js")]);
  const host = document.body.appendChild(document.createElement("div")), gator = await loadGator();
  gator.canvas.style.cssText = "width:300px;height:300px";
  gator.enter(host, false, true);
  // Where each kind of item sits in a 1000 × 1000 picture of the stage: left, top, size, turned.
  const views = { looks: [212, 105, 850, -.12], skin: [270, 230, 460, -.3], face: [305, 270, 390, 0], hat: [230, 60, 540, -.2], eyes: [305, 270, 390, -.15], top: [265, 505, 460, -.15], neck: [330, 505, 340, 0], back: [120, 270, 690, 2.6], hand: [470, 360, 480, .2], glove: [370, 180, 620, 0], bag: [470, 450, 500, .2], tall: [380, 40, 620, 0] };
  const size = 104, sheet = document.createElement("canvas"), names = pictures();
  sheet.width = pictureColumns * size;
  sheet.height = Math.ceil(names.length / pictureColumns) * size;
  const ink = sheet.getContext("2d");
  ink.imageSmoothingQuality = "high";
  for (const [i, name] of names.entries()) {
    if (i % 2 !== turn) continue;
    const [slot, key] = name.split(" "), [left, top, wide, turned] = views[wardrobe[slot]?.[key].tall === 2 ? "tall" : key === "foam" ? "glove" : ["handbag", "briefcase", "firstaid"].includes(key) ? "bag" : slot in sets ? "looks" : slot];
    await gator.dress(sets[slot] ? sets[slot][key].wear : { [slot]: key });
    gator.turned = turned;
    ink.drawImage(gator.photo(1000, 1000), left, top, wide, wide, i % pictureColumns * size, Math.floor(i / pictureColumns) * size, size, size);
  }
  return sheet.toDataURL("image/png");
}, turn); }));
const picture = await pages[0].evaluate(async (halves) => {
  const [one, two] = await Promise.all(halves.map(async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; }));
  const sheet = document.createElement("canvas"), ink = sheet.getContext("2d");
  sheet.width = one.width; sheet.height = one.height;
  ink.drawImage(one, 0, 0); ink.drawImage(two, 0, 0);
  return sheet.toDataURL("image/webp", .86).split(",")[1];
}, halves);
await browser.close();
writeFileSync(new URL("../public/gator-wardrobe.webp", import.meta.url), Buffer.from(picture, "base64"));
