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
  float shimmer = 0.;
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
  else if (skin == 28) { colour *= .86 + .14 * sin(p.x * 170.) * sin(p.y * 150. + 2.) * sin(p.z * 160.); shimmer = .12; }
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
  } else if (skin == 50) { colour = mix(colour, main2, step(p.y, -.355)); colour *= .95 + .05 * sin((p.x + p.y) * 210.); }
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
    vec2 q = vec2(atan(p.x - .05, p.z) * 1.9, (p.y + .12) * 26.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5;
    colour = mix(colour, snow, .55 * smoothstep(.02, .14, p.y + .02 * sin(p.x * 40.))); colour = mix(colour, vec3(.03, .012, .01), inside((length(f) - .38) * .05) * step(p.y, -.005));
    colour = mix(colour, main2, step(.045, p.y) * step(p.y, .125) * step(0., p.z)); gloss = .5; shimmer = .12;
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
  else colour *= .95 + .05 * sin(p.x * 230.) * sin(p.y * 230.) * sin(p.z * 230.);
  ${lighting}
  gl_FragColor = vec4(pow(lit / (1. + max(lit - .75, 0.) * .5) + shimmer * pow(edge, 2.5) * .5, vec3(1. / 2.2)) * alpha, alpha);
}`;
