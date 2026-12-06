export const earthVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const earthFrag = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform vec3 uSun;
uniform float uReveal;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 sun = normalize(uSun);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 day = texture2D(uDay, vUv).rgb;
  vec3 night = texture2D(uNight, vUv).rgb;

  float luma = dot(day, vec3(0.299, 0.587, 0.114));
  day = mix(vec3(luma), day, 0.8);
  day *= vec3(1.06, 1.0, 0.92);

  float ndl = dot(n, sun);
  float dayF = smoothstep(-0.05, 0.16, ndl);
  float twilight = smoothstep(0.02, 0.18, dayF) * (1.0 - smoothstep(0.18, 0.42, dayF));
  float lit = clamp(ndl, 0.0, 1.0);

  float ocean = smoothstep(0.03, 0.2, day.b - max(day.r, day.g * 0.9));
  vec3 halfDir = normalize(sun + viewDir);
  float spec = pow(max(dot(n, halfDir), 0.0), 64.0) * ocean * dayF;

  vec3 nightCol = night * vec3(1.25, 0.9, 0.62) * 4.2;
  vec3 dayCol = day * (0.16 + 0.84 * lit);
  vec3 col = mix(nightCol, dayCol, dayF);
  col += twilight * vec3(0.1, 0.045, 0.015);
  col += spec * vec3(0.9, 0.92, 0.86) * 0.7;

  float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 2.5);
  col *= 1.0 - fres * 0.38;
  col = mix(vec3(0.02, 0.018, 0.016), col, clamp(uReveal, 0.0, 1.0));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export const atmoVert = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorldPos;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const atmoFrag = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorldPos;
uniform vec3 uSun;
uniform float uPower;
uniform float uIntensity;
uniform float uReveal;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float fres = pow(1.0 - abs(dot(n, viewDir)), uPower);
  float sun = clamp(dot(n, normalize(uSun)) * 0.5 + 0.5, 0.0, 1.0);
  vec3 warm = vec3(0.98, 0.74, 0.42);
  vec3 cool = vec3(0.36, 0.55, 0.72);
  vec3 col = mix(cool, warm, sun) * fres * uIntensity * uReveal;
  gl_FragColor = vec4(col, 1.0);
}
`

export const flagVert = /* glsl */ `
uniform float uTime;
uniform float uPhase;
uniform float uSettle;
uniform float uAmp;
uniform float uHover;
uniform float uReduced;
uniform float uWidth;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  float along = smoothstep(0.0, 1.0, uSettle * 1.65 - uPhase * 0.65);
  float free = smoothstep(0.02, 0.8, 1.0 - uv.y);
  float t = mix(uTime * 1.15 + uPhase * 6.2831853, uPhase * 3.2, step(0.5, uReduced));

  float s1 = sin(uv.x * 3.15 + t);
  float c1 = cos(uv.x * 3.15 + t);
  float s2 = sin(uv.x * 7.5 - t * 1.35 + uPhase * 4.0);
  float c2 = cos(uv.x * 7.5 - t * 1.35 + uPhase * 4.0);

  float amp1 = 0.09 * uAmp * along;
  float amp2 = 0.034 * uAmp * along;
  float zDisp = (s1 * amp1 + s2 * amp2) * free;

  vec3 p = position;
  p.z += zDisp;
  p.x += sin(t * 0.55 + uv.y * 2.2) * 0.036 * free * uAmp * along;
  p.y -= sin(uv.x * 3.14159265) * 0.038 * free * along;
  p.y += (1.0 - along) * 0.24 * free;
  p.y += uHover * 0.03;

  float dzdx = (c1 * 3.15 * amp1 + c2 * 7.5 * amp2) * free / max(uWidth, 0.001);
  vec3 nLocal = normalize(vec3(-dzdx, -0.14 * free, 1.0));

  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorldPos = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * nLocal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

export const flagFrag = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uLightA;
uniform vec3 uLightB;
uniform float uHover;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;

void main() {
  vec3 n = normalize(vNormalW);
  if (!gl_FrontFacing) n = -n;

  vec3 tex = texture2D(uMap, vUv).rgb;
  float l1 = clamp(dot(n, normalize(uLightA)) * 0.65 + 0.35, 0.0, 1.0);
  float l2 = clamp(dot(n, normalize(uLightB)) * 0.5 + 0.5, 0.0, 1.0);
  float light = l1 * 0.84 + l2 * 0.26;
  vec3 col = tex * (0.2 + light);

  float hem = smoothstep(0.0, 0.1, vUv.y);
  float stitch = smoothstep(1.0, 0.9, vUv.y);
  col *= mix(0.72, 1.0, hem);
  col *= mix(0.62, 1.0, stitch);

  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float sheen = pow(1.0 - abs(dot(n, viewDir)), 2.4);
  col += sheen * vec3(0.08, 0.07, 0.05);

  col = mix(col, col * vec3(1.14, 1.04, 0.84) + vec3(0.03, 0.02, 0.0), uHover);
  if (!gl_FrontFacing) col *= vec3(0.58, 0.56, 0.52);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
