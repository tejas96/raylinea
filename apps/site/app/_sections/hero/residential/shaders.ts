export const cornersShader = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0., 1.); }`;

const common = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform vec2 view, origin, size, sun, namePlace, nameSize;
uniform float scale, sunRadius, sunPower, low, daylight, rays, nameShown, time;
uniform sampler2D skyMask, nameArt;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) {
  float part = .5, sum = 0.;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; part *= .5; }
  return sum;
}
vec2 onPicture(vec2 point) { return (point - origin) / (scale * size); }
float skyAt(vec2 point) {
  vec2 q = onPicture(point);
  return q.y <= 0. || q.x < 0. || q.x > 1. ? 1. : texture(skyMask, clamp(q, 0., 1.)).r;
}
float nameAt(vec2 point, float blur) {
  vec2 q = (point - namePlace) / nameSize;
  return q.x < -.05 || q.x > 1.05 || q.y < -.2 || q.y > 1.2 ? 0. : textureLod(nameArt, q, blur).a;
}
`;

/** Light shafts in a small picture. Leaves, the house and the letters of the name block them. */
export const raysShader = `${common}
uniform vec2 raySize;
out vec4 color;
void main() {
  vec2 point = vec2(gl_FragCoord.x / raySize.x, 1. - gl_FragCoord.y / raySize.y) * view;
  vec2 toSun = sun - point;
  float away = length(toSun), jitter = hash(gl_FragCoord.xy + fract(time) * 17.), light = 0., weight = 0.;
  for (int i = 0; i < 36; i++) {
    float f = (float(i) + jitter) / 36.;
    vec2 q = point + toSun * f;
    float k = 1. - .55 * (1. - f);
    light += skyAt(q) * (1. - .92 * nameShown * nameAt(q, 1.)) * k;
    weight += k;
  }
  light /= weight;
  vec2 way = toSun / max(away, 1.);
  float beam = .55 + .75 * noise(way * 3.1 + vec2(time * .05, 9.)) * noise(way * 7. + vec2(3., -time * .04)) * 1.6
    + .12 * noise(way * 24. + time * .06);
  float fall = .85 * exp(-away / (sunRadius * 4. + 40.)) + .30 * exp(-away / (sunRadius * 11. + 150.));
  color = vec4(light * light * beam * fall * sunPower);
}`;

export const sceneShader = `${common}
uniform vec2 glowAt, shore, rippleAt;
uniform float exposure, dotShape, dotShown, reveal, hour, glow, between, density, panels, ripple, before, after;
uniform vec4 roofBox;
uniform vec3 above;
uniform sampler2DArray dayPictures, panelPictures;
uniform sampler2D panelMask, rayLight;
out vec4 color;

vec3 withClouds(vec3 c, vec2 point, vec2 q, float sky) {
  vec2 p = vec2(point.x / view.y * 2.35 + hour * .62 + time * .006, q.y * 7.5 / (1. + q.y * 1.2) + hour * .05);
  float n = clouds(p + clouds(p * 1.7 + hour * .12) * .7);
  float cover = smoothstep(.50, .80, n) * smoothstep(.72, .35, q.y);
  float near = exp(-length(point - sun) / (view.x * .28));
  vec3 night = mix(vec3(.15, .19, .28), vec3(1., .62, .42), near * sunPower * .9);
  vec3 day = mix(vec3(1.), vec3(1., .80, .62), low * .7);
  return mix(c, mix(night, day, daylight), cover * sky * mix(.55, .72, daylight) * step(0., q.y));
}

void main() {
  vec2 point = vec2(gl_FragCoord.x, -gl_FragCoord.y) / density + vec2(0., view.y);
  vec2 q = onPicture(point);
  float water = smoothstep(0., .012, q.y - (shore.x + shore.y * q.x));
  vec2 bend = vec2(0.);
  float ring = 0.;
  if (water > 0.) {
    vec2 r = (point - rippleAt) * vec2(1., 3.4);
    float d = length(r);
    ring = ripple * sin(d * .17 - time * 4.2) * exp(-d / 190.) * smoothstep(8., 40., d);
    bend.y += ring * .0065;
    bend.x += .0012 * sin(q.y * 190. + time * 1.3) * water;
    bend.y += .0009 * sin(q.y * 260. - time * 1.7 + q.x * 30.) * water;
  }
  // Hot air moves around the sun.
  vec2 fromSun = point - sun;
  float hot = exp(-dot(fromSun, fromSun) / (sunRadius * sunRadius * 22.));
  bend += hot * sunPower * (.0006 + .0016 * low) * vec2(sin(point.y * .33 - time * 5.), sin(point.x * .27 + time * 4.));

  vec2 u = clamp(q + bend, vec2(.001), vec2(.999));
  vec3 c = mix(texture(dayPictures, vec3(u, before)).rgb, texture(dayPictures, vec3(u, after)).rgb, between);
  vec2 onRoof = (u * size - roofBox.xy) / (roofBox.zw - roofBox.xy);
  if (panels > 0. && onRoof.x > 0. && onRoof.x < 1. && onRoof.y > 0. && onRoof.y < 1.) {
    vec3 built = mix(texture(panelPictures, vec3(onRoof, before)).rgb, texture(panelPictures, vec3(onRoof, after)).rgb, between);
    c = mix(c, built, texture(panelMask, onRoof).a);
  }
  float sky = skyAt(point + bend * scale * size);
  c = withClouds(c, point, q, sky);

  // The top of the picture goes over into one plain color.
  float m = q.y / .30;
  float plain = m < 0. ? 1. : m < .25 ? mix(1., .94, m / .25) : m < 1. ? mix(.94, 0., (m - .25) / .75) : 0.;
  c = mix(c, above, plain);
  c *= mix(vec3(exposure), vec3(1.), exposure);

  vec2 sd = point - sun;
  sd.x += sin(sd.y * .42 - time * 3.2) * low * 1.1;
  sd.y *= 1. + .10 * low;
  float r = length(sd);
  vec2 angle = sd / max(r, .5);
  vec3 core = mix(vec3(1., .985, .93), vec3(1., .93, .72), low);
  vec3 halo = mix(vec3(1., .80, .42), vec3(1., .42, .10), low);
  float boil = (noise(angle * 2.2 + vec2(time * .5, 3.)) + noise(angle * 5. + vec2(9., -time * .7)) - 1.) * sunRadius * .06;
  float disc = smoothstep(sunRadius * 1.16 + boil, sunRadius * mix(.70, .90, low) + boil, r);
  float close = exp(-max(r - sunRadius, 0.) / (sunRadius * .62));
  float wide = exp(-r / (sunRadius * 3.6));
  float star = .7 * pow(noise(angle * 4. + vec2(time * .07, 2.)), 2.) * exp(-r / (sunRadius * 2.8))
    + .5 * pow(noise(angle * 13. - time * .05), 3.) * exp(-r / (sunRadius * 4.));
  float ray = texture(rayLight, gl_FragCoord.xy / (view * density)).r;
  vec3 light = halo * (close * 1.9 + wide * .55 + star * .6 * rays) * mix(.12, 1., sky)
    + rays * halo * ray * mix(.95, .5, daylight) * mix(1., 1.2, low);
  light *= sunPower;
  // Light bleeds over leaves and the roof edge close to the sun.
  c = 1. - (1. - min(c, 1.)) * exp(-light * mix(1.5, 1.1, daylight));
  float tint = (close * .95 + wide * .55 + star * .35 * rays) * sunPower * daylight * mix(.25, 1., sky);
  c *= mix(vec3(1.), mix(vec3(1., .86, .60), vec3(1., .70, .46), low), clamp(tint, 0., 1.));
  float rim = pow(clamp(r / sunRadius, 0., 1.), 6.) * (.10 + .40 * low);
  vec3 face = mix(core, mix(core, halo, .75), rim);
  c = mix(c, face * mix(1., 1.06, 1. - low), disc * sky * clamp(sunPower * 1.6, 0., 1.));
  // Warm light stays behind the hills while the sun is down.
  float warm = exp(-pow(length((point - glowAt) * vec2(1., 1.9)) / (view.x * .20), 1.3));
  c = mix(c, vec3(1., .56, .22), clamp(glow * .80, 0., .8) * warm * mix(.12, 1., sky) * (1. - water));
  vec2 axis = view * .5 - sun;
  for (int i = 0; i < 3; i++) {
    float k = float(i), ghost = 16. + 22. * k;
    float d = length(point - sun - axis * (1.25 + .42 * k));
    c += rays * sunPower * (1. - daylight * .75) * .016 * smoothstep(ghost, ghost * .82, d) * vec3(1., .7 - .12 * k, .35 + .2 * k);
  }
  if (water > 0.) {
    float depth = q.y - shore.x + .07;
    float path = exp(-pow((q.x - onPicture(sun).x) / (.010 + .10 * depth), 2.));
    float glitter = noise(vec2(q.x * 150., q.y * 430. - time * 2.2)) * noise(vec2(q.x * 70. + time * .7, q.y * 240.));
    float bright = dot(c, vec3(.3, .6, .1));
    c += halo * path * (smoothstep(.22, .55, glitter) * 1.1 + .10) * water * smoothstep(.05, .45, bright) * sunPower * (.35 + .65 * low);
    c += ring * .10 * water;
  }
  // The sun becomes the dot of the logo. Then the line draws itself and the name follows.
  if (dotShown > 0.) {
    float edge = smoothstep(sunRadius + .9, sunRadius - .9, length(point - sun));
    vec3 paint = mix(face, vec3(1., .4235, .0118), smoothstep(.15, .95, dotShape));
    c = mix(c, paint, edge * dotShown * smoothstep(0., .25, dotShape));
  }
  if (nameShown > 0.) {
    vec2 n = (point - namePlace) / nameSize;
    bool sign = n.x < .36;
    float k = smoothstep(n.x, n.x + (sign ? .012 : .10), reveal * 1.12);
    vec2 slide = vec2((1. - k) * nameSize.x * (sign ? 0. : .035), 0.);
    c = mix(c, vec3(1.), nameAt(point + slide, 0.) * k * nameShown);
  }
  // Fine grain hides the steps in a smooth sky.
  c += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) / 160.;
  color = vec4(clamp(c, 0., 1.), 1.);
}`;
