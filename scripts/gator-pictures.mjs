// Draws public/gator-wardrobe.webp, the small pictures in the Student Hub's dressing room.
// Run it after changing public/gator-wardrobe.js, with the site running locally and Playwright installed:
//   node scripts/gator-pictures.mjs [http://localhost:8787]
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.argv[2] || "http://localhost:8787";
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(base + "/en/first-week");
const picture = await page.evaluate(async () => {
  const [{ loadGator }, { looks, pictures, pictureColumns, wardrobe }] = await Promise.all([import("/gator.js"), import("/gator-wardrobe.js")]);
  const host = document.body.appendChild(document.createElement("div")), gator = await loadGator();
  gator.canvas.style.cssText = "width:300px;height:300px";
  gator.enter(host, false, true);
  // Where each kind of item sits in a 1000 × 1000 picture of the stage: left, top, size, turned.
  const views = { looks: [212, 105, 850, -.12], skin: [270, 230, 460, -.3], face: [305, 270, 390, 0], hat: [230, 60, 540, -.2], eyes: [305, 270, 390, -.15], top: [265, 505, 460, -.15], neck: [330, 505, 340, 0], back: [120, 270, 690, 2.6], hand: [400, 330, 500, 0], tall: [395, 40, 700, 0], friend: [-60, 595, 365, 0] };
  const size = 104, sheet = document.createElement("canvas"), names = pictures();
  sheet.width = pictureColumns * size;
  sheet.height = Math.ceil(names.length / pictureColumns) * size;
  const ink = sheet.getContext("2d");
  ink.imageSmoothingQuality = "high";
  for (const [i, name] of names.entries()) {
    const [slot, key] = name.split(" "), [left, top, wide, turned] = views[wardrobe[slot]?.[key].tall === 2 ? "tall" : slot];
    await gator.dress(slot === "looks" ? looks[key].wear : { [slot]: key });
    gator.turned = turned;
    ink.drawImage(gator.photo(1000, 1000), left, top, wide, wide, i % pictureColumns * size, Math.floor(i / pictureColumns) * size, size, size);
  }
  return sheet.toDataURL("image/webp", .86).split(",")[1];
});
await browser.close();
writeFileSync(new URL("../public/gator-wardrobe.webp", import.meta.url), Buffer.from(picture, "base64"));
