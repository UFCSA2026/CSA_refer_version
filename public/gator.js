// Draws and animates the 3D mascot, beside Ask UFCSA and on the Student Hub stage. One canvas
// is shared by every page view, and moves to wherever the mascot is needed.
import { eyeAt, headCentre, hinge, neck, parts } from "./gator-model.js";

const { sin, cos, PI, min, max, abs, exp, random } = Math;
const clamp = (v, a, b) => min(max(v, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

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

/* What each part is made of, and how it bends: 0 stiff, 1 with the spine, 2 like an arm, 3 like the tail. */
const looks = {
  shadow: [11, 0], body: [6, 1], feet: [6, 1], claws: [3, 1], shirt: [7, 1], head: [0, 0], jaw: [1, 0], tongue: [2, 0], teeth: [12, 0], lowerTeeth: [13, 0],
  eye: [4, 0], lid: [5, 0], sleeve: [8, 2], arm: [9, 2], hand: [9, 2], nails: [3, 2], tail: [10, 3],
};
const spare = [0, 0, 0, 0];

const vertexShader = `
attribute vec3 point, normal; attribute float shade;
uniform mat4 view, model; uniform int bends; uniform vec4 flex, step2;
varying vec3 p, n, world, at; varying float light;
void turn(inout vec2 a, inout vec2 b, float r) { mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); a = m * a; b = m * b; }
void main() {
  p = point; n = normal; light = shade;
  vec3 q = point, m = normal;
  if (bends == 1) {
    // The feet stay on the ground while hips, chest and shoulders follow the movement.
    float up = smoothstep(.2, 1.1, q.y), hips = smoothstep(.06, .5, q.y), side = smoothstep(-.06, .06, q.x);
    q += normal * step2.w * smoothstep(.45, .85, q.y) * (1. - smoothstep(.95, 1.15, q.y));
    q.y += mix(step2.z, step2.y, side) * (1. - smoothstep(.12, .5, q.y));
    q.x += sign(q.x) * smoothstep(0., .12, abs(q.x)) * step2.x * .35 * smoothstep(.1, .3, q.y) * (1. - smoothstep(.35, .6, q.y));
    q.y -= .4;
    turn(q.xy, m.xy, flex.x * up); turn(q.yz, m.yz, flex.y * up); turn(q.zx, m.zx, flex.z * up);
    q.y += .4 - step2.x * hips; q.x += flex.w * hips;
  } else if (bends == 2) {
    float wrist = smoothstep(.34, .5, -point.y), elbow = smoothstep(.12, .38, -point.y);
    // Fingers close towards the palm, the wrist tips, the forearm turns the palm, then the elbow bends.
    q.y += .56; turn(q.yz, m.yz, -step2.x * smoothstep(.54, .67, -point.y)); q.y -= .13;
    turn(q.xy, m.xy, flex.z * wrist); q.y -= .18;
    turn(q.zx, m.zx, flex.w * smoothstep(.14, .42, -point.y));
    turn(q.yz, m.yz, -flex.y * elbow); turn(q.xy, m.xy, flex.x * elbow); q.y -= .25;
  } else if (bends == 3) {
    float far = length(point);
    turn(q.zx, m.zx, flex.x * smoothstep(0., .55, far) + flex.y * smoothstep(.35, 1.05, far));
    turn(q.yz, m.yz, flex.z * smoothstep(0., .8, far));
  }
  else if (bends == 4) {
    // A cape hangs from the shoulders, swings behind every movement and ripples.
    float free = smoothstep(1.05, .15, q.y);
    q.z -= free * (flex.x + .028 * sin(step2.x * 2.3 + q.y * 7. + q.x * 5.)); q.x += free * free * flex.y;
  }
  world = mat3(model) * m;
  at = (model * vec4(q, 1.)).xyz;
  gl_Position = view * vec4(at, 1.);
}`;
const setup = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform int skin; uniform vec2 look; uniform sampler2D logo;
varying vec3 p, n, world, at; varying float light;`;
const lighting = `
  // Never below 0: a power of a negative number is a black spot on many graphics cards.
  vec3 sun = normalize(vec3(-.45, .75, .62)), eye = vec3(0., .05, 1.);
  float wrap = smoothstep(-.45, 1.05, dot(m, sun)), sky = .5 + .5 * m.y, edge = clamp(1. - dot(m, eye), 0., 1.);
  vec3 lit = colour * (wrap * vec3(1.16, 1.08, .97) + mix(vec3(.24, .22, .2), vec3(.4, .45, .52), sky) + .16 * max(dot(m, vec3(.75, .1, .55)), 0.));
  // A little light passes through the thin skin, so shadows stay warm and soft.
  lit += colour * colour * .3 * (1. - wrap);
  lit *= mix(vec3(.42, .38, .36), vec3(1.), light);
  float shine = max(dot(m, normalize(sun + eye)), 0.);
  lit += gloss * (.55 * pow(shine, 10.) + .7 * pow(shine, 48.)) * light;
  lit += (colour * .45 + .03) * pow(edge, 3.) * sky * light;`;
const skinShader = `${setup}
uniform vec3 green, deep, cream, white, navy; uniform int mask;
const vec3 red = vec3(.74, .018, .022), dark = vec3(.012), pale = vec3(.94);
float inside(float d) { return smoothstep(.005, -.005, d); }
float below(float edge, float v) { return smoothstep(edge + .007, edge - .007, v); }
float band(float a, float b, float v) { return below(b, v) * (1. - below(a, v)); }
float lip(float z) { return -.2 + .165 * smoothstep(.62, .1, z) - .011 * cos(24. * (z - .68)) * smoothstep(.2, .4, z); }
vec3 scatter(vec3 c) { return fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 437.58); }
// Pebbled skin: how high a rounded scale stands here, and a tone of its own.
vec2 pebbles(vec3 q) {
  vec3 base = floor(q - .5); float near = 9., next = 9., tone = 0.;
  for (int i = 0; i < 8; i++) {
    vec3 c = base + vec3(mod(float(i), 2.), mod(floor(float(i) / 2.), 2.), floor(float(i) / 4.)), r = scatter(c);
    float d = distance(q, c + .5 + (r - .5) * .4);
    if (d < near) { next = near; near = d; tone = r.x; } else next = min(next, d);
  }
  return vec2(smoothstep(0., .42, next - near), tone);
}
void main() {
  vec3 colour = green; float gloss = .13;
  vec3 a = vec3(abs(p.x), p.yz); float scaly = 0., fine = 17.;
  if (skin == 11) { float d = length(p.xz / vec2(.62, .5)); float s = .34 * pow(max(1. - d, 0.), 1.5) * light; gl_FragColor = vec4(vec3(.02, .05, .12) * s, s); return; }
  if (skin == 0) {
    // Darker along the top, like a real alligator, and cream under the cheeks.
    colour = mix(green, deep, .75 * smoothstep(.35, .95, n.y) * smoothstep(.26, .06, a.x) + .5 * smoothstep(-.05, -.4, p.z));
    float edge = mix(-.035 - .34 * smoothstep(.08, -.28, p.z), -.5, smoothstep(.1, .13, p.z));
    colour = mix(colour, cream, below(edge, p.y));
    colour = mix(colour, vec3(.95, .38, .25), .5 * (1. - smoothstep(.02, .14, distance(a, vec3(.43, -.13, .1)))) * below(edge, p.y));
    float corner = abs(p.y - (-.035 + .75 * (.1 - p.z)));
    colour = mix(colour, deep * .6, (1. - smoothstep(.006, .013, corner)) * smoothstep(.035, .06, p.z) * smoothstep(.13, .1, p.z));
    colour = mix(colour, dark, 1. - smoothstep(.017, .029, length((a - vec3(.086, .04, .884)) * vec3(.9, 1.2, .8))));
    scaly = (1. - below(edge + .02, p.y)) * mix(.3, 1., smoothstep(.55, .15, p.z)) * (1. - .75 * smoothstep(.1, .2, p.z) * smoothstep(.14, .24, p.y));
    // Face paint. The sides of the face are seen in (forwards, up), the front in (sideways, up).
    vec3 paint = vec3(0.); float on = 0.; vec2 cheek = vec2((p.z - a.x) * .72 + .04, p.y - .055); float side = step(.13, a.x) * step(-.1, p.z);
    if (mask == 1) {
      vec2 h = vec2(abs(cheek.x), cheek.y - .75 * abs(cheek.x) + .012); paint = vec3(.93, .1, .2); on = inside(length(h) - .058) * side;
    } else if (mask == 2) {
      paint = mix(vec3(.93, .09, .008), vec3(.005, .06, .5), step(0., cheek.y)); on = step(abs(abs(cheek.y) - .026), .019) * step(abs(cheek.x), .1) * side;
    } else if (mask == 3) {
      // A red face with white cheeks and swept black brows.
      float eyes = length((a.xy - vec2(.2, .25)) * vec2(1., .9) - vec2(.06, .05) * smoothstep(.2, .45, a.x));
      paint = vec3(.68, .012, .015); on = smoothstep(-.12, -.1, p.z);
      paint = mix(paint, pale, inside(abs(eyes - .165) - .016) + inside(max(a.x - .026, .03 - p.y)));
      paint = mix(paint, dark, inside(eyes - .15) + inside(max(a.x - .01, .1 - p.y)));
      paint = mix(paint, pale, inside(max(abs(cheek.y + .3 * cheek.x + .02) - .02, abs(cheek.x) - .16)) * step(.28, a.x));
      paint = mix(paint, vec3(.87, .47, .024), inside(length(p.xz - vec2(0., .5)) - .03) * step(0., n.y));
    } else if (mask == 4) {
      vec2 f = vec2(p.x, p.y - .2); float t = atan(f.y, f.x);
      paint = mix(vec3(.8, .02, .04), vec3(.9, .55, .05), inside(length(f) - .014)); on = inside(length(f) - .056 * (.62 + .38 * abs(sin(t * 2.5 + .785)))) * step(.1, p.z);
      on = max(on, inside(length(cheek * vec2(1., 1.2)) - .055) * .45 * side);
    } else if (mask == 5) {
      paint = dark; on = inside(max(abs(p.y - .215 + .08 * a.x) - .115, -.2 - p.z)) * step(p.z, .42);
    } else if (mask == 6) {
      paint = dark; for (int i = -1; i < 2; i++) on = max(on, inside(max(abs(cheek.y + .01 - float(i) * (.04 - .15 * cheek.x)) - .0065, abs(cheek.x) - .1)) * side);
      float nose = inside(length((p - vec3(0., -.03, .95)) * vec3(1., 1.25, 1.)) - .085); on = max(on, nose); paint = mix(paint, vec3(.85, .18, .25), nose);
      on *= 1. - (1. - smoothstep(.017, .029, length((a - vec3(.086, .04, .884)) * vec3(.9, 1.2, .8))));
    }
    if (mask == 7) { float patches; vec2 q = (a.xy - vec2(.215, .235)); q = vec2(q.x * .82 - q.y * .57, q.x * .57 + q.y * .82); patches = inside(length(q / vec2(.17, .215)) * .2 - .2) * step(-.02, p.z) * step(p.z, .42); float nose = inside(length((p - vec3(0., .0, .9)) * vec3(.9, 1.2, 1.)) - .1); paint = mix(pale, dark, max(patches, nose * step(0., p.z))); on = smoothstep(-.12, -.1, p.z); }
    on *= step(lip(p.z) + .02, p.y) * step(edge, p.y + .2);
    colour = mix(colour, paint, on); scaly *= 1. - .8 * on;
    // Fine ridges across the roof of the mouth.
    float ribs = .8 + .2 * sin(p.z * 95.);
    float inside = max(smoothstep(.75, .95, -n.y) * smoothstep(.13, .16, p.z), smoothstep(.6, .85, n.z) * smoothstep(.17, .13, p.z)) * step(p.y, lip(p.z) + .02) * step(.08, p.z) * smoothstep(.42, .38, a.x);
    colour = mix(colour, vec3(.52, .075, .075) * ribs, inside); scaly *= 1. - inside;
  } else if (skin == 1) {
    vec3 floor = normalize(vec3(0., .02, lip(p.z) - lip(p.z + .02)));
    colour = mix(cream, vec3(.62, .085, .08), smoothstep(.9, .98, dot(n, floor)) * smoothstep(lip(p.z) - .03, lip(p.z) - .012, p.y));
    colour = mix(colour, vec3(.95, .38, .25), .5 * (1. - smoothstep(.02, .14, distance(a, vec3(.43, -.13, .1)))));
  } else if (skin == 2) colour = vec3(.9, .2, .17) * (.82 + .18 * smoothstep(0., .03, a.x));
  else if (skin == 12 || skin == 13) {
    // Ivory teeth, warmer where they leave the gum.
    float up = (p.y - lip(p.z)) * (skin == 12 ? 1. : -1.);
    colour = mix(vec3(1., .95, .82), vec3(.93, .62, .42), .8 * smoothstep(-.012, .012, up)); gloss = .35;
  }
  else if (skin == 3) { colour = vec3(.97, .86, .64); gloss = .4; }
  else if (skin == 4) {
    vec3 e = normalize(p);
    float d = distance(e, normalize(vec3(look, 1.)));
    // Amber eyes with fine rays and a darker rim.
    vec2 ray = e.xy - normalize(vec3(look, 1.)).xy;
    vec3 iris = mix(vec3(.33, .13, .02), vec3(.13, .045, .01), smoothstep(.68, .86, d)) * (.82 + .18 * sin(atan(ray.y, ray.x) * 26.));
    colour = mix(iris, pale, smoothstep(.83, .89, d));
    colour = mix(dark, colour, smoothstep(.62, .72, d));
    float glint = 1. - smoothstep(.2, .27, distance(e, normalize(vec3(look + vec2(-.24, .32), 1.))));
    glint += .5 * (1. - smoothstep(.08, .14, distance(e, normalize(vec3(look + vec2(.25, -.25), 1.)))));
    gl_FragColor = vec4(pow(mix(colour * (.72 + .3 * normalize(world).y), vec3(1.), min(glint, 1.)), vec3(1. / 2.2)), 1.);
    return;
  } else if (skin == 5) {
    vec3 e = normalize(p);
    colour = mix(deep * .35, mix(green, deep, .35), max(smoothstep(.05, .1, abs(distance(e.xy, vec2(0., -.86)) - .62)), smoothstep(-.56, -.62, e.y)));
  } else if (skin == 6) {
    float tummy = length(vec2(p.x / .26, (p.y - .57) / .36));
    vec3 front = cream * (1. - .13 * (1. - smoothstep(.003, .014, abs(fract(p.y * 9. - p.x * p.x * 4.) - .5) / 9.)));
    float side = max(smoothstep(.95, 1.05, tummy), step(p.z, 0.));
    colour = mix(front, green, side);
    colour = mix(colour, deep, .4 * smoothstep(.5, .95, n.y) * smoothstep(.2, .1, p.y));
    scaly = side * smoothstep(.015, .06, p.y) * mix(.6, 1., smoothstep(.1, .3, p.y)); fine = 19.;
  } else if (skin == 7) {
    colour = mix(white, navy, max(band(.0, .656, p.y), 1. - below(1.1, p.y)));
    colour = mix(colour, red, band(.676, .703, p.y));
    vec2 uv = vec2(p.x / .48 + .5, (p.y - .712) / .385);
    if (p.z > 0. && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec4 mark = texture2D(logo, uv); colour = mix(colour, pow(mark.rgb / max(mark.a, .01), vec3(2.2)), mark.a); }
    gloss = .02;
  } else if (skin == 8) {
    colour = mix(white, navy, band(-.3, -.153, p.y));
    colour = mix(colour, red, band(-.13, -.1, p.y));
    gloss = .02;
  } else if (skin == 9 || skin == 14) {
    // A paler palm with soft pads.
    float palm = skin == 14 ? 0. : smoothstep(.25, .75, n.z) * smoothstep(.4, .46, -p.y);
    colour = mix(green, green * .9 + cream * .24, palm);
    scaly = (1. - palm) * mix(1., .55, smoothstep(.5, .6, -p.y)); fine = 21.;
  } else if (skin == 10) {
    float top = smoothstep(-.6, -.42, n.y);
    colour = mix(cream * (1. - .1 * (1. - smoothstep(.0, .2, abs(fract(p.z * 13.) - .5)))), mix(green, deep, .55 * smoothstep(.3, .9, n.y)), top);
    scaly = top;
  }
  vec3 m = normalize(world);
#ifdef GL_OES_standard_derivatives
  if (scaly > .01) {
    // Scales are pressed into the surface, and fade out before they get too small to see.
    vec3 q = p * fine; vec2 scale = pebbles(q);
    scaly *= smoothstep(.62, .2, length(fwidth(q)));
    vec3 dx = dFdx(at), dy = dFdy(at), r = cross(dy, m), s = cross(m, dx); float det = dot(dx, r);
    m = normalize(abs(det) * m - .0034 * scaly * sign(det) * (dFdx(scale.x) * r + dFdy(scale.x) * s));
    colour *= mix(1., (.87 + .13 * scale.x) * (.95 + .1 * scale.y), scaly);
  }
#endif
  ${lighting}
  gl_FragColor = vec4(pow(lit / (1. + max(lit - .75, 0.) * .5), vec3(1. / 2.2)), 1.);
}`;

/* Movement. Each joint is a spring that chases its goal, so it starts softly, overshoots a
   little and settles, and loose parts such as hands and tail arrive later than the body. */
const joints = {
  // name: [at rest, stiffness, damping (1 = no overshoot)]
  lean: [0, 70, .6], pitch: [0, 70, .6], twist: [0, 60, .65], shift: [0, 60, .7], crouch: [0, 210, .55],
  liftL: [0, 260, .7], liftR: [0, 260, .7], yaw: [-.48, 45, .8],
  headYaw: [.1, 55, .7], headUp: [0, 75, .55], headTilt: [0, 60, .5], jaw: [0, 230, .7],
  outL: [.24, 90, .5], frontL: [.12, 90, .55], bendL: [-.08, 95, .45], curlL: [.35, 95, .5], wristL: [0, 120, .35], palmL: [-1.05, 80, .6], gripL: [.3, 110, .6],
  outR: [.24, 90, .5], frontR: [.12, 90, .55], bendR: [-.08, 95, .45], curlR: [.35, 95, .5], wristR: [0, 120, .35], palmR: [-1.05, 80, .6], gripR: [.3, 110, .6],
  tail: [.34, 38, .4], tip: [0, 26, .3], tailUp: [0, 50, .4], lids: [.05, 260, .9], lookX: [0, 900, 1], lookY: [0, 900, 1],
};
const rest = Object.fromEntries(Object.entries(joints).map(([name, [value]]) => [name, value]));
// Holding something: the near arm bends and the fist closes with the thumb up.
const holding = { gripL: .3, palmL: -.61, curlL: .5, outL: .88, frontL: .51, bendL: .07, wristL: -.07 };

// Slow, never quite repeating drift.
const drift = (t, seed) => (sin(t + seed) + sin(t * 1.71 + seed * 2.3) + sin(t * .53 + seed * 5.1)) / 3;
// A value that eases through [time, value] stops.
function through(t, ...stops) {
  let [at, value] = stops[0];
  if (t <= at) return value;
  for (const [next, goal] of stops.slice(1)) {
    if (t < next) return mix(value, goal, smooth(at, next, t));
    [at, value] = [next, goal];
  }
  return value;
}
// Height above the ground during a jump that starts at `from`.
const airborne = (t, from, time, height) => { const u = (t - from) / time; return u > 0 && u < 1 ? 4 * height * u * (1 - u) : 0; };

/* An action gives new goals for some joints at a time t, in seconds; the rest keep idling. */
const actions = {
  wave: [3.5, (t) => {
    const up = through(t, [0, 0], [.18, -.12], [.6, 1], [2.7, 1], [3.3, 0]), swing = sin((t - .5) * 10.5) * smooth(.4, .7, t) * (1 - smooth(2.1, 2.9, t));
    return { outR: .24 + 1.72 * up, frontR: .12 + .3 * up, bendR: .16 * up + .36 * swing, curlR: .3, palmR: -1.05 + 1.15 * up, gripR: .3 - .28 * up, wristR: .5 * sin((t - .62) * 10.5) * smooth(.4, .7, t) * (1 - smooth(2.1, 2.9, t)),
      yaw: -.3, shift: .06 * up, lean: -.1 * up, headTilt: .15 * up + .03 * swing, jaw: .2 * smooth(.3, .7, t) * (1 - smooth(2.4, 3, t)), lids: .05, tail: .34 + .3 * sin(t * 5), headYaw: .22 };
  }],
  jump: [2.5, (t) => {
    const y = airborne(t, .42, .5, .23) + airborne(t, 1.24, .36, .1);
    return { y, crouch: through(t, [0, 0], [.32, .13], [.42, -.03], [.88, 0], [.98, .11], [1.24, 0], [1.58, 0], [1.68, .06], [2, 0]),
      outL: through(t, [0, .24], [.3, .05], [.6, 1.9], [.95, 1.2], [1.4, 1.5], [1.9, .24]), outR: through(t, [0, .24], [.3, .05], [.6, 1.9], [.95, 1.2], [1.4, 1.5], [1.9, .24]),
      frontL: through(t, [0, .1], [.3, -.5], [.6, .3]), frontR: through(t, [0, .1], [.3, -.5], [.6, .3]), curlL: .2, curlR: .2, palmL: through(t, [.3, -1.05], [.6, -.1], [1.7, -.1], [2, -1.05]), palmR: through(t, [.3, -1.05], [.6, -.1], [1.7, -.1], [2, -1.05]), gripL: .1, gripR: .1,
      headUp: through(t, [0, 0], [.32, -.16], [.6, .16], [1, -.1], [1.5, .05], [2, 0]), jaw: through(t, [.35, 0], [.55, .28], [1.7, .2], [2.2, 0]), lids: through(t, [.9, .1], [1.2, .8], [1.9, .8], [2.2, .1]), yaw: -.35 };
  }],
  look: [4.6, (t) => {
    const side = through(t, [0, 0], [.7, -1], [1.7, -1], [2.5, 1], [3.6, 1], [4.4, 0]), eyes = through(t, [0, 0], [.2, -1], [1.7, -1], [1.9, 1], [3.6, 1], [3.9, 0]);
    return { lookX: .32 * eyes, headYaw: .1 + .34 * side, twist: .13 * side, shift: .05 * side, headTilt: -.1 * side, headUp: .05 + .05 * sin(t * 1.3), pitch: .09, tail: .34 - .14 * side, curlL: .5, curlR: .5, yaw: -.38 };
  }],
  dance: [5, (t) => {
    const beat = t * 6.6, s = sin(beat), late = sin(beat - .6), on = smooth(0, .5, t) * (1 - smooth(4.3, 5, t));
    return { gripL: 1.1, gripR: 1.1, shift: .09 * s * on, lean: -.12 * s * on, twist: .2 * late * on, crouch: (.03 + .03 * cos(beat * 2)) * on, liftL: max(-s, 0) * .06 * on, liftR: max(s, 0) * .06 * on,
      headTilt: .17 * late * on, headUp: .05 * cos(beat * 2 - .5) * on, yaw: -.3 + .12 * sin(t * 1.6), lids: .95, jaw: .1 * on,
      outL: .55 + .3 * late * on, bendL: .5 + .35 * s, curlL: 1.2, frontL: .35 - .3 * s, outR: .55 - .3 * late * on, bendR: .5 - .35 * s, curlR: 1.2, frontR: .35 + .3 * s, tail: .34 - .42 * late * on };
  }],
  laugh: [3, (t) => {
    const on = smooth(0, .3, t) * (1 - smooth(2.2, 2.9, t)), shake = sin(t * 19) * on * (1 - .5 * smooth(1, 2.4, t));
    return { headUp: .2 * on + .025 * shake, pitch: -.1 * on, crouch: .012 + .012 * shake, jaw: .24 * on + .05 * shake, lids: mix(.1, 1, on), headTilt: .09 * sin(t * 2.6) * on, lean: .05 * sin(t * 2.6) * on,
      palmL: -1.05 - 1.6 * on, palmR: -1.05 - 1.6 * on, gripL: .5, gripR: .5, outL: .3, frontL: .52 * on, bendL: -1.15 * on, curlL: .35 + .3 * on, outR: .3, frontR: .52 * on, bendR: -1.15 * on, curlR: .35 + .3 * on, tail: .34 + .25 * sin(t * 7) * on, yaw: -.35 };
  }],
  twirl: [2.7, (t) => {
    const open = smooth(.35, .6, t) * (1 - smooth(1.1, 1.5, t));
    return { tail: .8, tailUp: -.15, palmL: -1.05 + .9 * open, palmR: -1.05 + .9 * open, gripL: .1, gripR: .1, spin: -2 * PI * smooth(.34, 1.25, t), y: airborne(t, .4, .72, .17), crouch: through(t, [0, 0], [.32, .11], [.42, 0], [1.1, 0], [1.22, .09], [1.6, 0]), twist: through(t, [0, 0], [.3, .35], [.6, -.2], [1.4, 0]),
      outL: .24 + 1.15 * open, outR: .24 + 1.15 * open, headTilt: through(t, [1.2, 0], [1.5, .16], [1.85, -.12], [2.2, .06], [2.5, 0]), shift: through(t, [1.2, 0], [1.5, .06], [1.85, -.05], [2.3, 0]), jaw: through(t, [.4, 0], [.7, .2], [2, .15], [2.5, 0]), lids: through(t, [1.2, .1], [1.45, .9], [2.1, .9], [2.4, .1]) };
  }],
  yawn: [4.2, (t) => {
    const s = through(t, [0, 0], [1.5, 1], [2.3, 1], [3, 0]);
    return { jaw: .4 * through(t, [.3, 0], [1.5, 1], [2.2, 1], [2.8, 0]), headUp: .26 * s, pitch: -.12 * s, lids: mix(.1, .85, smooth(.2, 1, t)) * (1 - smooth(3, 3.4, t)) + .1, outL: .24 + 1.9 * s, bendL: .5 * s, outR: .24 + 1.6 * s, bendR: .9 * s, curlL: .3, curlR: .3, palmL: -1.05 + .9 * s, palmR: -1.05 + .9 * s, gripL: .3 + .6 * s, gripR: .3 + .6 * s,
      crouch: -.02 * s, tailUp: -.3 * s, headTilt: .1 * s + through(t, [3.2, 0], [3.35, .12], [3.5, -.12], [3.65, .08], [3.85, 0]) };
  }],
  wag: [3.6, (t) => {
    const on = smooth(0, .6, t) * (1 - smooth(3, 3.5, t));
    return { yaw: mix(-.48, -.9, on), headYaw: mix(.1, .72, on), headTilt: .16 * on, twist: .12 * on, tail: .34 + .5 * sin(t * 8.5) * on, shift: .025 * sin(t * 8.5 + .8) * on, jaw: .12 * on, lids: .12, lookX: .12 };
  }],
  shy: [4, (t) => {
    const on = smooth(0, .7, t) * (1 - smooth(3.2, 3.9, t)), sway = sin(t * 2.6);
    return { palmL: -1.05 - 1.5 * on, palmR: -1.05 - 1.5 * on, gripL: .6, gripR: .6, outL: .16, frontL: .5 * on, bendL: -1.3 * on, curlL: .35 + .35 * on, wristL: .25 * sin(t * 5) * on, outR: .16, frontR: .5 * on, bendR: -1.3 * on, curlR: .35 + .35 * on, wristR: -.25 * sin(t * 5) * on,
      twist: .2 * sway * on, headUp: -.12 * on, headTilt: .17 * on, lookY: .22 * on, lookX: .15 * sway * on, yaw: -.3, tail: .34 - .28 * sway * on, liftR: .025 * max(sway, 0) * on };
  }],
  nod: [1.5, (t) => ({ headUp: through(t, [0, 0], [.16, .07], [.36, -.17], [.58, .05], [.78, -.09], [1.05, 0]), jaw: .06, lids: .05, yaw: -.32, headYaw: .3 })],
  think: [60, (t) => ({ gripR: .75, outR: .2, frontR: .95, bendR: -.75, curlR: 1.5, wristR: .12 * sin(t * 6), headTilt: .14 + .03 * sin(t * 1.1), headUp: .07, lookX: -.2 + .12 * drift(t * 1.4, 2), lookY: .26, headYaw: .05 + .1 * drift(t, 1), shift: .04, yaw: -.36, tail: .34 + .26 * sin(t * 2.1) })],
  talk: [3.6, (t) => {
    const on = 1 - smooth(2.9, 3.4, t), sound = abs(sin(t * 8.2)) * (.6 + .4 * sin(t * 3.1 + 1)) + .25 * abs(sin(t * 12.7));
    return { jaw: .17 * sound * on, headUp: .05 * sin(t * 4.1) * on, headTilt: .08 * sin(t * 2.3), headYaw: .32 + .06 * sin(t * 1.9), palmL: -1.05 + .8 * on, gripL: .15, outL: .5, frontL: .5 * on, bendL: .25 * on, curlL: .75 + .3 * sin(t * 4.1), wristL: .3 * sin(t * 4.1 - .7) * on, yaw: -.32, shift: .03 * sin(t * 2), lids: .05 };
  }],
};
export const idleActions = ["wave", "jump", "look", "dance", "laugh", "twirl", "yawn", "wag", "shy"];

let stage;
// Resolves to the shared mascot, or to null where 3D isn't available.
export const loadGator = () => stage ||= build().catch(() => null);

// What the visitor dressed the mascot in, kept in this browser.
// A new key puts everyone back in the classic look once.
const lookKey = "ufcsa.gator-look";
export function savedLook() {
  try { return JSON.parse(localStorage.getItem(lookKey)) || {}; } catch { return {}; }
}
export function saveLook(look) {
  try { localStorage.setItem(lookKey, JSON.stringify(look)); } catch { /* It lasts until the page closes. */ }
}
// Colours are mixed in linear light.
const paintOf = (hex) => [1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2);

async function build() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  gl.getExtension("OES_standard_derivatives");
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const inputs = [["points", "point", 3], ["normals", "normal", 3], ["shade", "shade", 1]];
  async function compile(source) {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    inputs.forEach(([, name], at) => gl.bindAttribLocation(program, at, name));
    gl.linkProgram(program);
    // Asking for the result right away would hold up the page, so let the browser finish in the background first.
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise((resolve) => setTimeout(resolve, 40));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Shader: " + gl.getProgramInfoLog(program));
    const uniform = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(program, i); uniform[name] = gl.getUniformLocation(program, name); }
    return { program, uniform };
  }
  const skinPaint = await compile(skinShader);
  let wearPaint;
  inputs.forEach((input, at) => gl.enableVertexAttribArray(at));

  const meshes = {};
  const upload = (kind, data) => { const buffer = gl.createBuffer(); gl.bindBuffer(kind, buffer); gl.bufferData(kind, data, gl.STATIC_DRAW); return buffer; };
  function keep(name, mesh) {
    meshes[name] = { count: mesh.index.length, index: upload(gl.ELEMENT_ARRAY_BUFFER, mesh.index) };
    for (const [key] of inputs) meshes[name][key] = upload(gl.ARRAY_BUFFER, mesh[key]);
  }
  keep("shadow", {
    points: new Float32Array([-.7, 0, -.6, .7, 0, -.6, .7, 0, .6, -.7, 0, .6]), normals: new Float32Array(12).fill(1),
    shade: new Float32Array(4).fill(1), index: new Uint16Array([0, 1, 2, 0, 2, 3]),
  });
  // The worker sculpts what is asked for, one order after another. The first is the mascot itself.
  let queue = Promise.resolve();
  function order(names) {
    return queue = queue.catch(() => {}).then(() => new Promise((resolve, reject) => {
      const worker = new Worker(new URL("./gator-worker.js", import.meta.url), { type: "module" });
      worker.onerror = (error) => { worker.terminate(); reject(error); };
      worker.onmessage = ({ data: { name, mesh, done } }) => {
        if (done) { worker.terminate(); return resolve(); }
        keep(name, mesh);
      };
      worker.postMessage(names.filter((name) => !meshes[name]));
    }));
  }
  await order(Object.keys(parts));
  await printShirt(gl);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const pose = { ...rest, y: 0, spin: 0, breath: 0, blink: 0 }, speed = Object.fromEntries(Object.keys(rest).map((name) => [name, 0]));
  let moves = false, action, started = 0, last = 0, clock = random() * 60, frame, lost = false;
  let blinkAt = 1.5, glanceAt = 0, glance = [0, 0], gaze = [0, 0], gazeUntil = 0;
  let worn = [], tones, tee = true, bare = false, mask = 0, wide = 0, tall = 0, held = null, grip = null, onStage = false, turned = 0, asked = 0;
  const swing = [0, 0];

  // Puts on a look: { slot: "piece" or "piece.colour" }. Resolves once everything is there.
  async function dress(look) {
    const mine = ++asked;
    const { choice, grips, wardrobe } = await import("./gator-wardrobe.js");
    const picks = Object.fromEntries(Object.keys(wardrobe).map((slot) => [slot, choice(slot, look[slot])]));
    const layers = Object.values(picks).flatMap(({ item, colour }) => (item.layers || []).map(([mesh, frame, finish, tint]) => {
      const colours = item.colours?.[colour] || ["#ffffff", "#ffffff"];
      return { mesh, frame, finish, main: paintOf(typeof tint === "string" ? tint : colours[tint]), second: paintOf(colours[1]) };
    }));
    const carried = picks.hand.item, hold = carried.layers && (carried.grip || "thin");
    const needs = [...layers.map(({ mesh }) => mesh), ...(grips[hold]?.meshes || [])];
    if (layers.length) {
      wearPaint ||= import("./gator-paint.js").then(({ wearShader }) => compile(wearShader(setup, lighting)));
      wearPaint = await wearPaint;
      if (needs.some((name) => !meshes[name])) await order([...new Set(needs)]);
    }
    if (mine !== asked) return;
    // See-through pieces are drawn last.
    worn = layers.sort((a, b) => (a.finish === 22) - (b.finish === 22));
    tones = picks.skin.key === "classic" ? null : picks.skin.item.tones.map(paintOf);
    const { item, colour } = picks.top;
    tee = item.tee && colour ? item.colours[colour].map(paintOf) : Boolean(item.tee);
    bare = !item.layers;
    wide = max(...Object.values(picks).map((pick) => pick.item.wide || 0));
    mask = picks.face.item.paint || 0;
    tall = max(...Object.values(picks).map((pick) => pick.item.tall || 0));
    // The whole hand turns to tilt what it holds, so the fingers always stay closed around it.
    // It holds things out to its side, clear of the head.
    const { twist = 0, tilt = 0 } = carried;
    held = hold && { ...holding, palmL: holding.palmL - tilt, ...grips[hold].pose };
    grip = hold && { ...grips[hold], twist };
    if (!moves) still();
  }
  const still = () => { Object.assign(pose, rest, actions.wave[1](1.55), { tail: 0, blink: 0, jaw: .13 }, held); draw(); };
  canvas.addEventListener("webglcontextlost", () => { lost = true; cancelAnimationFrame(frame); canvas.parentElement?.classList.remove("is-3d"); });
  addEventListener("pointermove", (event) => {
    if (!canvas.isConnected) return;
    const box = canvas.getBoundingClientRect(), reach = (v) => v / (abs(v) + 260);
    gaze = [reach(event.clientX - box.x - box.width / 2), -reach(event.clientY - box.y - box.height * .35)];
    gazeUntil = performance.now() + 2500;
  }, { passive: true });

  function draw() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || lost) return;
    const dense = min(devicePixelRatio || 1, 2);
    paint(w, h, Math.round(w * dense), Math.round(h * dense));
  }
  function paint(w, h, width, height) {
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // The stage shows more room around the mascot; tall hats need some in the corner too.
    const far = 7.4, half = onStage ? 1.45 : tall > 1 ? 1.55 : tall ? 1.42 : 1.32, middle = onStage ? 1.3 : half - .15, zoom = far / half;
    const lens = [zoom * h / w, 0, 0, 0, 0, zoom, 0, 0, 0, 0, -1.6, -1, 0, 0, -11, 0];
    const view = chain(lens, move(0, 0, -far), turnX(.09), move(onStage ? 0 : .03, -middle, 0));
    let now;
    const use = (kit) => {
      if (now === kit) return;
      now = kit;
      gl.useProgram(kit.program);
      gl.uniformMatrix4fv(kit.uniform.view, false, view);
      gl.uniform1i(kit.uniform.logo, 0);
    };
    use(skinPaint);
    const { uniform } = skinPaint;
    const [green, deep, cream] = tones || [[.085, .30, .035], [.035, .175, .022], [.95, .78, .47]];
    const [white, navy] = Array.isArray(tee) ? tee : [[.94, .94, .94], [.006, .024, .125]];
    for (const [name, value] of Object.entries({ green, deep, cream, white, navy })) gl.uniform3fv(uniform[name], value);
    gl.uniform1i(uniform.mask, mask);

    const p = pose;
    const ground = turnY(p.yaw + p.spin + turned), root = chain(move(0, p.y, 0), ground);
    // Where the spine carries whatever is attached at this height; the vertex shader bends the body the same way.
    const spine = (y) => {
      const up = smooth(.2, 1.1, y), hips = smooth(.06, .5, y);
      return chain(root, move(p.shift * hips, .4 - p.crouch * hips, 0), turnY(p.twist * up), turnX(p.pitch * up), turnZ(p.lean * up), move(0, -.4, 0));
    };
    const mesh = (name, { uniform }, finish, bends, model, flex, step) => {
      const { count, index, ...data } = meshes[name];
      gl.uniformMatrix4fv(uniform.model, false, model);
      gl.uniform1i(uniform.skin, finish);
      gl.uniform1i(uniform.bends, bends);
      gl.uniform4fv(uniform.flex, flex);
      gl.uniform4fv(uniform.step2, step);
      inputs.forEach(([key, , size], at) => { gl.bindBuffer(gl.ARRAY_BUFFER, data[key]); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    };
    const part = (name, model, flex = spare, step = spare) => mesh(name, skinPaint, ...looks[name], model, flex, step);
    const under = 1 - p.y * 1.4;
    gl.depthMask(false);
    part("shadow", chain(ground, move(p.shift * .5, 0, .02), scale(under, 1, under)));
    gl.depthMask(true);
    const flex = [p.lean, p.pitch, p.twist, p.shift], step = [p.crouch, p.liftL, p.liftR, p.breath];
    for (const name of ["body", "feet", "claws", ...(tee ? ["shirt"] : [])]) part(name, root, flex, step);
    // The head keeps itself fairly level while the body leans under it.
    const head = chain(spine(neck[1]), move(...neck), turnY(p.headYaw), turnZ(p.headTilt - p.lean * .6), turnX(-p.headUp - p.pitch * .5), scale(1.06, 1.06, 1.06), move(...headCentre.map((v, i) => v - neck[i])));
    const jaw = chain(head, move(...hinge), turnX(max(p.jaw, 0) - .022), move(...hinge.map((v) => -v)));
    for (const name of ["head", "teeth"]) part(name, head);
    for (const name of ["jaw", "tongue", "lowerTeeth"]) part(name, jaw);
    const lids = clamp(max(p.lids, p.blink), 0, 1), arms = [];
    for (const side of [-1, 1]) {
      const eye = chain(head, move(side * eyeAt[0], eyeAt[1], eyeAt[2]), turnY(side * .16));
      gl.uniform2f(uniform.look, p.lookX - side * .2, p.lookY);
      part("eye", eye);
      part("lid", chain(eye, turnZ(-side * .24), turnX(-2.75 * (1 - lids) + .1)));
      const s = side < 0 ? "R" : "L";
      const arm = chain(spine(1), scale(side, 1, 1), move(.31, .985 + p.breath * .5, 0), turnX(-p["front" + s]), turnZ(p["out" + s]));
      const bend = [p["bend" + s], p["curl" + s], p["wrist" + s], p["palm" + s]], close = [p["grip" + s], 0, 0, 0], closed = side > 0 && grip?.meshes;
      arms.push([arm, bend, close]);
      for (const name of [...(tee ? ["sleeve"] : []), "arm", ...(closed ? [] : ["hand", "nails"])]) part(name, arm, bend, close);
      // A hand closed around something is a shape of its own; inside a foam finger none shows.
      if (closed) closed.forEach((name, i) => mesh(name, skinPaint, i ? 3 : 14, 2, arm, bend, spare));
    }
    part("tail", chain(spine(.44), move(0, .42, -.17), scale(.88, .92, .86)), [clamp(p.tail, -.25, 1.2), clamp(p.tip, -.7, .8), p.tailUp, 0]);
    if (!worn.length) return;

    // Everything it wears, each piece carried by the part of the body it sits on.
    use(wearPaint);
    const back = chain(spine(.95), move(0, p.breath * .5, 0));
    const fist = () => chain(arms[1][0], move(0, -.25, 0), turnZ(p.bendL), turnX(-p.curlL), turnY(p.palmL), move(0, -.18, 0), turnZ(p.wristL), move(0, -.13, 0), grip.frame, turnY(grip.twist));
    const wing = (side) => chain(back, scale(side * 1.3, 1.3, 1.3), move(.05, .74, -.29), turnY(.34 + .24 * sin(clock * (action ? 9 : 2.4))), turnZ(.05 * sin(clock * 2.4 - .6)));
    const frames = {
      head: () => [[head]], body: () => [[root, 1, flex, step]], arms: () => arms.map(([arm, bend, grip]) => [arm, 2, bend, grip]),
      back: () => [[back]], cape: () => [[back, 4, [.05 + swing[0], swing[1], 0, 0], [clock, 0, 0, 0]]], wings: () => [[wing(1)], [wing(-1)]], held: () => [[fist()]],
      propeller: () => [[chain(head, move(0, 0, -.1), turnY(clock * (action ? 24 : 7)), move(0, 0, .1))]],
      fire: () => [[chain(back, move(0, .53, 0), scale(1, (action ? 1.35 : .85) + .16 * sin(clock * 31) + .1 * sin(clock * 47), 1), move(0, -.53, 0))]],
    };
    for (const { mesh: name, frame, finish, main, second } of worn) {
      gl.uniform3fv(wearPaint.uniform.main1, main);
      gl.uniform3fv(wearPaint.uniform.main2, second);
      for (const [model, bends = 0, bend = spare, extra = spare] of frames[frame]()) mesh(name, wearPaint, finish, bends, model, bend, extra);
    }
  }

  // What the mascot does when nothing else is going on: breathe, shift its weight and look about.
  function idle(t, time) {
    const goal = { ...rest, y: 0, spin: 0 };
    const weight = drift(t * .55, 1);
    goal.shift = .05 * weight; goal.lean = -.05 * weight; goal.twist = .08 * drift(t * .5, 2);
    goal.headTilt = .07 * drift(t * .6, 3); goal.headYaw += .12 * drift(t * .43, 4); goal.headUp = .035 * drift(t * .8, 5);
    goal.outL += .05 * drift(t * .9, 6); goal.outR += .05 * drift(t * .9, 7); goal.curlL += .1 * drift(t * .7, 8); goal.curlR += .1 * drift(t * .7, 9);
    goal.tail += .26 * drift(t * 1.5, 10); goal.tailUp = .08 * drift(t * .9, 11);
    if (time < gazeUntil) {
      goal.headYaw = clamp(gaze[0] * .85 - pose.yaw * .75, -.6, .75); goal.headUp = gaze[1] * .28;
      goal.lookX = gaze[0] * .2; goal.lookY = gaze[1] * .22;
    } else {
      if (t > glanceAt) { glanceAt = t + .7 + random() * 2.6; glance = random() < .45 ? [0, 0] : [(random() - .5) * .4, (random() - .4) * .22]; }
      [goal.lookX, goal.lookY] = glance;
      goal.headYaw += glance[0] * .35;
    }
    return goal;
  }

  function tick(time) {
    frame = requestAnimationFrame(tick);
    // Smooth on every screen, without drawing more than about 60 times a second.
    if (!canvas.isConnected || time - last < 12) return;
    const passed = min((time - last) / 1000, .05), before = pose.y;
    last = time; clock += passed;
    const goal = idle(clock, time);
    if (action) {
      const [length, act] = actions[action], t = time / 1000 - started;
      if (t > length) { action = null; pose.spin = 0; } else Object.assign(goal, act(t));
    }
    // Whatever it holds stays upright, and wide clothes keep the arms a little further out.
    if (held) {
      for (const name in held) goal[name] = mix(held[name], goal[name], action === "dance" || action === "jump" ? .2 : action ? .05 : .08);
      // The long snout never swings over that hand.
      goal.headYaw = min(goal.headYaw, .3);
    }
    goal.outL += .1 * wide; goal.outR += .1 * wide;
    // Jumps and turns follow their curve; if one is cut short it glides back.
    const follow = action ? 1 : 1 - exp(-passed * 12);
    pose.y += (goal.y - pose.y) * follow;
    pose.spin += (goal.spin - pose.spin) * follow;
    // Loose parts lag behind: arms and tail float up while falling, and the tail trails every turn.
    const rise = passed ? (pose.y - before) / passed : 0;
    goal.outL -= rise * .16; goal.outR -= rise * .16; goal.tailUp += rise * .3; goal.headUp += rise * .05;
    goal.tail -= (speed.yaw + speed.twist) * .12 + speed.shift * .5;
    goal.tail = clamp(goal.tail, -.12, 1);
    goal.tip = (pose.tail - .34) * 1.1 - speed.tail * .06;
    goal.headTilt -= speed.shift * .12;
    for (let left = passed; left > 1e-5; left -= .008) {
      const dt = min(left, .008);
      for (const name in rest) {
        const [, stiff, damp] = joints[name];
        speed[name] += ((goal[name] - pose[name]) * stiff - speed[name] * 2 * damp * Math.sqrt(stiff)) * dt;
        pose[name] += speed[name] * dt;
      }
    }
    pose.breath = .011 * sin(clock * 2.1);
    // A cape swings out behind every rise, turn and step.
    swing[0] += (clamp(.32 * max(-rise, 0) - .05 * rise + abs(pose.spin % (2 * PI)) * .05 + .07 * abs(speed.twist + speed.yaw), -.06, .5) - swing[0]) * min(passed * 6, 1);
    swing[1] += (clamp(-(speed.yaw + speed.twist) * .1 - speed.shift * .25, -.25, .25) - swing[1]) * min(passed * 5, 1);
    // Quick down, slower up, and now and then twice.
    const since = clock - blinkAt;
    if (blinkAt < clock - 60) blinkAt = clock + 1;
    pose.blink = since > 0 ? min(smooth(0, .07, since), 1 - smooth(.1, .25, since)) : 0;
    if (since > .27) blinkAt = clock + (random() < .18 ? .06 : 1.6 + random() * 3.8);
    draw();
  }

  new ResizeObserver(() => { if (!moves) draw(); }).observe(canvas);

  await dress(savedLook()).catch(() => {});
  return {
    canvas, dress,
    play(name) { action = name; started = performance.now() / 1000; pose.spin %= 2 * PI; },
    rest() { action = null; },
    get busy() { return Boolean(action); },
    // Turns the mascot around, on top of its own movement.
    get turned() { return turned; },
    set turned(angle) { turned = angle; if (!moves) draw(); },
    // Moves the mascot into a place on the page. With motion turned off it is drawn once, waving.
    enter(host, moving, stage = false) {
      if (canvas.parentElement !== host) {
        canvas.parentElement?.classList.remove("is-3d");
        host.prepend(canvas);
      }
      host.classList.add("is-3d");
      onStage = stage;
      if (!stage) turned = 0;
      moves = moving;
      cancelAnimationFrame(frame);
      if (moving) frame = requestAnimationFrame(tick);
      else { action = null; still(); }
    },
    // A picture of the mascot as it stands now.
    photo(width, height) {
      paint(width, height, width, height);
      const copy = document.createElement("canvas");
      copy.width = width; copy.height = height;
      copy.getContext("2d").drawImage(canvas, 0, 0);
      draw();
      return copy;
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
