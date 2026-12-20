import { generateLeaves } from './generateLeaf';
import { type PetalSpec, generatePetal, getPetalSpecs } from './generatePetal';
import { generatePistil } from './generatePistil';
import { generateStamens } from './generateStamen';
import { generateStem } from './generateStem';
import type { ParticleBufferData } from './sampleSurface';

export interface LilyGeometryData {
  totalParticles: number;
  stem: ParticleBufferData;
  leaves: ParticleBufferData;
  petals: ParticleBufferData[];
  petalSpecs: PetalSpec[];
  stamens: ParticleBufferData;
  pistil: ParticleBufferData;
}

export function generateLily(totalParticles = 15000, seed = 42): LilyGeometryData {
  const clamped = Math.max(3000, Math.min(30000, Math.round(totalParticles)));

  const stemCount = Math.round(clamped * 0.1);
  const leafCount = Math.round(clamped * 0.16);
  const stamenCount = Math.round(clamped * 0.08);
  const pistilCount = Math.round(clamped * 0.04);
  const remainingForPetals = clamped - stemCount - leafCount - stamenCount - pistilCount;
  const perPetalBase = Math.floor(remainingForPetals / 6);
  const petalRemainder = remainingForPetals - perPetalBase * 6;

  const petalSpecs = getPetalSpecs(seed + 300);
  const petals = petalSpecs.map((spec, idx) =>
    generatePetal(spec, perPetalBase + (idx < petalRemainder ? 1 : 0), seed + 400),
  );

  return {
    totalParticles: clamped,
    stem: generateStem(stemCount, seed + 100),
    leaves: generateLeaves(leafCount, seed + 200),
    petals,
    petalSpecs,
    stamens: generateStamens(stamenCount, seed + 500),
    pistil: generatePistil(pistilCount, seed + 600),
  };
}
