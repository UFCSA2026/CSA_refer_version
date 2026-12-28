// A small QR code maker for links: bytes, medium error correction, up to 213 characters (versions 1 to 10).
// [error correction bytes per block, then blocks as count × data bytes]
const plans = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const centres = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const exp = new Uint8Array(510), log = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { exp[i] = exp[i + 255] = x; log[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); }
const times = (a, b) => a && b ? exp[log[a] + log[b]] : 0;

function remainder(data, count) {
  let generator = [1];
  for (let i = 0; i < count; i++) generator = [...generator, 0].map((value, at) => value ^ (at ? times(generator[at - 1], exp[i]) : 0));
  const rest = [...data, ...new Array(count).fill(0)];
  for (let i = 0; i < data.length; i++) if (rest[i]) { const lead = rest[i]; generator.forEach((value, at) => { rest[i + at] ^= times(value, lead); }); }
  return rest.slice(data.length);
}
const check = (value, divisor, bits) => { let rest = value << bits; for (let i = 31; i >= bits; i--) if (rest >>> i & 1) rest ^= divisor << i - bits; return value << bits | rest; };

// Returns rows of true (dark) and false.
export function qrCells(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const version = plans.findIndex(([, ...blocks], i) => bytes.length + (i > 8 ? 3 : 2) <= blocks.reduce((sum, count, at) => at % 2 ? sum : sum + count * blocks[at + 1], 0)) + 1;
  if (!version) throw new Error("too long");
  const [correction, ...groups] = plans[version - 1], size = 17 + 4 * version;
  const bits = [], push = (value, count) => { for (let i = count - 1; i >= 0; i--) bits.push(value >> i & 1); };
  push(4, 4); push(bytes.length, version > 9 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);
  const room = groups.reduce((sum, count, at) => at % 2 ? sum : sum + count * groups[at + 1], 0);
  for (let i = 0; i < 4 && bits.length < room * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2));
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);
  const blocks = [];
  for (let g = 0; g < groups.length; g += 2) for (let i = 0; i < groups[g]; i++) blocks.push(data.splice(0, groups[g + 1]));
  const extra = blocks.map((block) => remainder(block, correction)), stream = [];
  for (let i = 0; i < Math.max(...blocks.map((block) => block.length)); i++) for (const block of blocks) if (i < block.length) stream.push(block[i]);
  for (let i = 0; i < correction; i++) for (const block of extra) stream.push(block[i]);

  const cells = Array.from({ length: size }, () => new Array(size).fill(null));
  const square = (row, col, reach, dark) => { for (let r = -reach; r <= reach; r++) for (let c = -reach; c <= reach; c++) if (cells[row + r]?.[col + c] !== undefined) cells[row + r][col + c] = dark(Math.max(Math.abs(r), Math.abs(c))); };
  for (const [row, col] of [[3, 3], [3, size - 4], [size - 4, 3]]) square(row, col, 4, (ring) => ring !== 2 && ring !== 4);
  const marks = centres[version - 1], last = marks.at(-1);
  for (const row of marks) for (const col of marks) if (!(row === 6 && col === 6) && !(row === 6 && col === last) && !(row === last && col === 6)) square(row, col, 2, (ring) => ring !== 1);
  for (let i = 8; i < size - 8; i++) cells[6][i] = cells[i][6] = i % 2 === 0;
  if (version > 6) {
    const code = check(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) cells[Math.floor(i / 3)][size - 11 + i % 3] = cells[size - 11 + i % 3][Math.floor(i / 3)] = Boolean(code >> i & 1);
  }
  // Mask 0 (row + column even) is always valid; scanners cope with it for short links.
  const format = check(0, 0x537, 10) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const on = Boolean(format >> i & 1);
    cells[i < 6 ? i : i < 8 ? i + 1 : size - 15 + i][8] = on;
    cells[8][i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i] = on;
  }
  cells[size - 8][8] = true;
  let at = 0;
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let step = 0; step < size; step++) for (const col of [right, right - 1]) {
      const row = up ? size - 1 - step : step;
      if (cells[row][col] !== null) continue;
      const bit = at < stream.length * 8 && stream[at >> 3] >> 7 - (at & 7) & 1;
      at++;
      cells[row][col] = Boolean(bit) !== ((row + col) % 2 === 0);
    }
  }
  return cells;
}
export function qrSvg(text, label) {
  const cells = qrCells(text), size = cells.length + 8, holder = document.createElement("div");
  holder.className = "hub-qr";
  holder.innerHTML = `<svg viewBox="0 0 ${size} ${size}" role="img" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${cells.flatMap((row, y) => row.map((dark, x) => dark ? `M${x + 4} ${y + 4}h1v1h-1z` : "")).join("")}"/></svg>`;
  holder.firstChild.setAttribute("aria-label", label);
  return holder;
}
