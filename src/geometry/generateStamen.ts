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

export function generateStamens(count: number, seed = 505): ParticleBufferData {
  const rng = createRng(seed);
  const data = allocateParticleData(count);

  const localOpen = new THREE.Vector3();
  const localClosed = new THREE.Vector3();
  const worldOpen = new THREE.Vector3();
  const worldClosed = new THREE.Vector3();
  const color = new THREE.Color();

  const stamenCount = 6;

  for (let i = 0; i < count; i++) {
    const sIdx = i % stamenCount;
    // Offset slightly between petals, with gentle organic irregularity
    const azimuth = sIdx * (Math.PI / 3) + 0.14 + (rng() - 0.5) * 0.04;
    const cosA = Math.cos(azimuth);
    const sinA = Math.sin(azimuth);

    // 55% filament, 45% pollen-covered anther tip
    const isAnther = rng() < 0.45;
    const stamenLength = 1.18 + (sIdx % 2) * 0.06;

    if (!isAnther) {
      const u = rng();
      // Gracefully curved filament flaring out and hooking upward at the tip
      const rOpen = 0.05 + 0.46 * Math.sin(u * Math.PI * 0.72) + 0.08 * u * u;
      const yOpen = stamenLength * u - 0.08 * Math.sin(u * Math.PI);

      const jitterR = (rng() - 0.5) * 0.016;
      const jitterT = (rng() - 0.5) * 0.016;

      localOpen.set(
        cosA * (rOpen + jitterR) - sinA * jitterT,
        yOpen,
        sinA * (rOpen + jitterR) + cosA * jitterT,
      );

      // Closed state tucked upright inside bud
      const rClosed = 0.02 + 0.045 * Math.sin(u * Math.PI);
      const yClosed = stamenLength * 0.75 * u;
      localClosed.set(
        cosA * rClosed - sinA * jitterT * 0.4,
        yClosed,
        sinA * rClosed + cosA * jitterT * 0.4,
      );

      lerpColor(color, THREE_COLORS.pistilGreenWhite, THREE_COLORS.lightPink, u * 0.55);
      const size = randomRange(rng, 0.55, 0.88);
      flowerLocalToWorld(localOpen, worldOpen);
      flowerLocalToWorld(localClosed, worldClosed);
      const initialPos = scatterAround(worldClosed, rng, 0.12, 0.45, -0.05);

      writeParticle(data, i, worldOpen, worldClosed, initialPos, color, size, rng(), u, 0, sIdx, 0.15);
    } else {
      // Elongated T-balanced anther capsule at tip of filament
      const tipR = 0.05 + 0.46 * Math.sin(Math.PI * 0.72) + 0.08;
      const tipY = stamenLength;

      const tAnther = rng() * 2 - 1; // along anther length
      const antherHalfLen = 0.145;
      const antherRadius = 0.036 * Math.sqrt(Math.max(0.05, 1 - tAnther * tAnther * 0.75));
      const ang = rng() * Math.PI * 2;

      // Anther tilts tangentially/radially at filament tip
      const localAntherR = tipR + Math.cos(ang) * antherRadius + tAnther * 0.03;
      const localAntherY = tipY + tAnther * antherHalfLen * 0.85 + Math.sin(ang) * antherRadius * 0.5;
      const localAntherT = tAnther * antherHalfLen * 0.55 + Math.sin(ang) * antherRadius;

      localOpen.set(
        cosA * localAntherR - sinA * localAntherT,
        localAntherY,
        sinA * localAntherR + cosA * localAntherT,
      );

      const closedTipY = stamenLength * 0.75;
      localClosed.set(
        cosA * (0.02 + Math.cos(ang) * antherRadius * 0.6) - sinA * localAntherT * 0.35,
        closedTipY + tAnther * antherHalfLen * 0.65,
        sinA * (0.02 + Math.cos(ang) * antherRadius * 0.6) + cosA * localAntherT * 0.35,
      );

      lerpColor(color, THREE_COLORS.pollenGold, THREE_COLORS.pollenAmber, rng());
      const size = randomRange(rng, 0.82, 1.45);
      flowerLocalToWorld(localOpen, worldOpen);
      flowerLocalToWorld(localClosed, worldClosed);
      const initialPos = scatterAround(worldClosed, rng, 0.12, 0.45, -0.05);

      writeParticle(
        data,
        i,
        worldOpen,
        worldClosed,
        initialPos,
        color,
        size,
        rng(),
        1.0,
        tAnther,
        sIdx,
        1.0,
      );
    }
  }

  return data;
}
