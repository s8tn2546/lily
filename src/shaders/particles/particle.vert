attribute vec3 aClosedPos;
attribute vec3 aInitialPos;
attribute vec3 aColor;
attribute vec3 aOffset;
attribute float aSeed;
attribute float aSize;
attribute vec4 aParam; // x: u (0..1), y: v (-1..1), z: partIndex, w: featureWeight

uniform float uTime;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uPartType; // 0: stem, 1: leaf, 2: petal, 3: stamen, 4: pistil
uniform float uAssemblyProgress; // 0: scattered, 1: bud/base assembled
uniform float uStageProgress;    // 0: closed/unformed, 1: open/formed
uniform float uSettle;           // 0..1 post-bloom breathing & glow
uniform float uOpacity;
uniform vec3 uReceptacle;

varying vec3 vColor;
varying float vAlpha;
varying float vFeature;
varying float vSeed;

vec3 slerpAroundReceptacle(vec3 closedWorld, vec3 openWorld, float t) {
  vec3 relC = closedWorld - uReceptacle;
  vec3 relO = openWorld - uReceptacle;
  float lenC = length(relC);
  float lenO = length(relO);
  vec3 dirC = lenC > 0.0001 ? relC / lenC : vec3(0.0, 1.0, 0.0);
  vec3 dirO = lenO > 0.0001 ? relO / lenO : vec3(0.0, 1.0, 0.0);
  float cosA = clamp(dot(dirC, dirO), -0.999, 0.999);
  float theta = acos(cosA);
  vec3 dir = theta > 0.002
    ? (sin((1.0 - t) * theta) * dirC + sin(t * theta) * dirO) / sin(theta)
    : normalize(mix(dirC, dirO, t));
  return uReceptacle + dir * mix(lenC, lenO, t);
}

void main() {
  float u = aParam.x;
  float partIdx = aParam.z;
  float feature = aParam.w;

  vec3 pos = position;
  float revealAlpha = 1.0;

  if (uPartType < 0.5) {
    // STEM: bottom-to-top growth sequence from scattered base particles
    float wave = smoothstep(u * 0.72, u * 0.72 + 0.28, uStageProgress);
    float swirlAngle = (1.0 - wave) * 2.4 + aSeed * 6.2831;
    float swirlRad = (1.0 - wave) * 0.14 * (1.0 - u * 0.5);
    vec3 assembled = mix(aClosedPos, position, smoothstep(0.0, 0.45, wave));
    pos = mix(aInitialPos, assembled, wave);
    pos.x += cos(swirlAngle) * swirlRad;
    pos.z += sin(swirlAngle) * swirlRad;
    revealAlpha = smoothstep(0.02, 0.35, wave);
  } else if (uPartType < 1.5) {
    // LEAVES: emerge folded from stem, then unfurl outward
    float localP = clamp((uStageProgress - partIdx * 0.065) / 0.74, 0.0, 1.0);
    float appear = smoothstep(0.0, 0.32, localP);
    float unfold = smoothstep(0.18 + u * 0.18, 0.95, localP);
    vec3 budLeaf = mix(aInitialPos, aClosedPos, appear);
    pos = mix(budLeaf, position, unfold);
    revealAlpha = smoothstep(0.02, 0.28, appear);
  } else if (uPartType < 2.5) {
    // PETALS: assemble into tight bud (uAssemblyProgress), then arc open (uStageProgress)
    float assemble = smoothstep(0.0, 1.0, clamp(uAssemblyProgress * 1.15 - (1.0 - u) * 0.15, 0.0, 1.0));
    float openWave = smoothstep(u * 0.22, u * 0.22 + 0.78, uStageProgress);
    vec3 budOrOpen = slerpAroundReceptacle(aClosedPos, position, openWave);
    // Subtle outward spiral curl mid-unfurl
    float midArch = sin(openWave * 3.14159265) * 0.055 * u;
    vec3 outDir = normalize(budOrOpen - uReceptacle + vec3(0.0, 0.001, 0.0));
    budOrOpen += outDir * midArch;
    pos = mix(aInitialPos, budOrOpen, assemble);
    revealAlpha = smoothstep(0.05, 0.55, assemble) * (0.68 + 0.32 * openWave);
  } else if (uPartType < 3.5) {
    // STAMENS: extend outward and materialize pollen anthers
    float assemble = smoothstep(0.05, 0.95, uAssemblyProgress);
    float extend = smoothstep(u * 0.24, u * 0.24 + 0.76, uStageProgress);
    vec3 targetPos = slerpAroundReceptacle(aClosedPos, position, extend);
    pos = mix(aInitialPos, targetPos, assemble);
    // Pollen anthers materialize progressively as stamens reach full extension
    float pollenFade = mix(0.25, 1.0, smoothstep(0.35, 1.0, extend));
    revealAlpha = smoothstep(0.05, 0.5, assemble) * mix(1.0, pollenFade, feature);
  } else {
    // PISTIL: rises gently after stamens, stigma glows softly
    float assemble = smoothstep(0.05, 0.95, uAssemblyProgress);
    float form = smoothstep(u * 0.2, u * 0.2 + 0.8, uStageProgress);
    vec3 targetPos = mix(aClosedPos, position, form);
    pos = mix(aInitialPos, targetPos, assemble);
    revealAlpha = smoothstep(0.05, 0.5, assemble) * (0.3 + 0.7 * form);
  }

  // Subtle organic living movement (stronger near petal tips / upper flower)
  float swayAmp = (0.006 + 0.018 * u) * (0.3 + 0.7 * uSettle);
  float phase = aSeed * 6.283185 + uTime * 0.85;
  pos.x += sin(phase + pos.y * 1.4) * swayAmp;
  pos.y += cos(phase * 0.78 + pos.x * 1.6) * swayAmp * 0.55;
  pos.z += sin(phase * 0.92 + pos.z * 1.2) * swayAmp;

  // Cursor interaction spring displacement
  pos += aOffset;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float settlePulse = 1.0 + 0.08 * sin(uTime * 1.6 + aSeed * 12.0) * uSettle;
  float dist = max(0.8, -mvPosition.z);
  gl_PointSize = aSize * uPointScale * uPixelRatio * settlePulse * (22.0 / dist);
  gl_PointSize = clamp(gl_PointSize, 1.2, 42.0);

  vColor = aColor;
  vAlpha = revealAlpha * uOpacity;
  vFeature = feature;
  vSeed = aSeed;
}
