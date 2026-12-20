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

export function generatePistil(count: number, seed = 606): ParticleBufferData {
  const rng = createRng(seed);
  const data = allocateParticleData(count);

  const localOpen = new THREE.Vector3();
  const localClosed = new THREE.Vector3();
  const worldOpen = new THREE.Vector3();
  const worldClosed = new THREE.Vector3();
  const color = new THREE.Color();

  const pistilLength = 1.42;

  for (let i = 0; i < count; i++) {
    // 65% style (slender central stalk), 35% 3-lobed enlarged stigma at apex
    const isStigma = rng() < 0.35;

    if (!isStigma) {
      const u = rng();
      const radius = (0.026 * (1 - 0.35 * u) + 0.012 * Math.pow(u, 3)) * Math.sqrt(rng());
      const ang = rng() * Math.PI * 2;
      // Gentle natural upward sweep
      const curveZ = 0.05 * Math.sin(u * Math.PI * 0.8);

      localOpen.set(
        Math.cos(ang) * radius,
        u * pistilLength,
        curveZ + Math.sin(ang) * radius,
      );
      localClosed.set(
        Math.cos(ang) * radius * 0.6,
        u * pistilLength * 0.45,
        Math.sin(ang) * radius * 0.6,
      );

      lerpColor(color, THREE_COLORS.stemGreen, THREE_COLORS.pistilGreenWhite, 0.35 + 0.65 * u);
      const size = randomRange(rng, 0.6, 0.96);

      flowerLocalToWorld(localOpen, worldOpen);
      flowerLocalToWorld(localClosed, worldClosed);
      const initialPos = scatterAround(worldClosed, rng, 0.1, 0.35, -0.08);

      writeParticle(data, i, worldOpen, worldClosed, initialPos, color, size, rng(), u, 0, 0, 0.2);
    } else {
      // Three-lobed bulbous stigma at apex of style
      const lobeIdx = i % 3;
      const lobeAzimuth = lobeIdx * ((Math.PI * 2) / 3) + 0.3;
      const lobeDist = 0.036 * (0.4 + 0.6 * rng());
      const blobR = 0.032 * Math.cbrt(rng());
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);

      localOpen.set(
        Math.cos(lobeAzimuth) * lobeDist + blobR * Math.sin(phi) * Math.cos(theta),
        pistilLength + 0.025 + blobR * Math.cos(phi) * 0.85,
        0.05 * Math.sin(Math.PI * 0.8) +
          Math.sin(lobeAzimuth) * lobeDist +
          blobR * Math.sin(phi) * Math.sin(theta),
      );
      localClosed.set(
        localOpen.x * 0.45,
        pistilLength * 0.48 + blobR * Math.cos(phi) * 0.5,
        localOpen.z * 0.45,
      );

      lerpColor(color, THREE_COLORS.pistilGreenWhite, THREE_COLORS.stigmaCream, rng());
      const size = randomRange(rng, 0.82, 1.32);

      flowerLocalToWorld(localOpen, worldOpen);
      flowerLocalToWorld(localClosed, worldClosed);
      const initialPos = scatterAround(worldClosed, rng, 0.1, 0.35, -0.05);

      writeParticle(data, i, worldOpen, worldClosed, initialPos, color, size, rng(), 1.0, lobeIdx, 0, 0.9);
    }
  }

  return data;
}
