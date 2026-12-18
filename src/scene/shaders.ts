// Cohesive Golden-Hour / Midnight Nizami sky, layered FBM clouds, realistic mirror water, and stars shaders.

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform float uSunDisc;

varying vec3 vDir;

void main() {
  vec3 dir = normalize(vDir);
  float h = clamp(dir.y, 0.0, 1.0);

  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
  col = mix(col, uZenith, smoothstep(0.22, 0.85, h));

  // Warm atmospheric solar glow + soft solar/lunar disc
  float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
  col += uSunColor * pow(sunAmt, 9.0) * 0.26;
  col += uSunColor * pow(sunAmt, 240.0) * uSunDisc;

  // Soft horizon atmospheric scattering haze
  float band = pow(1.0 - h, 5.5);
  col = mix(col, uHorizon, band * 0.48);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const CLOUD_VERT = /* glsl */ `
varying vec3 vWorldPos;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const CLOUD_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform vec3 uSunDir;
uniform float uOpacity;

varying vec3 vWorldPos;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = rot * p * 2.04;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Radial fade toward sky edge so cloud layer blends gently into atmospheric horizon
  vec2 centered = vUv * 2.0 - 1.0;
  float edge = 1.0 - smoothstep(0.32, 0.96, length(centered));
  if (edge <= 0.001) discard;

  vec2 drift = vec2(uTime * 0.012, uTime * 0.005);
  vec2 p = vWorldPos.xz * 0.018 + drift;
  float base = fbm(p);
  float detail = fbm(p * 2.3 - drift * 1.4);
  float density = smoothstep(0.46, 0.78, base * 0.78 + detail * 0.28);

  // Fake self-shadowing offset toward sun direction for soft cumulus depth
  vec2 sunStep = normalize(uSunDir.xz + vec2(0.001)) * 0.14;
  float litSample = fbm(p + sunStep);
  float light = clamp(0.42 + (base - litSample) * 2.4 + (1.0 - density) * 0.25, 0.0, 1.0);

  vec3 col = mix(uCloudShade, uCloudLit, light);
  float alpha = density * edge * uOpacity;
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(col, alpha);
}
`;

export const WATER_VERT = /* glsl */ `
uniform float uTime;
varying vec3 vWorldPos;
varying float vElev;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float w1 = sin(wp.x * 0.55 + uTime * 0.65) * cos(wp.z * 0.48 + uTime * 0.5);
  float w2 = sin((wp.x * 0.35 - wp.z * 0.52) * 1.35 + uTime * 0.9) * 0.45;
  float elev = (w1 + w2) * 0.014;
  wp.y += elev;

  vWorldPos = wp.xyz;
  vElev = elev;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const WATER_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSky;
uniform vec3 uZenith;
uniform vec3 uSunColor;
uniform vec3 uSunDir;
uniform vec2 uLakeCenter;
uniform float uIsLake;
uniform sampler2D uNormalMap;
uniform sampler2D uDetailMap;

varying vec3 vWorldPos;
varying float vElev;

void main() {
  float t = uTime;
  // Two non-aligned rotated scales eliminate visible tiling & zebra striping
  vec2 p = vWorldPos.xz;
  mat2 r1 = mat2(0.86, 0.51, -0.51, 0.86);
  mat2 r2 = mat2(-0.42, 0.91, -0.91, -0.42);
  vec2 uv1 = (r1 * p) * 0.055 + vec2(t * 0.012, t * 0.008);
  vec2 uv2 = (r2 * p) * 0.115 + vec2(-t * 0.016, t * 0.011);
  vec2 uv3 = p * 0.24 + vec2(t * 0.009, -t * 0.014);

  vec3 n1 = texture2D(uNormalMap, uv1).xyz * 2.0 - 1.0;
  vec3 n2 = texture2D(uNormalMap, uv2).xyz * 2.0 - 1.0;
  vec3 n3 = texture2D(uNormalMap, uv3).xyz * 2.0 - 1.0;
  vec3 normal = normalize(vec3(
    (n1.x * 0.5 + n2.x * 0.35 + n3.x * 0.22) * 0.38,
    1.0,
    (n1.y * 0.5 + n2.y * 0.35 + n3.y * 0.22) * 0.38
  ));

  float detail = texture2D(uDetailMap, uv2 * 1.1).r;
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  float ndv = max(dot(normal, viewDir), 0.0);
  // Schlick Fresnel calibrated for calm natural lakes
  float fresnel = clamp(0.05 + 0.72 * pow(1.0 - ndv, 3.8), 0.0, 0.85);

  // Analytic sky dome reflection mirroring real zenith -> horizon gradient + sun glow
  vec3 reflDir = reflect(-viewDir, normal);
  float rh = clamp(reflDir.y, 0.0, 1.0);
  vec3 skyRefl = mix(uSky, uZenith, smoothstep(0.02, 0.65, rh));
  float reflSun = max(dot(reflDir, normalize(uSunDir)), 0.0);
  skyRefl += uSunColor * pow(reflSun, 12.0) * 0.22;

  vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
  float specTight = pow(max(dot(normal, halfVec), 0.0), 340.0);
  float specSoft = pow(max(dot(normal, halfVec), 0.0), 42.0);

  // Soft natural depth transition around Gibraltar Rock island inside Hussain Sagar
  float dIsland = length(p - uLakeCenter);
  float shallow = uIsLake * smoothstep(4.2, 2.05, dIsland);
  float foam = uIsLake * smoothstep(2.42, 1.95, dIsland) * (0.1 + 0.08 * detail);

  vec3 body = mix(uDeep, uShallow, clamp(0.16 + shallow * 0.45 + detail * 0.12 + vElev * 4.0, 0.0, 1.0));
  vec3 col = mix(body, skyRefl, fresnel);
  col += uSunColor * specSoft * 0.12;
  col += uSunColor * specTight * 0.92;
  col += mix(uSky, vec3(1.0, 0.98, 0.95), 0.5) * foam;

  gl_FragColor = vec4(col, 0.95);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const STARS_VERT = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
attribute float aSize;
attribute float aPhase;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vAlpha = uOpacity * (0.55 + 0.45 * sin(uTime * 1.2 + aPhase * 6.283));
  gl_PointSize = aSize * uPixelRatio * (88.0 / max(-mv.z, 1.0));
  gl_Position = projectionMatrix * mv;
}
`;

export const STARS_FRAG = /* glsl */ `
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float g = pow(1.0 - d * 2.0, 2.4);
  gl_FragColor = vec4(vec3(0.98, 0.94, 0.86), g * vAlpha);
}
`;
