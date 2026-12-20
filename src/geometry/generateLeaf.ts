import * as THREE from 'three';
import { THREE_COLORS, lerpColor } from '../utils/colors';
import { createRng, randomRange } from '../utils/random';
import { evaluateStemSpine } from './generateStem';
import {
  type ParticleBufferData,
  allocateParticleData,
  scatterAround,
  writeParticle,
} from './sampleSurface';

export interface LeafConfig {
  stemT: number;
  azimuth: number;
  length: number;
  maxWidth: number;
  droopAngle: number;
}

const LEAF_CONFIGS: LeafConfig[] = [
  { stemT: 0.24, azimuth: 0.45, length: 1.05, maxWidth: 0.19, droopAngle: 1.05 },
  { stemT: 0.39, azimuth: 2.65, length: 1.18, maxWidth: 0.21, droopAngle: 0.95 },
  { stemT: 0.55, azimuth: 4.55, length: 1.12, maxWidth: 0.2, droopAngle: 0.88 },
  { stemT: 0.69, azimuth: 1.45, length: 0.98, maxWidth: 0.17, droopAngle: 0.8 },
  { stemT: 0.81, azimuth: 3.7, length: 0.82, maxWidth: 0.15, droopAngle: 0.72 },
];

/**
 * Evaluates a point on a single lance-shaped lily leaf in open or closed state.
 */
function evaluateLeafPoint(
  cfg: LeafConfig,
  u: number,
  v: number,
  openAmount: number,
  out: THREE.Vector3,
): void {
  const base = evaluateStemSpine(cfg.stemT, new THREE.Vector3());

  // Width profile: narrow attachment, widest at u ~ 0.36, pointed acuminate tip
  const widthCurve = Math.sin(Math.pow(u, 0.72) * Math.PI);
  const foldScale = 0.25 + 0.75 * openAmount;
  const halfWidth = cfg.maxWidth * widthCurve * foldScale;

  // Spine arch: closed leaf hugs upward along stem; open leaf arches gracefully outward
  const startAngle = 0.12 + 0.22 * openAmount;
  const endAngle = 0.18 + cfg.droopAngle * openAmount;
  const pitch = startAngle + (endAngle - startAngle) * Math.pow(u, 1.15);

  // Arc along leaf length
  const radial = cfg.length * u * Math.sin(pitch * 0.78);
  const vertical = cfg.length * u * Math.cos(pitch * 0.78) - 0.18 * openAmount * u * u;

  // Transverse V-fold / cup across midrib
  const midribFold = Math.abs(v) * (0.045 * (1 - openAmount * 0.65) + 0.02 * Math.sin(u * Math.PI));

  const cosA = Math.cos(cfg.azimuth);
  const sinA = Math.sin(cfg.azimuth);
  // Tangent across leaf width is perpendicular to radial direction
  const tx = -sinA;
  const tz = cosA;

  const lateral = v * halfWidth;

  out.set(
    base.x + cosA * radial + tx * lateral,
    base.y + vertical + midribFold,
    base.z + sinA * radial + tz * lateral,
  );
}

export function generateLeaves(count: number, seed = 202): ParticleBufferData {
  const rng = createRng(seed);
  const data = allocateParticleData(count);

  const color = new THREE.Color();
  const openPos = new THREE.Vector3();
  const closedPos = new THREE.Vector3();
  const leafCount = LEAF_CONFIGS.length;

  for (let i = 0; i < count; i++) {
    const leafIdx = i % leafCount;
    const cfg = LEAF_CONFIGS[leafIdx];

    // Importance-sample toward midrib and edges for crisp botanical veins & silhouettes
    const u = Math.pow(rng(), 0.88);
    const pick = rng();
    let v: number;
    if (pick < 0.2) {
      // Midrib vein concentration
      v = (rng() - 0.5) * 0.12;
    } else if (pick < 0.42) {
      // Margin contour concentration
      v = (rng() < 0.5 ? -1 : 1) * (0.82 + 0.18 * rng());
    } else {
      v = rng() * 2 - 1;
    }

    evaluateLeafPoint(cfg, u, v, 1.0, openPos);
    evaluateLeafPoint(cfg, u, v, 0.0, closedPos);

    const initialPos = scatterAround(closedPos, rng, 0.18, 0.7, -0.1);

    // Midrib and tip highlights
    const veinWeight = Math.exp(-v * v * 28.0);
    const edgeWeight = Math.pow(Math.abs(v), 2.5);
    const colorMix = Math.min(1, veinWeight * 0.65 + u * 0.35 - edgeWeight * 0.18);
    lerpColor(color, THREE_COLORS.leafGreen, THREE_COLORS.leafHighlight, Math.max(0, colorMix));

    const size = randomRange(rng, 0.75, 1.25) * (0.88 + 0.25 * veinWeight);
    const pSeed = rng();

    writeParticle(
      data,
      i,
      openPos,
      closedPos,
      initialPos,
      color,
      size,
      pSeed,
      u,
      v,
      leafIdx,
      veinWeight,
    );
  }

  return data;
}
