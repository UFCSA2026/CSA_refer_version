// A burst of paper from both lower corners of what is on screen of a box. It draws once and cleans up after itself.
const colours = ["#d9480f", "#ff9a57", "#1f5fa8", "#7cbcf0", "#f6c453", "#62a67c", "#f28b9b"];

export function throwConfetti(box) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  if (!pen) return;
  const width = innerWidth, height = innerHeight, sharp = Math.min(devicePixelRatio || 1, 2), at = box.getBoundingClientRect();
  canvas.width = width * sharp;
  canvas.height = height * sharp;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
  pen.scale(sharp, sharp);
  const floor = Math.min(height, Math.max(at.bottom, height * .6)), any = (low, high) => low + Math.random() * (high - low);
  const pieces = Array.from({ length: width < 600 ? 110 : 200 }, (_, i) => {
    const left = i % 2, power = any(.55, 1) * Math.sqrt(height) * 41, angle = any(.95, 1.45);
    return { x: left ? Math.max(0, at.left) : Math.min(width, at.right), y: floor, vx: Math.cos(angle) * power * (left ? 1 : -1) * Math.max(1, width / 900), vy: -Math.sin(angle) * power,
      w: any(7, 13), h: any(5, 9), turn: any(0, 6), spin: any(-7, 7), flip: any(0, 6), sway: any(20, 60), colour: colours[i % colours.length], round: i % 6 === 0, wait: any(0, .35) };
  });
  document.body.append(canvas);
  let start, last;
  requestAnimationFrame(function draw(now) {
    start ??= last = now;
    const step = Math.min(.04, (now - last) / 1000), time = (now - start) / 1000;
    last = now;
    pen.clearRect(0, 0, width, height);
    let flying = 0;
    for (const piece of pieces) {
      if (time < piece.wait) { flying++; continue; }
      piece.vx *= 1 - 1.5 * step;
      piece.vy = Math.min(piece.vy + 950 * step, 170 + piece.sway);
      piece.x += (piece.vx + Math.sin(time * 3 + piece.flip) * piece.sway) * step;
      piece.y += piece.vy * step;
      if (piece.y > height + 20 && piece.vy > 0) continue;
      flying++;
      pen.save();
      pen.translate(piece.x, piece.y);
      pen.rotate(piece.turn + piece.spin * time);
      pen.scale(1, Math.cos(piece.flip + time * 7));
      pen.globalAlpha = Math.min(1, Math.max(0, 6.5 - time));
      pen.fillStyle = piece.colour;
      if (piece.round) { pen.beginPath(); pen.arc(0, 0, piece.h / 1.6, 0, 7); pen.fill(); }
      else pen.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
      pen.restore();
    }
    if (flying && time < 6.5) requestAnimationFrame(draw);
    else canvas.remove();
  });
}
