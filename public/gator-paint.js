// The materials and patterns of everything the mascot wears, as one fragment shader. It is only
// compiled once something is put on. The numbers match the finishes in gator-wardrobe.js.
export const wearShader = (setup, lighting) => `${setup}
uniform vec3 main1, main2;
const vec3 gold = vec3(.87, .47, .024), ink = vec3(.008, .009, .013), snow = vec3(.94, .93, .88);
float line(float d, float w) { return smoothstep(w + .006, w - .002, abs(d)); }
float inside(float d) { return smoothstep(.005, -.005, d); }
vec2 rot(vec2 v, float a) { return vec2(v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a)); }
vec2 noise2(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 437.58); }
// Five petals of size r around the origin.
float petals(vec2 v, float r) { float a = atan(v.y, v.x); return length(v) - r * (.68 + .32 * abs(cos(a * 2.5))); }
// The crossed collar of a robe: a white lining, then the band that runs over the chest.
vec3 crossed(vec3 colour, vec3 band) {
  if (p.z < 0. || p.y < .6) return colour;
  vec2 v = vec2(p.x, p.y);
  float over = dot(v - vec2(.17, 1.13), normalize(vec2(-.46, .36))), under = dot(v - vec2(-.17, 1.13), normalize(vec2(.46, .36)));
  colour = mix(colour, band, line(under - .02, .026) * step(over, .0));
  colour = mix(colour, snow, inside(-min(over, under)) );
  colour = mix(colour, band, line(over + .02, .026));
  return mix(colour, snow, line(over - .012, .009));
}
void main() {
  vec3 colour = main1; float gloss = .02, alpha = 1.; vec3 m = normalize(world); vec3 a = vec3(abs(p.x), p.yz);
  float shimmer = 0., lamp = 0.; vec2 turnY = vec2(atan(p.x, p.z), p.y);
  if (skin == 21) {
    // Polished metal mirrors a bright sky, a dark horizon and a warm floor.
    float up = reflect(vec3(0., .1, -1.), m).y;
    colour *= mix(.42, 1.25, smoothstep(-.35, .75, up)) * (1. - .45 * smoothstep(.16, .02, abs(up - .08)));
    gloss = .75; shimmer = .4;
  } else if (skin == 22) {
    float pale = dot(main1, vec3(.33)), edge = max(1. - abs(m.z), 0.);
    colour = mix(main1, main1 * 2.2 + .05, smoothstep(.12, .38, p.y));
    alpha = clamp(mix(.95, .2, smoothstep(.35, .75, pale)) + .5 * pow(edge, 3.), 0., 1.); gloss = .8;
    float streak = p.y - .25 + (a.x - .19) * .9;
    colour += (.35 + .3 * pale) * (line(streak - .035, .012) + line(streak - .072, .005));
  } else if (skin == 23) {
    // Woven strips cross each other from the middle outwards.
    vec2 q = p.xz + vec2(0., .06); float r = length(q), t = atan(q.y, q.x);
    float w = sin(r * 120.) * sin(t * 44.);
    colour *= .8 + .2 * smoothstep(-.5, .5, w); colour *= 1. - .35 * line(fract(r * 6.) - .5, .035);
  } else if (skin == 24) { gloss = .4; shimmer = .1; }
  else if (skin == 25) {
    float edge = abs(m.z), rib = .5 + .5 * cos(atan(p.x - .3, p.z) * 12.);
    colour = mix(main1, min(main1 * 1.5 + vec3(.28, .2, .06), 1.), smoothstep(.2, 1., edge)) * (.88 + .12 * rib);
    gl_FragColor = vec4(pow(colour, vec3(1. / 2.2)), 1.); return;
  } else if (skin == 26) {
    vec2 q = vec2(atan(p.x, p.z) * 11., p.y * 34.); float v = abs(fract(q.x) - .5);
    colour *= .72 + .28 * smoothstep(.02, .3, .5 - abs(fract(q.y + v * 1.1) - .5) * .8);
  } else if (skin == 27) { colour *= .82 + .18 * sin(p.y * 60. + 4. * sin(p.x * 40.) + p.z * 50.); gloss = .16; }
  else if (skin == 28) { vec3 q = p * 62.; q += 1.7 * sin(q.yzx * .63) + .8 * sin(q.zxy * 1.7); colour *= .92 + .08 * sin(q.x + q.y) * sin(q.z * 1.3 - q.y); shimmer = .16; }
  else if (skin == 30) {
    vec2 uv = vec2(p.x / .36 + .5, (p.y - .73) / .27);
    if (p.z > 0. && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) colour = mix(colour, main2, texture2D(logo, uv).a);
    colour *= 1. - .3 * step(p.y, .565) * smoothstep(-.2, .6, sin(atan(p.x, p.z) * 60.));
  } else if (skin == 31 || skin == 40 || skin == 38) {
    if (skin == 40) {
      vec2 q = vec2(atan(p.x, p.z) * .42, p.y) * 8.5, c = floor(q), o = noise2(c);
      vec2 f = q - c - .3 - .4 * o;
      if (o.x > .35) { colour = mix(colour, mix(snow, main2, step(.7, o.y)), .85 * inside((petals(f, .23)) * .1)); colour = mix(colour, gold, inside((length(f) - .05) * .1)); }
      colour = mix(colour, main2, line(p.y - .7, .05) );
    } else if (skin == 38) {
      // A gold roundel on the chest, and sea waves and mountains along the hem.
      vec2 d = vec2(p.x, p.y - .86); float r = length(d), t = atan(d.y, d.x);
      if (p.z > 0.) { colour = mix(colour, main2, line(r - .125, .009)); colour = mix(colour, main2, inside(r - .11) * smoothstep(.1, .5, sin(t * 3. + r * 60.) + .5 * sin(r * 130. - t * 2.))); }
      float turn = atan(p.x, p.z), wave = .27 + .03 * abs(sin(turn * 7.));
      vec3 bands = mix(mix(vec3(.02, .1, .4), snow, step(.5, fract((p.y + turn * .06) * 17.))), mix(vec3(.6, .02, .03), gold, step(.5, fract((p.y - turn * .06) * 17.))), step(.5, fract(turn * 3.5 / 3.14159)));
      colour = mix(colour, bands, inside(p.y - wave)); colour = mix(colour, main2, line(p.y - wave, .008));
    }
    colour = crossed(colour, main2);
    colour = mix(colour, main2, inside(p.y - .215));
    if (skin == 31) { colour = mix(colour, main2, step(0., p.z) * line(p.x + .1 + (.6 - p.y) * .12, .011) * step(p.y, .62)); }
    colour *= .94 + .06 * sin((p.x + p.y) * 210.);
  } else if (skin == 32) {
    vec2 q = vec2(atan(p.x, p.z) * .42, p.y) * 6.; q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5; float r = length(f);
    float mark = max(line((r - .33) * .16, .003), inside((petals(f, .2)) * .16));
    colour = mix(colour, colour * 1.45 + main2 * .05, .55 * mark);
    if (p.z > 0.) {
      colour = mix(colour, colour * .5, line(p.x, .002));
      float row = clamp(floor((p.y - .56) / .125 + .5), 0., 4.) * .125 + .56, y = p.y - row;
      colour = mix(colour, main2, max(line(y, .0075) * step(a.x, .075), inside(length(vec2(p.x, y)) - .019)));
      colour = mix(colour, main2, inside(length(vec2(a.x - .078, y)) - .0165));
    }
  } else if (skin == 33) {
    colour *= .95 + .05 * sin(p.x * 160.) * sin(p.y * 160.);
    if (p.z > 0.) {
      colour = mix(colour, ink, line(p.x, .003));
      float y = mod(p.y - .6, .11) - .055; colour = mix(colour, main2, inside(length(vec2(p.x, y)) - .015));
      vec2 uv = vec2((p.x - .15) / .17 + .5, (p.y - .82) / .17);
      if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) colour = mix(colour, main2, texture2D(logo, uv).a);
    }
    if (p.y < .57) colour = mix(main1, main2, line(p.y - .54, .008) + line(p.y - .515, .005));
  } else if (skin == 34) {
    float open = .02 + max(p.y - .68, 0.) * .34;
    if (p.z > 0.) {
      colour = mix(colour, main2, inside(a.x - open)); colour = mix(colour, colour * .7, line(a.x - open, .004) + line(p.x - open - .055 * smoothstep(.7, 1., p.y), .002));
      float y = mod(p.y - .3, .12) - .06; colour = mix(colour, vec3(.5), inside(length(vec2(p.x - .045, y)) - .011) * step(p.y, .68));
      vec2 k = abs(vec2(p.x - .2, p.y - .85)); float pocket = max(k.x - .06, k.y - .055); colour = mix(colour, colour * .6, line(pocket, .003)); colour = mix(colour, main2, inside(length(max(abs(vec2(p.x - .2, p.y - .915)) - vec2(.002, .035), 0.)) - .006));
    }
  } else if (skin == 35) {
    if (p.z > 0.) {
      float v = a.x - (p.y - .9) * .62;
      colour = mix(colour, snow, inside(v) );
      float at1 = a.x - .125 - max(p.y - .95, 0.) * .3;
      colour = mix(colour, main2, inside(abs(at1) - .05) * step(.38, p.y)); colour = mix(colour, gold, (line(abs(at1) - .036, .005)) * step(.38, p.y));
      colour = mix(colour, gold, inside(abs(at1) - .05) * (line(p.y - .45, .007) + line(p.y - .48, .004)));
    }
  } else if (skin == 36) {
    if (p.z > 0.) {
      float v = a.x - (p.y - .7) * .46;
      colour = mix(colour * 1.35, colour, smoothstep(.055, .06, v)); colour = mix(colour, colour * .3, line(v - .058, .003));
      colour = mix(colour, snow, inside(v)); float t = a.x - .022 - max(1.02 - p.y, 0.) * .09;
      colour = mix(colour, main2, inside(t) * inside(v)); colour = mix(colour, main2 * .6, line(p.y - 1.03, .006) * inside(t));
      colour = mix(colour, ink, line(p.x, .002) * step(p.y, .7) + inside(length(vec2(p.x - .025, p.y - .63)) - .014));
      colour = mix(colour, main2, inside(max(abs(p.x - .21) - .035, abs(p.y - .89 - .3 * (p.x - .21)) - .008)));
    }
  } else if (skin == 39) {
    vec3 k = normalize(n); colour = mix(colour, main2, smoothstep(.93, .96, abs(p.x) / length(vec2(p.x, p.z * 1.05))));
    if (p.z > 0.) { colour = mix(colour, main2, line(p.x, .006)); }
  } else if (skin == 50) { colour = mix(colour, main2, step(p.y, -.355)); if (dot(n.xz, p.xz) < 0. && p.y < -.28) colour = main2 * .55; colour *= .95 + .05 * sin((p.x + p.y) * 210.); }
  else if (skin == 51) { colour = mix(main2, main1, inside(.0 - p.y)); colour = mix(colour, main1, line(p.y + .27, .009) + line(p.y + .3, .009)); }
  else if (skin == 53) { colour = mix(colour, main2, step(abs(p.z), .032) * step(0., p.x)); }
  else if (skin == 60) {
    // Ink mountains, a red sun and a seal on folded paper.
    float far = .3 + .045 * sin(p.x * 11.) + .02 * sin(p.x * 29.), near = .235 + .05 * sin(p.x * 8. + 2.) + .015 * sin(p.x * 37.);
    colour = mix(colour, main2, .4 * step(p.y, far) * smoothstep(far - .11, far, p.y)); colour = mix(colour, main2, .8 * step(p.y, near) * smoothstep(near - .09, near, p.y));
    colour = mix(colour, vec3(.7, .03, .02), inside(length(p.xy - vec2(.16, .375)) - .032)); colour *= .9 + .1 * cos(atan(p.x, p.y) * 24.);
    colour = mix(colour, main2, line(length(p.xy) - .452, .004));
  } else if (skin == 61) {
    float r = length(p.xz), t = atan(p.x, p.z);
    colour *= 1. - .3 * line(abs(fract(t * 14. / 6.28318) - .5) * r, .0045); colour = mix(colour, main2, line(r - .545, .013) + line(r - .13, .01));
    float s = 6.28318 / 6., k = mod(t, s) - s * .5; vec2 f = vec2(r * cos(k) - .36, r * sin(k)); colour = mix(colour, main2, .9 * inside(petals(f, .075))); colour = mix(colour, main1, inside(length(f) - .017));
    if (n.y < 0.) colour = main1 * .75; gloss = .12;
  } else if (skin == 62) {
    vec2 q = vec2(a.x, p.z); float bar = step(q.x, .085) * (line(q.y + .03, .011) + line(q.y + .09, .011) + line(q.y + .15, .011)) + line(q.x, .011) * step(q.y, -.03) * step(-.15, q.y);
    float side = step(.17, a.x) * smoothstep(.1, .35, sin((p.y * 1.3 + p.z * .5) * 52.)) * smoothstep(.17, .3, a.x);
    colour = mix(colour, ink, clamp(bar * step(.3, p.y) + side, 0., 1.)); 
  } else if (skin == 63) { colour = mix(colour, main2, step(.5, fract((p.y + p.x * .7) * 8.5))); gloss = .1; }
  else if (skin == 64) {
    vec2 q = vec2(atan(p.x, p.z + .14) * 1.3, p.y * 7.5), c = floor(q), o = noise2(c); float r = length(q - c - .25 - .5 * o), t = atan(q.y - c.y - .25 - .5 * o.y, q.x - c.x - .25 - .5 * o.x);
    colour = mix(colour, gold, inside((r - .2 * (.6 + .4 * cos(t * 5.))) * .15)); shimmer = .1;
  } else if (skin == 65) {
    float r = length(p.xy), t = atan(p.y, p.x);
    float edge = smoothstep(.44, .56, r + .04 * sin(t * 13.));
    colour = mix(min(main1 * 1.6 + .05, 1.), main1, smoothstep(.1, .4, r)); colour = mix(colour, main2, max(edge, line(sin(t * 7. + 1.) * r, .009) * smoothstep(.06, .2, r)));
    vec2 q = vec2(t * 7., r * 14.); colour = mix(colour, snow, inside((length((fract(q) - .5)) - .24) * .1) * step(.56, r) * step(r, .67)); shimmer = .2;
  } else if (skin == 66) {
    vec2 q = vec2(p.x, p.y - .74) * 5.2; q.x *= 1.1547; q.y += .5 * mod(floor(q.x + .5), 2.); vec2 f = abs(fract(q + .5) - .5); float h = max(f.x * 1.5 + f.y, f.y * 2.) ;
    colour = mix(colour * (.75 + .5 * (1. - h)), colour * .35, smoothstep(.82, .95, h)); colour = mix(colour, main2, smoothstep(.29, .32, max(abs(p.x), abs(p.y - .74) * .84))); gloss = .3;
  } else if (skin == 67) {
    float t = atan(p.x, p.z + .1); colour *= 1. - .35 * line(abs(fract(t / 1.0472) - .5) - .5, .012);
    colour = mix(colour, main2, inside(length(vec2(p.x, p.y - .32)) - .0) );
  } else if (skin == 68) {
    vec3 q = (p - vec3(.02, .16, .02)) / .19; float seams = line(q.x * .19, .004) + line(q.y * .19, .004) + line((length(vec2(abs(q.z) - 1.1, q.x)) - .72) * .19, .004);
    colour = mix(colour * (.92 + .08 * sin(p.x * 260.) * sin(p.y * 260.) * sin(p.z * 260.)), main2, min(seams, 1.));
  } else if (skin == 69) {
    // Milk tea with pearls resting at the bottom, behind clear plastic.
    vec2 q = vec2(atan(p.x, p.z) * 1.9, (p.y + .19) * 23.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5;
    colour = mix(colour, snow, .55 * smoothstep(.02, .22, p.y + .02 * sin(p.x * 40.))); colour = mix(colour, vec3(.03, .012, .01), inside((length(f) - .38) * .05) * step(p.y, -.06));
    // The label goes round above the fingers.
    vec2 s = vec2(p.x, p.y - .2); colour = mix(colour, main2, line(p.y - .2, .038)); colour = mix(colour, snow, line(p.y - .2, .031) * step(.3, sin(atan(p.x, p.z) * 9.))); gloss = .5; shimmer = .12;
  } else if (skin == 70) {
    vec2 q = vec2(a.x, p.y - .98) / 1.4; colour = mix(snow, main1, smoothstep(.0, .02, sin(q.x * 34. + q.y * 12.) + .2)); colour = mix(colour, main2, step(.12, q.x) * inside((abs(sin(q.x * 11.)) - .25) * .1));
    colour = mix(colour, snow, inside(length(q - vec2(.045, .235)) - .034)); colour = mix(colour, ink, inside(length(q - vec2(.045, .23)) - .018)); colour = mix(colour, main2, inside(max(q.x - .03, abs(q.y - .165) - .012)));
  } else if (skin == 71) { colour = mix(colour, main2, step(p.x, .075) + line(p.x - .1, .005)); vec2 uv = vec2((p.x - .1) / .26, (p.y - .3) / .24); if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) colour = mix(colour, main2, texture2D(logo, uv).a); }
  else if (skin == 72) {
    // Each flag has a border and a disc.
    for (int i = 0; i < 4; i++) {
      float s = i < 2 ? -1. : 1., tilt = (i == 0 || i == 3) ? 1.02 : .62, l = tilt > 1. ? .98 : 1.2;
      vec2 v = rot(vec2(p.x, p.y - .86), s * tilt); v.x *= s;
      float d = max(max(-v.x, v.x - (l - v.y) * .62), (.36 - v.y) * .75 + v.x * .3);
      if (d < .008) { colour = mix(main1, main2, smoothstep(-.036, -.03, d) + inside(abs(length(v - vec2(.1, l * .36 + .27)) - .055) - .01)); }
    }
  } else if (skin == 73) { colour = mix(vec3(.9), vec3(.8, .12, .01), step(.765, p.y)); colour = mix(colour, vec3(.12), step(a.x, .05) * (line(p.y - .735, .006) + line(p.y - .712, .004))); }
  else if (skin == 29) { lamp = 1.; colour = mix(main1, mix(main1, vec3(1.), .75), smoothstep(.55, 1., m.z)); }
  else if (skin == 37) {
    vec3 c = floor(p * 95.); float s = fract(sin(dot(c, vec3(127.1, 311.7, 74.7))) * 437.58); colour *= .7 + .5 * s; colour += step(.965, s) * (main1 * 1.6 + .25); gloss = .45; shimmer = .3;
  } else if (skin == 42 || skin == 56) {
    // Panels with lit seams, and a small screen on the chest.
    colour *= .88 + .12 * step(.5, fract((p.x + p.y) * 22.));
    if (skin == 42) {
      float seam = min(abs(a.x - .2 - .35 * abs(p.y - .82)), abs(p.y - .6)); if (p.z < 0.) seam = min(abs(a.x - .12), abs(p.y - .6));
      lamp = p.y > .52 ? line(seam, .0075) : line(abs(abs(turnY.x) - 1.25), .02);
      if (p.z > 0. && p.y > .56) {
        colour = mix(colour, colour * .35, line(p.x, .004));
        vec2 uv = vec2(p.x / .22 + .5, (p.y - .72) / .19); if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) lamp = max(lamp, texture2D(logo, uv).a * (.72 + .28 * step(.4, fract(p.y * 70.))));
        lamp = max(lamp, step(abs(p.x - .29), .03) * step(abs(p.y - .7), .035) * step(.45, fract(p.y * 60.)));
      }
    } else lamp = line(p.y + .26, .008) + line(p.y + .3, .008) + line(p.z, .007) * step(0., p.x) * step(-.26, p.y);
    colour = mix(colour, main2, lamp); gloss = .22;
  } else if (skin == 43) {
    // White stage cloth with braid across the chest and scattered crystals.
    if (p.z > 0.) {
      float row = clamp(floor((p.y - .62) / .1 + .5), 0., 4.) * .1 + .62, y = p.y - row - .12 * a.x * a.x * 2.;
      colour = mix(colour, main2, line(y, .009) * step(a.x, .17)); colour = mix(colour, main2, inside(length(vec2(a.x - .17, y)) - .021)); colour = mix(colour, main2 * .6, line(p.x, .004));
    }
    vec2 q = turnY * vec2(7., 17.), c = floor(q), o = noise2(c); colour = mix(colour, main2 * 1.3 + .1, inside((length(q - c - .3 - .4 * o) - .07) * .06) * step(.5, o.x));
    colour = mix(colour, main2, line(p.y - .545, .02)); gloss = .2; shimmer = .15;
  } else if (skin == 44) {
    // Hibiscus and palm leaves.
    vec2 q = turnY * vec2(2.6, 6.2), c = floor(q), o = noise2(c), f = (q - c - .28 - .44 * o) * vec2(1., 1.); float t = atan(f.y, f.x), l = length(f);
    vec2 g = fract(q * 1.3 + .37) - .5; g = rot(g, 1.3 + 3. * noise2(floor(q * 1.3 + .37)).x); float frond = max(abs(g.x) - .11 * (1. - 4. * g.y * g.y), abs(g.y) - .46);
    colour = mix(colour, mix(main1 * .45, vec3(.02, .25, .1), .4), inside(frond * .12) * (1. - .6 * line(abs(fract(g.y * 9. + abs(g.x) * 6.) - .5), .12)));
    colour = mix(colour, main2, inside((l - .33 * (.62 + .38 * abs(cos(t * 2.5)))) * .12)); colour = mix(colour, snow, inside((l - .1 * (.6 + .4 * abs(cos(t * 2.5)))) * .12)); colour = mix(colour, gold, inside((l - .035) * .12));
    if (p.z > 0. && p.y > .66) { float v = a.x - (p.y - .92) * .75; colour = mix(colour, main1 * .55, line(v, .012) * step(.92, p.y)); colour = mix(colour, snow, inside(v) * step(.92, p.y)); colour = mix(colour, main1 * .5, line(p.x, .003)); colour = mix(colour, snow, inside(length(vec2(p.x, mod(p.y, .1) - .05)) - .012) * step(p.y, .93)); }
  } else if (skin == 45) {
    colour *= .93 + .07 * step(.35, length(fract(p.xy * 48.) - .5));
    float side = smoothstep(.93, .95, abs(p.x) / length(vec2(p.x, p.z * 1.05))); colour = mix(colour, main2, side); colour = mix(colour, main1, side * line(abs(turnY.x) - 1.57, .035));
    if (p.z > 0.) {
      vec2 uv = vec2(p.x / .4 + .5, (p.y - .7) / .33); if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) colour = mix(colour, main2, texture2D(logo, uv).a);
    } else { // Number 1 on the back.
      vec2 q = vec2(p.x, p.y - .85); colour = mix(colour, main2, inside(min(max(abs(q.x) - .028, abs(q.y) - .13), min(max(abs(q.x) - .075, abs(q.y + .115) - .022), max(abs(q.x - .04 + (q.y - .1) * .3) - .035, abs(q.y - .1) - .028)))));
    }
    colour = mix(colour, main2, line(length(vec2(p.x, (p.y - 1.17) * 1.1)) - .24, .016) * step(0., p.z));
  } else if (skin == 46) {
    colour *= .9 + .1 * smoothstep(-.6, .7, sin(turnY.x * 11.) + p.y); shimmer = .25;
    colour = mix(colour, main2, line(p.y - .215, .022) + line(p.y - .265, .006)); vec2 q = vec2(fract(turnY.x * 3.82) - .5, (p.y - .32) * 9.); colour = mix(colour, main2, inside((abs(length(q) - .26) - .05) * .08));
    colour = mix(colour, main2, step(0., p.z) * line(length(vec2(p.x, (p.y - 1.17) * .9)) - .25, .02));
  } else if (skin == 48) {
    // Damask: a pointed medallion repeated in half-drop rows, with a plain bright panel down the front.
    vec2 q = turnY * vec2(2.55, 5.4); q.y += .5 * mod(floor(q.x), 2.); vec2 f = abs(fract(q) - .5); float leaf = length(f * vec2(1.25, 1.)) , t = atan(f.y, f.x);
    float mark = max(line((f.x + f.y * .8 - .42) * .1, .0022), inside((leaf - .17 - .07 * cos(t * 6.)) * .1)); mark *= 1. - inside((leaf - .07) * .1);
    colour = mix(colour, mix(colour * 1.8, main2, .55), .75 * mark);
    float panel = step(0., p.z) * inside(a.x - .1 - .42 * max(.72 - p.y, 0.)) * step(p.y, .73); colour = mix(colour, snow * .95 - .08 * step(.5, fract(p.y * 6.5 + .3 * cos(p.x * 9.))), panel);
    colour = mix(colour, main2, step(0., p.z) * line(a.x - .1 - .42 * max(.72 - p.y, 0.), .012) * step(p.y, .73)); colour = mix(colour, main2, line(p.y - .1, .02) + line(p.y - .15, .006));
    colour = mix(colour, main2, step(0., p.z) * line(length(vec2(p.x, (p.y - 1.17) * .9)) - .25, .018)); shimmer = .2; gloss = .12;
  } else if (skin == 49) {
    // Strawberries with little seeds, lace along the hem.
    vec2 q = turnY * vec2(2.2, 7.6); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5; f.y += .05; float b = length(vec2(f.x * (1.15 + .9 * max(-f.y, 0.) * 2.), f.y)) - .24;
    colour = mix(colour, main2, inside(b * .1)); colour = mix(colour, snow, inside((length(fract(f * 11.) - .5) - .17) * .03) * inside((b + .05) * .1));
    colour = mix(colour, vec3(.05, .35, .06), inside((length((f - vec2(0., .2)) * vec2(.7, 1.6)) - .1 - .03 * sin(atan(f.y - .2, f.x) * 5.)) * .1));
    if (p.y > .0) colour = mix(colour, snow, step(p.y, .375 + .012 * abs(sin(turnY.x * 24.))) * step(.2, p.y)); shimmer = .1;
  } else if (skin == 47) {
    float r = length(p.xz); vec3 c = floor(p * 60.); float s = fract(sin(dot(c, vec3(127.1, 311.7, 74.7))) * 437.58);
    colour = mix(colour, snow, .45 * smoothstep(.42, .72, r)); colour *= .93 + .07 * sin(turnY.x * 90.); colour += step(.975, s) * .5; shimmer = .35;
    if (p.z > 0. && r < .46 && p.y > .74) colour = mix(colour, main2, line(abs(p.x) - (p.y - .74) * .32 - .05, .006));
  } else if (skin == 54) {
    colour = mix(snow, main1, step(p.y, .76)); colour *= p.y < .76 ? .82 + .18 * smoothstep(-.3, .5, sin(turnY.x * 18.)) : 1.; colour = mix(colour, snow, line(p.y - .47, .012) + line(p.y - .505, .005));
  } else if (skin == 55) {
    // Plum branches climb over silk; gold piping runs from the collar to the side.
    vec2 q = turnY * vec2(2.3, 4.6), c = floor(q), o = noise2(c), f = q - c - .3 - .4 * o; float l = length(f);
    colour = mix(colour, main2 * .8, line((fract(turnY.x * .62 + .07 * sin(p.y * 17.)) - .5) * .5, .006) * .7);
    colour = mix(colour, mix(snow, main2, .35 * o.y), inside((petals(f, .24)) * .12)); colour = mix(colour, main2, inside((l - .06) * .12));
    if (p.z > 0.) { float lap = p.y - .98 + .55 * max(p.x, 0.) - .1 * smoothstep(0., .05, -p.x); if (p.x > -.01 && p.y > .55) colour = mix(colour, main2, line(p.y - 1.08 + .75 * p.x, .012)); colour = mix(colour, main2, inside(length(vec2(p.x - .09, p.y - 1.01)) - .022)); }
    colour = mix(colour, main2, line(p.y - .225, .016)); float slit = abs(abs(turnY.x) - 1.45); colour = mix(colour, main2, line(slit, .035) * step(p.y, .52)); shimmer = .3; gloss = .16;
  } else if (skin == 57) { colour *= .93 + .07 * step(.35, length(fract(p.xy * 48.) - .5)); float side = line(abs(turnY.x) - 1.57, .22); colour = mix(colour, main2, side); colour = mix(colour, main1, line(abs(turnY.x) - 1.57, .06)); colour = mix(colour, main2, line(p.y - .295, .012)); }
  else if (skin == 58) {
    // Strands, with a soft band of light around the crown.
    float strand = sin(turnY.x * 46. + p.y * 9. + 3. * sin(p.y * 5.)); colour *= .84 + .16 * strand; colour = mix(colour, colour * 1.5 + .06, .55 * smoothstep(.09, .0, abs(p.y - .4 + .03 * strand - .04 * p.z))); gloss = .22; shimmer = .15;
  } else if (skin == 74) {
    // Five banknotes, each with a frame, a portrait disc and a corner mark.
    for (int i = 0; i < 5; i++) {
      float t = (float(i) - 2.) * .36, d; vec2 v = rot(p.xy, t); v.y -= .3; d = max(abs(v.x) - .085, abs(v.y) - .2);
      if (d < .004 && abs(p.z - (float(i) - 2.) * .012) < .0085) {
        colour = mix(main1, main2, .3 + .2 * sin(v.y * 130.) * sin(v.x * 130.)); colour = mix(colour, main1 * .6, line(d + .014, .004)); colour = mix(colour, main2, inside(length(v) - .055)); colour = mix(colour, main1 * .5, inside(abs(length(v) - .043) - .004));
        vec2 s = v * 1.; float mark = min(max(abs(s.x) - .005, abs(s.y) - .033), abs(length(vec2(s.x, abs(s.y) - .012)) - .013) - .004); colour = mix(colour, main1 * .5, inside(mark)); colour = mix(colour, main1 * .5, inside(length(abs(v) - vec2(.06, .17)) - .012));
      }
    }
  } else if (skin == 75) { vec2 q = abs(fract(p.xy * 26.) - .5); if (min(q.x, q.y) > .1) discard; }
  else if (skin == 76) { vec2 q = vec2(p.x, p.y - .4); float t = atan(q.y, q.x); colour = mix(colour, main2, step(.0, sin(t * 3. + length(q) * 46.))); gloss = .55; shimmer = .2; }
  else if (skin == 77) { vec2 q = vec2(p.x + p.y, p.x - p.y) * 13., f = abs(fract(q) - .5); float puff = max(f.x, f.y); colour *= 1.12 - .5 * smoothstep(.3, .5, puff); colour = mix(colour, main2, inside((length(fract(q + .5) - .5) - .09) * .06)); gloss = .35; }
  else if (skin == 78) {
    float t = clamp((1.12 - p.y) / 1., 0., 1.), wide = .27 + .25 * t, rim = min(wide - a.x, p.y - .12); float fur = inside(rim - .06);
    vec2 q = fract(p.xy * vec2(13., 11.)) - .5; colour = mix(colour * (n.z < 0. ? 1. : .8), snow, fur); colour = mix(colour, ink, fur * inside((length(q * vec2(1.6, .8)) - .14) * .07));
    vec2 g = p.xy * vec2(7., 6.); g.x += .5 * mod(floor(g.y), 2.); g = fract(g) - .5; colour = mix(colour, main2, (1. - fur) * inside((petals(g, .17)) * .15)); shimmer = .12;
  } else if (skin == 79) { vec2 q = turnY * vec2(3.3, 17.); q.x += .5 * mod(floor(q.y), 2.); q = fract(q) - .5; colour *= .93 + .07 * sin(p.x * 170.) * sin(p.y * 150.); colour = mix(colour, ink, inside((length(q * vec2(2., .9)) - .22) * .06)); shimmer = .15; }
  else if (skin == 80) {
    vec2 v = rot(vec2(p.x, p.y - .92), .3); colour = mix(colour, main2, line(abs(v.x) - .035, .012) + step(.55, v.y) * step(.5, fract(v.y * 9. + abs(v.x) * 4.))); vec2 h = v + vec2(0., .28); float t = atan(h.y, h.x);
    colour = mix(colour, main2, inside(length(h) - .13 * (.62 + .38 * abs(cos(t * 2.5))))); colour = mix(colour, snow, inside(length(h) - .03)); gloss = .5;
  } else if (skin == 81) { colour = mix(colour, snow, step(.72, sin(turnY.x * 5. + .8))); gloss = .55; shimmer = .15; }
  else if (skin == 84) {
    // A white suit with black shoulders and legs, and a soft tummy.
    float yoke = inside(.93 + .06 * a.x - p.y), legs = inside(p.y - .4 - .25 * a.x * a.x); colour = mix(colour, main2, max(yoke, legs)); vec3 k = p * 62.; k += 1.7 * sin(k.yzx * .63) + .8 * sin(k.zxy * 1.7); colour *= .94 + .06 * sin(k.x + k.y) * sin(k.z * 1.3 - k.y);
    shimmer = .12;
  } else if (skin == 85) { vec2 q = vec2(turnY.x * 1.6 + p.y * 7., turnY.x * 1.6 - p.y * 7.) * 1.6; colour *= .72 + .28 * smoothstep(.04, .16, min(abs(fract(q.x) - .5), abs(fract(q.y) - .5))); }
  else if (skin == 82) {
    // "No. 1" on the back of the foam hand.
    vec2 q = vec2(p.x - .01, p.y - .17); colour *= .96 + .04 * sin(p.x * 310.) * sin(p.y * 290.);
    float one = min(max(abs(q.x) - .016, abs(q.y) - .07), min(max(abs(q.x) - .042, abs(q.y + .066) - .013), max(abs(q.x + .024 - (q.y - .05) * .6) - .013, abs(q.y - .05) - .024)));
    colour = mix(colour, main2, inside(one) * step(.05, abs(p.z)));
  } else if (skin == 83) {
    vec2 q = vec2(a.x, p.y - .2); float cover = step(n.z, 9.);
    colour = mix(colour, gold, cover * (line(max(abs(q.x - .11) - .075, abs(q.y) - .14), .0035) + line(q.y - .06, .005) * step(abs(q.x - .11), .045) + line(q.y - .035, .004) * step(abs(q.x - .11), .03)));
  }
  else colour *= .95 + .05 * sin(p.x * 230.) * sin(p.y * 230.) * sin(p.z * 230.);
  // The majors. A chain of its own keeps the one above from nesting too deep for some graphics drivers.
  if (skin == 86) {
    if (p.z > 0.) {
      float v = a.x - (p.y - .78) * .5; colour = mix(colour * 1.4, colour, smoothstep(.05, .055, v)); colour = mix(colour, snow, inside(v)); colour = mix(colour, ink, inside(a.x - .024 - max(1.02 - p.y, 0.) * .07) * inside(v));
      float y = mod(p.y - .53, .085) - .0425; colour = mix(colour, main2, inside(length(vec2(a.x - .095, y)) - .017) * step(p.y, .79)); colour = mix(colour, ink, line(p.x - .02, .002) * step(p.y, .77));
      vec2 w = vec2(abs(p.x - .235), p.y - .9); colour = mix(colour, main2, inside(min(length(w) - .02, max(abs(w.y - w.x * .15) - .016 + .1 * w.x, w.x - .085))));
    }
  } else if (skin == 87) { colour = mix(colour, main2, line(p.y + .225, .011) + line(p.y + .27, .011) + line(p.y + .315, .011)); if (dot(n.xz, p.xz) < 0. && p.y < -.28) colour = main2 * .4; }
  else if (skin == 88) {
    vec3 tape = vec3(.72, .76, .8) * (.85 + .15 * step(.5, fract((p.x + p.y + p.z) * 40.))); float up = a.x - .215, across = p.y - .665;
    float wide = max(line(up, .048), line(across, .048)), thin = max(line(up, .027), line(across, .027));
    colour = mix(mix(colour, main2, wide), tape, thin); shimmer = .3 * thin;
    if (p.z > 0.) { colour = mix(colour, vec3(.105, .2, .38), inside(a.x - max(p.y - .86, 0.) * .42)); colour = mix(colour, ink, line(p.x, .005) * step(p.y, .86)); }
  } else if (skin == 89) {
    if (p.z > 0.) {
      float v = a.x - (p.y - .93) * .72; colour = mix(colour, colour * .55, line(v - .016, .017)); colour = mix(colour, main2, inside(v));
      vec2 k = abs(vec2(p.x - .19, p.y - .83)); colour = mix(colour, colour * .55, line(max(k.x - .068, k.y - .06), .003)); colour = mix(colour, colour * .55, line(p.y - .872, .003) * step(k.x, .068));
      colour = mix(colour, vec3(.7, .03, .04), inside(min(max(abs(p.x - .19) - .024, abs(p.y - .825) - .008), max(abs(p.x - .19) - .008, abs(p.y - .825) - .024))));
    }
  } else if (skin == 90 || skin == 91) {
    vec2 q = vec2(turnY.x * .4, p.y); colour *= .86 + .2 * sin((q.x + q.y) * 330.) * sin((q.x - q.y) * 330.); vec2 f = abs(fract(q * 8.) - .5); colour = mix(colour, main2, .5 * line(min(f.x, f.y) * .12, .001)); 
    if (skin == 91) { vec2 e = vec2(p.x * .8, p.y + .2); float patchy = length(e) * .6 - .05; colour = mix(colour, vec3(.13, .055, .02), inside(patchy) * step(p.z, 0.)); colour = mix(colour, vec3(.5, .3, .12), line(patchy + .008, .0015) * step(p.z, 0.)); }
    else if (p.z > 0.) {
      float v = a.x - (p.y - .6) * .42; colour = mix(colour, colour * .55, line(v - .052, .004)); vec3 vest = main2 * (.9 + .1 * sin(p.y * 260.)); float w = a.x - (p.y - .86) * .55;
      vest = mix(vest, vest * .5, line(w - .008, .005)); vest = mix(vest, snow, inside(w)); vest = mix(vest, gold, inside(length(vec2(p.x, mod(p.y - .62, .075) - .0375)) - .012) * step(p.y, .84)); colour = mix(colour, vest, inside(v));
      vec2 k = vec2(p.x - .23, p.y - .9 - .2 * (p.x - .2)); colour = mix(colour, snow, inside(max(abs(k.x) - .042, abs(k.y) - .013)));
    }
  } else if (skin == 92 || skin == 93) {
    vec2 q = vec2(turnY.x * .4, p.y) * 9.; vec2 f = abs(fract(q) - .5); vec3 check = main1 * (.62 + .38 * step(.22, f.x)) * (.62 + .38 * step(.22, f.y)); check = mix(check, snow, .75 * (line((f.x - .36) * .1, .0004) + line((f.y - .36) * .1, .0004))); colour = check;
    if (skin == 92) {
      vec3 denim = main2 * (.9 + .1 * sin((p.x + p.y) * 300.)); float bib = max(a.x - .185, p.y - .92), strap = max(abs(a.x - .165 + max(p.y - .9, 0.) * .12) - .034, .6 - p.y), low = p.y - .665;
      float cloth = min(min(p.z > 0. ? bib : 1., strap), low); colour = mix(colour, denim, inside(cloth)); colour = mix(colour, vec3(.8, .45, .1), line(cloth + .011, .0018));
      if (p.z > 0.) { vec2 k = abs(vec2(p.x, p.y - .8)); colour = mix(colour, main2 * .55, line(max(k.x - .085, k.y - .06), .0035)); colour = mix(colour, gold, inside(length(vec2(a.x - .16, p.y - .895)) - .021)); }
    }
  } else if (skin == 94 || skin == 95) {
    colour = mix(snow, main1, step(.55, fract(p.y * 13.)));
    if (skin == 94) {
      float bib = p.z > 0. ? max(a.x - .2 - .3 * max(.72 - p.y, 0.) - 1.4 * max(.7 - p.y, 0.), p.y - .95) : 1.; float over = min(min(bib, p.z > 0. ? max(abs(a.x - .155) - .02, .9 - p.y) : 1.), abs(p.y - .69) - .02);
      vec3 canvas = main2 * (.93 + .07 * sin(p.x * 260.) * sin(p.y * 260.)); vec2 q = p.xy * 8.5, c = floor(q), o = noise2(c), f = q - c - .3 - .4 * o; float t = atan(f.y, f.x), blob = length(f) - (.12 + .16 * o.x) * (.85 + .15 * sin(t * 5. + o.y * 9.));
      vec3 paint = o.y < .25 ? vec3(.75, .03, .05) : o.y < .5 ? vec3(.02, .22, .7) : o.y < .75 ? vec3(.9, .5, .02) : vec3(.05, .45, .25); canvas = mix(canvas, paint, inside(blob * .08) * step(.42, o.x));
      canvas = mix(canvas, main2 * .5, line(p.y - .5, .004) * step(a.x, .17) + line(p.x, .003) * step(p.y, .5) * step(.38, p.y)); colour = mix(colour, canvas, inside(over)); colour = mix(colour, main2 * .5, line(over + .008, .002));
    }
  } else if (skin == 96) {
    if (p.z > 0.) {
      float open = a.x - .05 - max(p.y - .7, 0.) * .2; vec2 k = abs(vec2(a.x - .215, p.y - .87)), j = abs(vec2(a.x - .235, p.y - .66)); float pocket = min(max(k.x - .072, k.y - .058), max(j.x - .09, j.y - .075));
      colour = mix(colour, colour * 1.18, inside(pocket)); colour = mix(colour, colour * .45, line(pocket, .0035) + (line(p.y - .895, .003) * step(k.x, .072) + line(p.y - .695, .003) * step(j.x, .09)));
      colour = mix(colour, gold, inside(length(vec2(a.x - .215, p.y - .88)) - .01) + inside(length(vec2(a.x - .235, p.y - .68)) - .01)); colour = mix(colour, colour * .45, line(open - .008, .009)); colour = mix(colour, main2, inside(open));
    }
  } else if (skin == 103) {
    // A leather vest with a fringe over a shirt, and a star on the chest.
    float open = p.z > 0. ? a.x - .1 - max(p.y - .72, 0.) * .2 : 1., hem = .585 - p.y; vec3 hide = main1 * (.9 + .1 * sin(p.x * 60. + 3. * sin(p.y * 40.)) * sin(p.z * 50.)); float strand = step(.28, abs(fract(turnY.x * 13.) - .5));
    hide = mix(hide, main1 * .5, line(open - .018, .003) + line(p.y - .605, .004)); vec3 shirt2 = main2; if (p.z > 0.) { shirt2 = mix(shirt2, main2 * .6, line(p.x - .022, .002)); shirt2 = mix(shirt2, snow, inside(length(vec2(p.x, mod(p.y, .09) - .045)) - .012)); }
    hide = mix(hide, main1 * .32, step(0., hem) * (1. - strand)); colour = mix(hide, shirt2, inside(open));
    if (p.z > 0.) { vec2 q = vec2(p.x - .24, p.y - .88); float t = atan(q.x, q.y), k = abs(fract(t / 1.2566 + .5) - .5) * 1.2566; colour = mix(colour, gold * 1.1, inside(length(q) * (cos(k) + 1.25 * sin(k)) - .056)); }
  } else if (skin == 104) {
    float strap = abs(a.x - .17 + max(p.y - .9, 0.) * .15) - .026; if (p.z < 0.) strap = abs(a.x - .02 - max(p.y - .72, 0.) * .4) - .026;
    if (p.z > 0.) { colour = mix(colour, main1 * .6, line(p.x - .024, .002)); colour = mix(colour, snow, inside(length(vec2(p.x, mod(p.y, .1) - .05)) - .0125)); }
    colour = mix(colour, main2, inside(min(strap, p.y - .6))); if (p.z > 0.) colour = mix(colour, vec3(.35, .2, .08), inside(length(vec2(a.x - .17, p.y - .585)) - .015));
  } else if (skin == 97) {
    vec2 q = vec2(p.x, p.y - .33); float r = length(q), t = atan(q.y, q.x); colour *= .75 + .25 * sin(r * 520.); colour += .16 * pow(abs(cos(t * 2. + .6)), 14.) * step(.09, r); colour = mix(colour, main2, inside(r - .088)); colour = mix(colour, snow, line(r - .062, .0025) + inside(max(abs(q.x) - .035, abs(q.y - .035) - .006))); colour = mix(colour, ink, inside(r - .014)); gloss = .6; shimmer = .2;
  } else if (skin == 98) {
    // Lines of code, each indented and coloured.
    float up = p.y - .045, row = floor(up / .026), y = fract(up / .026), start = -.165 + .035 * mod(row * 2., 3.), o = noise2(vec2(row, 3.)).x, o2 = noise2(vec2(row, 8.)).y, end = start + .07 + .2 * o, gap = start + .05 + .05 * o2;
    vec3 word = p.x < gap ? vec3(.9, .25, .5) : main2; colour = vec3(.008, .012, .03); float on = step(.3, y) * step(y, .72) * step(start, p.x) * step(p.x, min(end, .17)) * step(.006, abs(p.x - gap)) * step(0., row) * step(row, 9.);
    colour = mix(colour, word, on); lamp = 1.;
  } else if (skin == 100) {
    colour = snow; float y = p.y - .16; float row = fract(y / .045); colour = mix(colour, vec3(.35, .4, .5), step(.42, row) * step(row, .58) * step(abs(p.x + .02 * step(.5, fract(floor(y / .045) * .5))), .105) * step(y, .2) * step(0., y));
    float beat = .43 + .028 * exp(-pow(p.x * 42., 2.)) * sign(p.x + .004) + .006 * sin(p.x * 60.); colour = mix(colour, vec3(.8, .03, .06), line(p.y - beat, .003) * step(abs(p.x), .12)); colour = mix(colour, main2, inside(max(abs(p.x) - .06, abs(p.y - .482) - .009)));
  } else if (skin == 101) {
    vec2 q = vec2(p.x - .2, p.y - .35), f = abs(fract(q * 22.) - .5); colour = mix(colour, main2, .22 * step(.44, max(f.x, f.y))); float roof = abs(q.x) * .75 + q.y - .13, walls = max(abs(q.x) - .11, abs(q.y + .045) - .075), house = min(max(roof, .03 - q.y), walls);
    float door = max(abs(q.x + .03) - .022, abs(q.y + .085) - .035), pane = max(abs(q.x - .055) - .022, abs(q.y + .04) - .02); colour = mix(colour, main2, max(max(line(house, .0035), line(door, .003)), max(line(pane, .003), line(q.y + .165, .002) * step(abs(q.x), .13)))); 
  } else if (skin == 102) {
    colour *= .86 + .14 * sin(p.y * 70. + 3. * sin(p.x * 30.)); vec2 q = vec2(p.x + .02, p.y - .33); float t = atan(q.y, q.x) + 3.14159, k = floor(t / .785), m2 = (k + .5) * .785 - 3.14159; vec2 f = q - vec2(cos(m2) * .15, sin(m2) * .105);
    vec3 c = k < 1. ? vec3(.02, .2, .7) : k < 2. ? vec3(.3, .05, .5) : k < 3. ? main1 : k < 4. ? vec3(.75, .03, .05) : k < 5. ? vec3(.95, .3, .02) : k < 6. ? vec3(.95, .65, .03) : k < 7. ? vec3(.05, .5, .15) : vec3(.05, .55, .6); float wet = inside(length(f) - .036 - .004 * sin(atan(f.y, f.x) * 4.)); colour = mix(colour, c, wet); gloss = mix(.1, .7, wet);
  }
  ${lighting}
  lit = mix(lit, colour * 1.15 + .25 * colour * edge, lamp);
  gl_FragColor = vec4(pow(lit / (1. + max(lit - .75, 0.) * .5) + shimmer * pow(edge, 2.5) * .5, vec3(1. / 2.2)) * alpha, alpha);
}`;
