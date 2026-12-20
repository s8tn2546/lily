import * as THREE from 'three';
import { THREE_COLORS, lerpColor } from '../utils/colors';
import { createRng, randomRange } from '../utils/random';
import {
  FLOWER_RECEPTACLE,
  type ParticleBufferData,
  allocateParticleData,
  scatterAround,
  writeParticle,
} from './sampleSurface';

/**
 * Evaluates the central spine of the stem for t in [0, 1] (bottom to receptacle).
 */
export function evaluateStemSpine(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const s = Math.sin(t * Math.PI);
  const x = -0.15 * s * (1 - t * 0.55) + 0.04 * Math.sin(t * Math.PI * 2) * (1 - t);
  const y = -2.35 + (FLOWER_RECEPTACLE.y + 2.35) * t;
  const z = -0.14 * s + FLOWER_RECEPTACLE.z * t;
  return out.set(x, y, z);
}

export function evaluateStemTangent(t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.002;
  const a = evaluateStemSpine(Math.max(0, t - eps), new THREE.Vector3());
  const b = evaluateStemSpine(Math.min(1, t + eps), new THREE.Vector3());
  return out.subVectors(b, a).normalize();
}

export function generateStem(count: number, seed = 101): ParticleBufferData {
  const rng = createRng(seed);
  const data = allocateParticleData(count);

  const color = new THREE.Color();
  const spine = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const upRef = new THREE.Vector3(0, 0, 1);
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const closedPos = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    // Stratified vertical distribution with slight extra density near receptacle neck
    const baseT = (i + rng()) / count;
    const u = Math.pow(baseT, 0.96);

    evaluateStemSpine(u, spine);
    evaluateStemTangent(u, tangent);

    normal.crossVectors(tangent, upRef).normalize();
    binormal.crossVectors(tangent, normal).normalize();

    // Radius tapers upward, then flares slightly into receptacle cup near u = 1
    const baseRadius = 0.068 * (1 - 0.32 * u);
    const receptacleFlare = 0.045 * Math.pow(Math.max(0, (u - 0.9) / 0.1), 1.8);
    const r = (baseRadius + receptacleFlare) * (0.88 + 0.18 * rng());
    const angle = rng() * Math.PI * 2;

    pos
      .copy(spine)
      .addScaledVector(normal, Math.cos(angle) * r)
      .addScaledVector(binormal, Math.sin(angle) * r);

    // Closed position starts compressed toward the base of the stem
    closedPos.set(
      pos.x * 0.35,
      -2.35 + (pos.y + 2.35) * 0.08,
      pos.z * 0.35,
    );

    const initialPos = scatterAround(
      new THREE.Vector3(pos.x, -2.1 + u * 0.5, pos.z),
      rng,
      0.25,
      1.15,
      -0.25,
    );

    // Subtle vertical ribbing / color transition toward light green at the top
    const striation = 0.5 + 0.5 * Math.sin(angle * 7.0 + u * 4.0);
    const tColor = Math.min(1, u * 0.85 + striation * 0.15);
    lerpColor(color, THREE_COLORS.stemBaseGreen, THREE_COLORS.stemGreen, tColor);

    const pSize = randomRange(rng, 0.72, 1.18);
    const pSeed = rng();

    writeParticle(data, i, pos, closedPos, initialPos, color, pSize, pSeed, u, angle / (Math.PI * 2), 0, striation);
  }

  return data;
}
