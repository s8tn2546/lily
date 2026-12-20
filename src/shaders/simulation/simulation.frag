precision highp float;

uniform sampler2D uOffsetTex;
uniform sampler2D uVelocityTex;
uniform sampler2D uTargetTex;
uniform vec3 uCursorPos;
uniform float uInteractionMode; // 0: none, 1: attract, -1: repulse
uniform float uRadius;
uniform float uStrength;
uniform float uDamping;
uniform float uStiffness;
uniform float uDelta;

varying vec2 vUv;

void main() {
  vec3 offset = texture2D(uOffsetTex, vUv).xyz;
  vec3 vel = texture2D(uVelocityTex, vUv).xyz;
  vec3 target = texture2D(uTargetTex, vUv).xyz;

  vec3 currentPos = target + offset;
  vec3 springForce = -offset * uStiffness;
  vec3 interactForce = vec3(0.0);

  if (abs(uInteractionMode) > 0.5) {
    vec3 toCursor = uCursorPos - currentPos;
    float d = length(toCursor);
    if (d < uRadius && d > 0.0001) {
      float falloff = 1.0 - (d / uRadius);
      falloff = falloff * falloff;
      interactForce = normalize(toCursor) * uInteractionMode * uStrength * falloff;
    }
  }

  vec3 accel = springForce + interactForce;
  vel = (vel + accel * uDelta) * exp(-uDamping * uDelta);
  offset += vel * uDelta;

  // Clamp maximum displacement for simulation stability
  float maxDisp = 1.6;
  float len = length(offset);
  if (len > maxDisp) {
    offset = (offset / len) * maxDisp;
  }

  gl_FragColor = vec4(offset, 1.0);
}
