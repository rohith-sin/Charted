// GLSL for the landing screen's Earth (EarthScene.tsx). One full-screen triangle; the fragment
// shader ray-casts an orthographic sphere and lights it like a photograph from orbit:
// NASA Blue Marble surface, a darker natural ocean with a soft sun glint, clouds, a day-night
// terminator, city lights on the night side and a thin atmospheric rim. Around it, procedural
// stars on pure black (#000): mostly faint pin-points, a rare few brighter ones that twinkle.

export const VERTEX = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

export const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;        // canvas size, device px
uniform float uDpr;       // device px per CSS px
uniform vec2 uCenter;     // Earth centre, device px (origin bottom-left)
uniform float uRadius;    // Earth radius, device px
uniform float uTime;      // seconds (stars twinkle, clouds drift)
uniform float uLng;       // longitude facing the viewer, radians
uniform float uLat;       // latitude facing the viewer, radians
uniform vec3 uSun;        // direction to the sun, view space (z towards the viewer)
uniform float uEarth;     // 0..1 fade-in once the surface texture has loaded
uniform float uTwinkle;   // 0 under reduced motion
uniform sampler2D uDay;
uniform sampler2D uClouds;
uniform sampler2D uNight;

const float PI = 3.14159265359;

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }

// Equirectangular sample without a seam at the antimeridian: take the u-derivative from
// whichever of u or u+0.5 is continuous at this pixel.
vec4 sampleEq(sampler2D tex, vec2 uv) {
  vec2 alt = vec2(fract(uv.x + 0.5), uv.y);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  vec2 dxa = dFdx(alt), dya = dFdy(alt);
  if (abs(dxa.x) < abs(dx.x)) dx.x = dxa.x;
  if (abs(dya.x) < abs(dy.x)) dy.x = dya.x;
  return textureGrad(tex, uv, dx, dy);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 hash32(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}

// Stars on a 9 CSS-px grid; each cell may hold one. Brightness follows a steep power law, so
// nearly all are faint and only about 1 in 300 is bright enough to glow and twinkle.
vec3 stars(vec2 px) {
  const float CELL = 9.0;
  vec2 cell = floor(px / CELL);
  vec3 sum = vec3(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 id = cell + vec2(x, y);
      vec3 h = hash32(id);
      if (h.z > 0.2) continue;
      float r = hash12(id + 17.0);
      float b = pow(r, 10.0) * 1.5 + 0.018 + 0.05 * h.x * h.x * h.y;
      vec2 pos = (id + 0.15 + 0.7 * h.xy) * CELL;
      float d = length(px - pos);
      float bright = smoothstep(0.55, 1.0, r);
      float tw = 1.0 - uTwinkle * bright * 0.45 * (0.5 + 0.5 * sin(uTime * (0.6 + 1.7 * h.x) + 6.28 * h.y));
      float core = exp(-d * d / (0.22 + 0.9 * bright)) * b;
      float halo = bright * bright * 0.10 * exp(-d / 2.6) * b;
      vec3 tint = mix(vec3(1.0, 0.86, 0.72), vec3(0.78, 0.86, 1.0), h.y);
      sum += (core + halo) * tw * mix(vec3(1.0), tint, 0.5 * bright + 0.25);
    }
  }
  return sum;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 q = (frag - uCenter) / uRadius;
  float r = length(q);
  float px = 1.0 / uRadius;  // one device pixel, in Earth radii

  // Space: pure black plus stars.
  vec3 col = stars(frag / uDpr);

  // Atmosphere: a thin, soft rim just outside the limb, brightest on the sunlit side.
  vec2 dir = r > 0.0 ? q / r : vec2(0.0);
  // The night side keeps a black limb: only the sunlit edge has an atmosphere you can see.
  float sunSide = smoothstep(-0.2, 0.75, dot(dir, normalize(uSun.xy + 1e-4)));
  float rim = exp(-max(r - 1.0, 0.0) / 0.012) * step(1.0, r);
  vec3 sky = vec3(0.32, 0.55, 1.0);
  col += sky * rim * 0.32 * sunSide * uEarth;

  if (r < 1.0 + px) {
    // Sphere normal in view space, then rotate into Earth coordinates (y = north).
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r)));
    float cl = cos(-uLat), sl = sin(-uLat);
    vec3 a = vec3(n.x, n.y * cl - n.z * sl, n.y * sl + n.z * cl);
    float co = cos(uLng), so = sin(uLng);
    vec3 d = vec3(co * a.x + so * a.z, a.y, -so * a.x + co * a.z);
    float lat = asin(clamp(d.y, -1.0, 1.0));
    float lng = atan(d.x, d.z);
    vec2 uv = vec2(lng / (2.0 * PI) + 0.5, 0.5 - lat / PI);

    vec3 c = sampleEq(uDay, uv).rgb;
    vec3 albedo = toLinear(c);
    // The source ocean is a saturated navy; real ocean from orbit is a deep, darker blue.
    float ocean = smoothstep(0.07, 0.16, c.b - c.r) * (1.0 - smoothstep(0.14, 0.26, c.g));
    albedo = mix(albedo, vec3(0.0045, 0.016, 0.048), ocean * 0.85);

    float cloud = sampleEq(uClouds, uv + vec2(uTime * 0.0004, 0.0)).r;
    cloud = smoothstep(0.12, 0.95, cloud);

    float ndl = dot(n, uSun);
    float lambert = max(ndl, 0.0);
    float day = smoothstep(-0.06, 0.12, ndl);
    vec3 sunlight = vec3(1.0, 0.97, 0.92) * 2.4;

    vec3 surface = albedo * sunlight * lambert;
    // Sun glint on open water.
    vec3 h = normalize(uSun + vec3(0.0, 0.0, 1.0));
    float glint = pow(max(dot(n, h), 0.0), 90.0) * 0.55 + pow(max(dot(n, h), 0.0), 12.0) * 0.04;
    surface += vec3(1.0, 0.95, 0.85) * glint * ocean * day * (1.0 - cloud);

    vec3 clouds = vec3(0.86, 0.88, 0.9) * sunlight * (lambert * 0.95 + 0.02 * day);
    surface = mix(surface, clouds, cloud * 0.92);

    // City lights fade in past the terminator and are dimmed by cloud.
    vec3 lights = toLinear(sampleEq(uNight, uv).rgb);
    float lum = dot(lights, vec3(0.3, 0.5, 0.2));
    lights = vec3(1.0, 0.72, 0.42) * smoothstep(0.1, 0.5, lum) * 0.6;
    surface += lights * (1.0 - smoothstep(-0.18, 0.02, ndl)) * (1.0 - cloud * 0.85);

    // Haze thickens towards the limb on the day side.
    float fres = pow(1.0 - n.z, 3.0);
    surface = mix(surface, sky * sunlight * 0.35 * day, fres * 0.55 * day);
    surface += sky * fres * 0.06 * sunSide * day;

    // Filmic tone map, then back to sRGB.
    vec3 earth = surface / (surface + vec3(0.72));
    earth = pow(earth * 1.32, vec3(1.0 / 2.2));

    float edge = 1.0 - smoothstep(1.0 - px * 1.5, 1.0 + px * 0.5, r);
    col = mix(col, earth, edge * uEarth);
  }

  outColor = vec4(col, 1.0);
}
`
