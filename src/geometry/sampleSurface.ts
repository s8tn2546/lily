import * as THREE from 'three';

export interface ParticleBufferData {
  count: number;
  positions: Float32Array;
  closedPositions: Float32Array;
  initialPositions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  seeds: Float32Array;
  /**
   * vec4 per particle:
   * x: u (normalized longitudinal param 0..1)
   * y: v (normalized transverse param -1..1 or 0..1)
   * z: partIndex (e.g. petal 0..5, leaf 0..4, stamen 0..5)
   * w: featureWeight (vein / pollen / highlight / stigma weight 0..1)
   */
  params: Float32Array;
}

export const FLOWER_RECEPTACLE = new THREE.Vector3(0, 0.36, 0.08);
export const FLOWER_TILT_X = 0.26; // ~15 degrees toward viewer (+Z)

const _tiltEuler = new THREE.Euler(FLOWER_TILT_X, 0, 0, 'XYZ');
const _tiltQuat = new THREE.Quaternion().setFromEuler(_tiltEuler);

/**
 * Transform a point from upright flower-head local space (receptacle at origin)
 * into world space on top of the curved stem.
 */
export function flowerLocalToWorld(local: THREE.Vector3, out = new THREE.Vector3()): THREE.Vector3 {
  return out.copy(local).applyQuaternion(_tiltQuat).add(FLOWER_RECEPTACLE);
}

/**
 * Create a scattered initial position around a loose cloud below/around the target
 * so particles spiral gracefully into place during assembly.
 */
export function scatterAround(
  target: THREE.Vector3,
  rng: () => number,
  radiusMin: number,
  radiusMax: number,
  yBias = -0.35,
): THREE.Vector3 {
  const theta = rng() * Math.PI * 2;
  const phi = Math.acos(2 * rng() - 1);
  const r = radiusMin + (radiusMax - radiusMin) * Math.pow(rng(), 0.7);
  return new THREE.Vector3(
    target.x + r * Math.sin(phi) * Math.cos(theta),
    target.y + r * Math.cos(phi) * 0.75 + yBias,
    target.z + r * Math.sin(phi) * Math.sin(theta),
  );
}

export function allocateParticleData(count: number): ParticleBufferData {
  return {
    count,
    positions: new Float32Array(count * 3),
    closedPositions: new Float32Array(count * 3),
    initialPositions: new Float32Array(count * 3),
    colors: new Float32Array(count * 3),
    sizes: new Float32Array(count),
    seeds: new Float32Array(count),
    params: new Float32Array(count * 4),
  };
}

export function writeParticle(
  data: ParticleBufferData,
  index: number,
  openPos: THREE.Vector3,
  closedPos: THREE.Vector3,
  initialPos: THREE.Vector3,
  color: THREE.Color,
  size: number,
  seed: number,
  u: number,
  v: number,
  partIndex: number,
  featureWeight: number,
): void {
  const i3 = index * 3;
  const i4 = index * 4;

  data.positions[i3] = openPos.x;
  data.positions[i3 + 1] = openPos.y;
  data.positions[i3 + 2] = openPos.z;

  data.closedPositions[i3] = closedPos.x;
  data.closedPositions[i3 + 1] = closedPos.y;
  data.closedPositions[i3 + 2] = closedPos.z;

  data.initialPositions[i3] = initialPos.x;
  data.initialPositions[i3 + 1] = initialPos.y;
  data.initialPositions[i3 + 2] = initialPos.z;

  data.colors[i3] = color.r;
  data.colors[i3 + 1] = color.g;
  data.colors[i3 + 2] = color.b;

  data.sizes[index] = size;
  data.seeds[index] = seed;

  data.params[i4] = u;
  data.params[i4 + 1] = v;
  data.params[i4 + 2] = partIndex;
  data.params[i4 + 3] = featureWeight;
}
