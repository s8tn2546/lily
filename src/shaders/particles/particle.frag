precision highp float;

uniform float uSettle;
uniform float uTime;

varying vec3 vColor;
varying float vAlpha;
varying float vFeature;
varying float vSeed;

void main() {
  if (vAlpha <= 0.005) {
    discard;
  }

  vec2 uv = gl_PointCoord - vec2(0.5);
  float dist = length(uv) * 2.0;
  if (dist > 1.0) {
    discard;
  }

  // Soft glowing botanical light particle: tight luminous core + gentle radial halo
  float core = exp(-dist * dist * 5.2);
  float halo = smoothstep(1.0, 0.1, dist) * 0.28;
  float intensity = core * 0.72 + halo;

  // Subtle living shimmer on highlights, veins, and pollen
  float shimmer = 1.0 + 0.1 * sin(uTime * 2.1 + vSeed * 25.0) * (0.25 + 0.75 * vFeature) * uSettle;

  // Restrained alpha prevents additive blow-out so pink/green/gold hues stay rich
  float alpha = vAlpha * intensity * (0.42 + 0.14 * vFeature);
  vec3 finalColor = vColor * shimmer * (0.88 + 0.24 * core);

  gl_FragColor = vec4(finalColor, alpha);
}
