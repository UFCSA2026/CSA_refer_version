// Draws and animates the 3D mascot beside Ask UFCSA. One canvas is shared by every page view.
import { headCentre, mouthHole, neck, smile } from "./gator-model.js";

const { sin, cos, PI, min, max, abs, exp, random } = Math;
const smooth = (a, b, v) => { v = min(max((v - a) / (b - a), 0), 1); return v * v * (3 - 2 * v); };

/* Small column-major matrix helpers. */
function times(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return out;
}
const chain = (...all) => all.reduce(times);
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const scale = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const turnX = (a) => [1, 0, 0, 0, 0, cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1];
const turnY = (a) => [cos(a), 0, -sin(a), 0, 0, 1, 0, 0, sin(a), 0, cos(a), 0, 0, 0, 0, 1];
const turnZ = (a) => [cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/* Materials, in the order the fragment shader knows them. */
const skin = { head: 0, jaw: 1, tongue: 2, teeth: 3, jawTeeth: 3, claws: 3, eye: 4, lid: 5, body: 6, shirt: 7, sleeve: 8, upperArm: 9, hand: 9, tail: 10 };

const vertexShader = `
attribute vec3 point, normal; attribute float shade;
uniform mat4 view, model; uniform float wag;
varying vec3 p, n, world; varying float light;
void main() {
  p = point; n = normal; light = shade;
  vec3 q = point, m = normal;
  if (wag != 0.) {
    float a = wag * smoothstep(.05, .9, length(point.xz)), c = cos(a), s = sin(a);
    q.xz = vec2(c * q.x + s * q.z, c * q.z - s * q.x); m.xz = vec2(c * m.x + s * m.z, c * m.z - s * m.x);
  }
  vec4 w = model * vec4(q, 1.);
  world = mat3(model) * m; gl_Position = view * w;
}`;
const fragmentShader = `
precision highp float;
uniform int skin; uniform vec2 look; uniform sampler2D logo;
varying vec3 p, n, world; varying float light;
const vec3 green = vec3(.055, .235, .022), deep = vec3(.03, .15, .02), cream = vec3(.93, .74, .42),
  navy = vec3(.006, .024, .125), red = vec3(.74, .018, .022), white = vec3(.94), dark = vec3(.012);
float below(float edge, float v) { return smoothstep(edge + .007, edge - .007, v); }
float band(float a, float b, float v) { return below(b, v) * (1. - below(a, v)); }
void main() {
  vec3 colour = green; float gloss = .22, glow = 0.;
  vec3 a = vec3(abs(p.x), p.yz);
  if (skin == 0) {
    float edge = mix(-.2 + .17 * smoothstep(.2, .45, a.x) - .4 * smoothstep(.12, -.3, p.z), -.5, smoothstep(.36, .5, p.z));
    colour = mix(green, cream, below(edge, p.y));
    colour = mix(colour, dark, 1. - smoothstep(.02, .03, distance(a, vec3(.098, .115, .76))));
    vec3 hole = (vec3(p.x, p.y - ${smile.toFixed(3)} * min(p.x * p.x, .12), p.z) - vec3(${mouthHole.slice(0, 3).map((v) => v.toFixed(3))})) / vec3(${mouthHole.slice(3).map((v) => v.toFixed(3))});
    colour = mix(vec3(.16, .008, .012), colour, smoothstep(1.02, 1.06, length(hole)));
  } else if (skin == 1) {
    vec3 hole = (vec3(p.x, p.y - ${smile.toFixed(3)} * min(p.x * p.x, .12), p.z) - vec3(0., -.045, .36)) / vec3(.25, .095, .36);
    colour = mix(vec3(.3, .012, .018), cream, smoothstep(1.02, 1.08, length(hole)));
  } else if (skin == 2) colour = vec3(.78, .1, .085);
  else if (skin == 3) { colour = vec3(1., .9, .68); gloss = .4; }
  else if (skin == 4) {
    vec3 e = normalize(p), at = normalize(vec3(look, 1.));
    float d = distance(e, at);
    colour = mix(vec3(.02, .07, .015), white, smoothstep(.70, .74, d));
    colour = mix(dark, colour, smoothstep(.59, .63, d));
    glow = 1. - smoothstep(.2, .24, distance(e, normalize(vec3(look + vec2(-.2, .27), 1.))));
    glow += .6 * (1. - smoothstep(.07, .11, distance(e, normalize(vec3(look + vec2(.2, -.2), 1.)))));
    gloss = .5;
  } else if (skin == 5) {
    vec3 e = normalize(p);
    colour = mix(dark, green, max(smoothstep(.05, .08, abs(distance(e.xy, vec2(0., -.55)) - .62)), step(e.y, -.22)));
  } else if (skin == 6) {
    float tummy = length(vec2(p.x / .255, (p.y - .6) / .37));
    vec3 inside = cream * (1. - .22 * (1. - smoothstep(.004, .012, abs(fract(p.y * 9. + p.x * p.x * 3.) - .5) / 9.)));
    colour = mix(inside, green, max(smoothstep(.97, 1.03, tummy), step(p.z, 0.)));
  } else if (skin == 7) {
    colour = mix(white, navy, max(band(.0, .668, p.y), 1. - below(1.115, p.y)));
    colour = mix(colour, red, band(.688, .716, p.y));
    vec2 uv = vec2(p.x / .5 + .5, (p.y - .725) / .4);
    if (p.z > 0. && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec4 mark = texture2D(logo, uv); colour = mix(colour, pow(mark.rgb / max(mark.a, .01), vec3(2.2)), mark.a); }
    gloss = .04;
  } else if (skin == 8) {
    colour = mix(white, navy, band(-.3, -.158, p.y));
    colour = mix(colour, red, band(-.132, -.098, p.y));
    gloss = .04;
  } else if (skin == 10) colour = mix(cream, green, smoothstep(-.5, -.42, n.y));
  vec3 m = normalize(world), sun = normalize(vec3(-.45, .75, .62)), eye = vec3(0., .05, 1.);
  float wrap = max(dot(m, sun) * .72 + .28, 0.), sky = .5 + .5 * m.y;
  vec3 lit = colour * (wrap * vec3(1.12, 1.06, .98) + mix(vec3(.2, .21, .2), vec3(.42, .46, .52), sky) + .22 * max(dot(m, vec3(.7, .1, .6)), 0.));
  lit *= mix(.38, 1., light);
  lit += gloss * pow(max(dot(m, normalize(sun + eye)), 0.), 34.) * light;
  lit += (colour * .5 + .03) * pow(1. - max(dot(m, eye), 0.), 3.) * sky * light;
  lit = mix(lit, vec3(1.), min(glow, 1.));
  gl_FragColor = vec4(pow(lit / (1. + max(lit - .75, 0.) * .5), vec3(1. / 2.2)), 1.);
}`;

/* Poses. An action returns what differs from standing still; it fades in and out by itself. */
const still = {
  y: 0, yaw: -.34, tilt: 0, squash: 0, headYaw: 0, headUp: 0, headTilt: 0, jaw: .1, lids: 0, lookX: 0, lookY: 0,
  leftOut: .3, leftFront: .1, leftBend: .1, rightOut: .3, rightFront: .1, rightBend: .1, wag: 0,
};
const hop = (t) => abs(sin(t * PI));
const actions = {
  wave: [3, (t) => ({ rightOut: 2.35, rightBend: .25 + .42 * sin(t * 13), headTilt: .1 * sin(t * 6), jaw: .3, yaw: -.12, wag: .25 * sin(t * 8) })],
  jump: [2.1, (t) => { const h = hop(t / .7); return { y: .17 * h, squash: .1 * h - .07 * (1 - h), leftOut: .5 + 1.5 * h, rightOut: .5 + 1.5 * h, jaw: .15 + .3 * h }; }],
  look: [3.6, (t) => { const s = sin(t * 1.75); return { headYaw: .6 * s, lookX: .3 * s, headUp: .05, jaw: .06, wag: .2 * s }; }],
  dance: [4, (t) => { const s = sin(t * 7); return {
    tilt: .09 * s, yaw: .3 * sin(t * 3.5), y: .05 * abs(s), headTilt: -.16 * s, lids: 1, jaw: .26,
    leftOut: 1.15 + .7 * s, leftBend: .9, rightOut: 1.15 - .7 * s, rightBend: .9, wag: .5 * s }; }],
  laugh: [2.6, (t) => ({ headUp: .16 + .04 * sin(t * 24), jaw: .36 + .12 * sin(t * 24), lids: 1, y: .02 * abs(sin(t * 12)), leftOut: .55, leftFront: .8, leftBend: -1.2, rightOut: .55, rightFront: .8, rightBend: -1.2 })],
  spin: [1.7, (t) => { const s = smooth(.1, 1.5, t); return { yaw: -PI * 2 * s, y: .16 * sin(PI * s), leftOut: 1.35, rightOut: 1.35, jaw: .32 }; }],
  yawn: [3.4, (t) => { const s = smooth(0, 1.2, t) * (1 - smooth(2.4, 3.2, t)); return { jaw: .08 + .45 * s, headUp: .22 * s, lids: s, leftOut: .4 + 2.1 * s, rightOut: .4 + 2.1 * s, squash: .05 * s }; }],
  wag: [2.8, (t) => ({ wag: .75 * sin(t * 10), yaw: -.75, headYaw: .45, headTilt: .14, jaw: .24 })],
  nod: [1.5, (t) => ({ headUp: -.14 + .14 * cos(t * 9), jaw: .2 })],
  think: [60, (t) => ({ rightOut: .5, rightFront: 1.75, rightBend: -.95, headTilt: .13, headUp: .06, lookX: .22 * sin(t * 1.3), lookY: .3, jaw: .03 })],
  talk: [3.4, (t) => ({ jaw: .16 + .16 * abs(sin(t * 9)) + .08 * sin(t * 23), headUp: .04 * sin(t * 5), leftOut: .7, leftFront: .6, leftBend: .5 + .25 * sin(t * 6), wag: .2 * sin(t * 6) })],
};
export const idleActions = ["wave", "jump", "look", "dance", "laugh", "spin", "yawn", "wag"];

let stage;
// Resolves to the shared mascot, or to null where 3D isn't available.
export const loadGator = () => stage ||= build().catch(() => null);

async function build() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const uniform = Object.fromEntries(["view", "model", "wag", "skin", "look", "logo"].map((name) => [name, gl.getUniformLocation(program, name)]));
  const inputs = [["points", "point", 3], ["normals", "normal", 3], ["shade", "shade", 1]].map(([key, name, size]) => [key, gl.getAttribLocation(program, name), size]);
  inputs.forEach(([, at]) => gl.enableVertexAttribArray(at));

  const meshes = {};
  const upload = (kind, data) => { const buffer = gl.createBuffer(); gl.bindBuffer(kind, buffer); gl.bufferData(kind, data, gl.STATIC_DRAW); return buffer; };
  await new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./gator-worker.js", import.meta.url), { type: "module" });
    worker.onerror = reject;
    worker.onmessage = ({ data: { name, mesh, done } }) => {
      if (done) { worker.terminate(); return resolve(); }
      meshes[name] = { count: mesh.index.length, index: upload(gl.ELEMENT_ARRAY_BUFFER, mesh.index) };
      for (const [key] of inputs) meshes[name][key] = upload(gl.ARRAY_BUFFER, mesh[key]);
    };
  });
  await printShirt(gl);
  gl.uniform1i(uniform.logo, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  let moves = false, pose = { ...still }, action, started = 0, last = 0, blinkAt = 2, gaze = [0, 0], gazeUntil = 0, frame, lost = false;
  canvas.addEventListener("webglcontextlost", () => { lost = true; cancelAnimationFrame(frame); canvas.closest(".ask-launcher")?.classList.remove("is-3d"); });
  addEventListener("pointermove", (event) => {
    if (!canvas.isConnected) return;
    const box = canvas.getBoundingClientRect();
    const reach = (v) => v / (abs(v) + 260);
    gaze = [reach(event.clientX - box.x - box.width / 2), -reach(event.clientY - box.y - box.height * .35)];
    gazeUntil = performance.now() + 2500;
  }, { passive: true });

  function draw() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || lost) return;
    const dense = min(devicePixelRatio || 1, 2), width = Math.round(w * dense), height = Math.round(h * dense);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const far = 7.4, zoom = far / 1.38;
    const lens = [zoom * h / w, 0, 0, 0, 0, zoom, 0, 0, 0, 0, -1.6, -1, 0, 0, -11, 0];
    gl.uniformMatrix4fv(uniform.view, false, chain(lens, move(0, 0, -far), turnX(.06), move(0, -1.27, 0)));

    const p = pose, wide = 1 - p.squash * .5;
    const root = chain(move(0, p.y, 0), turnY(p.yaw), turnZ(p.tilt), scale(wide, 1 + p.squash, wide));
    const head = chain(root, move(...neck), turnY(p.headYaw), turnX(-p.headUp), turnZ(p.headTilt), scale(1.07, 1.07, 1.07), move(...headCentre.map((v, i) => v - neck[i])));
    const jaw = chain(head, move(0, -.25, .1), turnX(p.jaw));
    const part = (name, model) => {
      const mesh = meshes[name];
      gl.uniformMatrix4fv(uniform.model, false, model);
      gl.uniform1i(uniform.skin, skin[name]);
      for (const [key, at, size] of inputs) { gl.bindBuffer(gl.ARRAY_BUFFER, mesh[key]); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    };
    gl.uniform1f(uniform.wag, 0);
    for (const name of ["body", "claws", "shirt"]) part(name, root);
    for (const name of ["head", "teeth"]) part(name, head);
    for (const name of ["jaw", "tongue", "jawTeeth"]) part(name, jaw);
    for (const side of [-1, 1]) {
      // Both eyes turn in a little, towards what is in front of it.
      gl.uniform2f(uniform.look, p.lookX - side * .1, p.lookY + .02);
      const eye = chain(head, move(side * .2, .265, .29));
      part("eye", eye);
      part("lid", chain(eye, turnX(-2.35 * (1 - p.lids) + .12)));
      const [out, front, bend] = side < 0 ? [p.rightOut, p.rightFront, p.rightBend] : [p.leftOut, p.leftFront, p.leftBend];
      const arm = chain(root, scale(side, 1, 1), move(.335, 1.0, 0), turnX(-front), turnZ(out));
      part("sleeve", arm); part("upperArm", arm);
      part("hand", chain(arm, move(0, -.27, 0), turnZ(bend)));
    }
    gl.uniform1f(uniform.wag, p.wag || .0001);
    part("tail", chain(root, move(0, .44, -.17)));
  }

  new ResizeObserver(() => { if (!moves) draw(); }).observe(canvas);

  function tick(time) {
    frame = requestAnimationFrame(tick);
    if (!canvas.isConnected || time - last < 30) return;
    const now = time / 1000, step = min((time - last) / 1000, .1);
    last = time;
    const goal = { ...still, wag: .12 * sin(now * 1.8), squash: .012 * sin(now * 2.2), leftOut: .3 + .03 * sin(now * 2.2), rightOut: .3 + .03 * sin(now * 2.2) };
    if (time < gazeUntil) { goal.lookX = gaze[0] * .4; goal.lookY = gaze[1] * .35; goal.headYaw = gaze[0] * .45; goal.headUp = gaze[1] * .2; }
    if (action) {
      const t = now - started, [length, act] = actions[action];
      if (t > length) { if (action === "spin") pose.yaw += PI * 2; action = null; } else Object.assign(goal, act(t));
    }
    // Every joint eases towards its goal, which blends one action into the next.
    const ease = 1 - exp(-step * 13), exact = 1 - exp(-step * 26);
    for (const key in still) pose[key] += (goal[key] - pose[key]) * (action === "spin" && key === "yaw" || key === "jaw" || key.endsWith("Bend") ? exact : ease);
    const shown = { ...pose };
    if (now > blinkAt) { if (now > blinkAt + .16) blinkAt = now + 1.8 + random() * 3.5; else pose.lids = 1; }
    draw();
    pose = shown;
  }

  return {
    canvas,
    play(name) { action = name; started = performance.now() / 1000; },
    rest() { action = null; },
    get busy() { return Boolean(action); },
    // Moves the mascot into a page. With motion turned off it is drawn once, standing.
    enter(host, moving) {
      host.prepend(canvas);
      moves = moving;
      cancelAnimationFrame(frame);
      if (moving) frame = requestAnimationFrame(tick);
      else { action = null; Object.assign(pose, still, { rightOut: 2.3, rightBend: .4, jaw: .24 }); draw(); }
    },
  };
}

// The UFCSA mark and name on the front of the shirt.
async function printShirt(gl) {
  const mark = new Image();
  mark.src = "/csa.svg";
  await mark.decode();
  const cloth = document.createElement("canvas");
  cloth.width = cloth.height = 256;
  const ink = cloth.getContext("2d");
  ink.drawImage(mark, 70, 2, 116, 160);
  ink.fillStyle = "#0d2a63";
  ink.font = "900 68px Arial, sans-serif";
  ink.textAlign = "center";
  ink.fillText("UFCSA", 128, 232, 228);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cloth);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
}
