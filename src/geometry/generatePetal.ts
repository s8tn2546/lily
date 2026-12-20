import * as THREE from 'three';
import { THREE_COLORS, lerpColor } from '../utils/colors';
import { createRng, randomRange } from '../utils/random';
import {
  type ParticleBufferData,
  allocateParticleData,
  flowerLocalToWorld,
  scatterAround,
  writeParticle,
} from './sampleSurface';

export interface PetalSpec {
  index: number;
  isInner: boolean;
  azimuth: number;
  length: number;
  maxHalfWidth: number;
  recurveAngle: number;
  twist: number;
  rufflePhase: number;
}

export function getPetalSpecs(seed = 303): PetalSpec[] {
  const rng = createRng(seed);
  const specs: PetalSpec[] = [];
  for (let i = 0; i < 6; i++) {
    const isInner = i % 2 === 1;
    specs.push({
      index: i,
      isInner,
      azimuth: (i * Math.PI) / 3 + randomRange(rng, -0.035, 0.035),
      length: (isInner ? 1.98 : 2.12) + randomRange(rng, -0.05, 0.05),
      maxHalfWidth: (isInner ? 0.59 : 0.5) + randomRange(rng, -0.025, 0.025),
      recurveAngle: (isInner ? 2.38 : 2.55) + randomRange(rng, -0.1, 0.1),
      twist: randomRange(rng, -0.08, 0.08),
      rufflePhase: randomRange(rng, 0, Math.PI * 2),
    });
  }
  return specs;
}

/**
 * Integrates a parametric Oriental lily petal surface in flower-local space.
 * Returns both the open recurved position and closed bud position.
 */
function evaluatePetalSurfaces(
  spec: PetalSpec,
  u: number,
  v: number,
  outOpen: THREE.Vector3,
  outClosed: THREE.Vector3,
): void {
  // Width envelope: narrow claw at u=0, widest at u~0.40, tapered pointed tip at u=1
  const widthShape =
    (0.11 + 0.89 * Math.sin(Math.pow(u, 0.68) * Math.PI)) * Math.pow(1 - u * 0.94, 0.48);
  const halfWidth = spec.maxHalfWidth * Math.max(0.015, widthShape);

  // --- OPEN SURFACE (integrated spine from throat flare to recurved tip) ---
  const steps = 16;
  const du = u / steps;
  let rOpen = spec.isInner ? 0.055 : 0.07;
  let yOpen = spec.isInner ? 0.02 : 0.0;

  let alphaAtU = 0.25;
  for (let s = 0; s < steps; s++) {
    const t = (s + 0.5) * du;
    // Smooth S-curve from upright throat (0.24 rad) to recurved tip (~2.48 rad)
    const smooth = t * t * (3 - 2 * t);
    alphaAtU = 0.24 + (spec.recurveAngle - 0.24) * Math.pow(smooth, 0.85);
    rOpen += spec.length * du * Math.sin(alphaAtU);
    yOpen += spec.length * du * Math.cos(alphaAtU);
  }

  // Cup cross-section + midrib keel + ruffled Oriental lily margin
  const cup = (v * v - 0.3) * 0.11 * Math.sin(u * Math.PI) * (1 - 0.65 * u);
  const midrib = -0.04 * Math.exp(-v * v * 30.0) * (1 - 0.5 * u);
  const ruffle =
    0.036 *
    Math.sin(u * 19.0 + spec.rufflePhase) *
    Math.pow(Math.abs(v), 2.1) *
    Math.sin(u * Math.PI);

  // Surface normal in radial plane (pointing toward inside/top of petal)
  const nR = -Math.cos(alphaAtU);
  const nY = Math.sin(alphaAtU);
  const normalOffset = cup + midrib + ruffle;

  const rFinalOpen = rOpen + nR * normalOffset;
  const yFinalOpen = yOpen + nY * normalOffset;

  const azimuthOpen = spec.azimuth + spec.twist * u;
  const cosO = Math.cos(azimuthOpen);
  const sinO = Math.sin(azimuthOpen);
  const lateralOpen = v * halfWidth;

  outOpen.set(
    cosO * rFinalOpen - sinO * lateralOpen,
    yFinalOpen,
    sinO * rFinalOpen + cosO * lateralOpen,
  );

  // --- CLOSED BUD SURFACE (compact upright overlapping bud) ---
  let rClosed = spec.isInner ? 0.035 : 0.055;
  let yClosed = spec.isInner ? 0.015 : 0.0;
  const budLength = spec.length * 0.86;
  const duBud = u / steps;
  for (let s = 0; s < steps; s++) {
    const t = (s + 0.5) * duBud;
    // Swells gently out at base/belly, then curves inward to meet at pointed bud apex
    const beta = 0.42 * Math.cos(t * Math.PI * 0.92) - 0.14 * t;
    rClosed += budLength * duBud * Math.sin(beta);
    yClosed += budLength * duBud * Math.cos(beta);
  }
  rClosed = Math.max(0.012, rClosed);

  const budHalfWidth = halfWidth * 0.48 * (1 - 0.25 * u);
  const budCup = (0.28 - v * v) * 0.045 * Math.sin(u * Math.PI);
  const azimuthClosed = spec.azimuth + (spec.isInner ? 0.14 : -0.06) * u;
  const cosC = Math.cos(azimuthClosed);
  const sinC = Math.sin(azimuthClosed);
  const lateralClosed = v * budHalfWidth;

  outClosed.set(
    cosC * (rClosed + budCup) - sinC * lateralClosed,
    yClosed,
    sinC * (rClosed + budCup) + cosC * lateralClosed,
  );
}

export function generatePetal(
  spec: PetalSpec,
  count: number,
  seed = 400,
): ParticleBufferData {
  const rng = createRng(seed + spec.index * 37);
  const data = allocateParticleData(count);

  const localOpen = new THREE.Vector3();
  const localClosed = new THREE.Vector3();
  const worldOpen = new THREE.Vector3();
  const worldClosed = new THREE.Vector3();
  const color = new THREE.Color();
  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // Stratified importance sampling along length & across veins/edges
    const u = Math.pow((i + rng()) / count, 0.9);
    const lane = rng();
    let v: number;
    if (lane < 0.16) {
      // Midrib vein density
      v = (rng() - 0.5) * 0.1;
    } else if (lane < 0.38) {
      // Ruffled edge contour
      v = (rng() < 0.5 ? -1 : 1) * (0.85 + 0.15 * rng());
    } else {
      v = rng() * 2 - 1;
    }

    evaluatePetalSurfaces(spec, u, v, localOpen, localClosed);
    flowerLocalToWorld(localOpen, worldOpen);
    flowerLocalToWorld(localClosed, worldClosed);

    const initialPos = scatterAround(worldClosed, rng, 0.2, 0.85, -0.15);

    // Botanical Oriental lily coloration:
    // - Pale greenish-white throat base (u < 0.08)
    // - Deep pink central band + delicate veins (u 0.1..0.75, |v| < 0.55)
    // - Soft primary pink transition -> blush-white ruffled margins & tip
    const absV = Math.abs(v);
    const centerBand = Math.exp(-v * v * 4.2) * Math.sin(Math.min(1, u * 1.15) * Math.PI);
    const veinPattern = 0.5 + 0.5 * Math.cos(v * Math.PI * 8.0);
    const edgeLightness = Math.pow(absV, 1.45);
    const tipFade = Math.pow(Math.max(0, (u - 0.65) / 0.35), 1.3);

    // Start from soft light pink
    color.copy(THREE_COLORS.lightPink);
    // Blend deep pink into center band
    const deepWeight = Math.min(1, centerBand * (0.72 + 0.28 * veinPattern));
    color.lerp(THREE_COLORS.deepPink, deepWeight * 0.82);
    // Blend primary pink across blade
    color.lerp(THREE_COLORS.primaryPink, (1 - edgeLightness) * 0.42 * (1 - tipFade));
    // Highlight margins and recurved tip with luminous blush white
    const highlightWeight = Math.min(1, edgeLightness * 0.78 + tipFade * 0.75);
    color.lerp(THREE_COLORS.highlightWhite, highlightWeight * 0.88);

    // Delicate throat nectar guide / papillae speckles on lower-mid petal
    const spotZone =
      u > 0.12 && u < 0.46 && absV < 0.42 && Math.sin(u * 62 + v * 28 + spec.index) > 0.88;
    if (spotZone) {
      color.lerp(THREE_COLORS.deepPink, 0.75);
    }

    // Subtle pale greenish-ivory base at receptacle throat
    if (u < 0.1) {
      lerpColor(tempColor, THREE_COLORS.pistilGreenWhite, color, u / 0.1);
      color.copy(tempColor);
    }

    const veinHighlight = Math.exp(-v * v * 36.0) + edgeLightness * 0.4;
    const size = randomRange(rng, 0.72, 1.24) * (spotZone ? 1.18 : 1.0);
    const pSeed = rng();

    writeParticle(
      data,
      i,
      worldOpen,
      worldClosed,
      initialPos,
      color,
      size,
      pSeed,
      u,
      v,
      spec.index,
      Math.min(1, veinHighlight),
    );
  }

  return data;
}
