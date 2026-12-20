import * as THREE from 'three';

export type ParticleInteractionMode = 'none' | 'attract' | 'repulse' | 'hover';

export interface ParticleSpringBuffers {
  count: number;
  offsets: Float32Array;
  velocities: Float32Array;
  active: boolean;
}

export interface ParticlePhysicsConfig {
  radius: number;
  strength: number;
  stiffness: number;
  damping: number;
  maxDisplacement: number;
}

export const DEFAULT_PHYSICS_CONFIG: ParticlePhysicsConfig = {
  radius: 1.15,
  strength: 7.5,
  stiffness: 18.0,
  damping: 5.2,
  maxDisplacement: 1.45,
};

export function createSpringBuffers(count: number): ParticleSpringBuffers {
  return {
    count,
    offsets: new Float32Array(count * 3),
    velocities: new Float32Array(count * 3),
    active: false,
  };
}

export function resetSpringBuffers(buffers: ParticleSpringBuffers): void {
  buffers.offsets.fill(0);
  buffers.velocities.fill(0);
  buffers.active = false;
}

/**
 * Steps spring-damped particle offsets in-place with zero per-frame allocations.
 * Returns true if any particle moved or remains displaced (so GPU buffer needs upload).
 */
export function stepSpringSimulation(
  buffers: ParticleSpringBuffers,
  basePositions: Float32Array,
  cursorWorld: THREE.Vector3,
  mode: ParticleInteractionMode,
  config: ParticlePhysicsConfig,
  dt: number,
  cursorVelocity?: THREE.Vector3,
): boolean {
  const clampedDt = Math.min(dt, 0.033);
  if (clampedDt <= 0) return false;

  const isInteracting = mode !== 'none';
  if (!isInteracting && !buffers.active) {
    return false;
  }

  const { count, offsets, velocities } = buffers;
  const { radius, strength, stiffness, damping, maxDisplacement } = config;
  const hoverScale = mode === 'hover' ? 0.8 : 1.0;
  const effectiveRadius = radius * hoverScale;
  const radiusSq = effectiveRadius * effectiveRadius;
  const modeSign =
    mode === 'attract' ? 1 : mode === 'repulse' ? -1 : mode === 'hover' ? -0.42 : 0;
  const hasBrushVel =
    mode === 'hover' &&
    cursorVelocity !== undefined &&
    cursorVelocity.lengthSq() > 1e-5;
  const brushX = hasBrushVel ? cursorVelocity!.x * 1.15 : 0;
  const brushY = hasBrushVel ? cursorVelocity!.y * 1.15 : 0;
  const brushZ = hasBrushVel ? cursorVelocity!.z * 1.15 : 0;
  const dampingFactor = Math.exp(-damping * clampedDt);
  const maxDispSq = maxDisplacement * maxDisplacement;

  let maxEnergySq = 0;

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    let ox = offsets[i3];
    let oy = offsets[i3 + 1];
    let oz = offsets[i3 + 2];

    let vx = velocities[i3];
    let vy = velocities[i3 + 1];
    let vz = velocities[i3 + 2];

    // Spring restoring acceleration toward target resting position (offset = 0)
    let ax = -ox * stiffness;
    let ay = -oy * stiffness;
    let az = -oz * stiffness;

    if (modeSign !== 0) {
      const px = basePositions[i3] + ox;
      const py = basePositions[i3 + 1] + oy;
      const pz = basePositions[i3 + 2] + oz;

      const dx = cursorWorld.x - px;
      const dy = cursorWorld.y - py;
      const dz = cursorWorld.z - pz;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (distSq < radiusSq && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - dist / effectiveRadius;
        const falloffSq = falloff * falloff;
        const f = modeSign * strength * falloffSq;
        const invDist = 1 / dist;
        ax += dx * invDist * f + brushX * falloffSq;
        ay += dy * invDist * f + brushY * falloffSq;
        az += dz * invDist * f + brushZ * falloffSq;
      }
    }

    vx = (vx + ax * clampedDt) * dampingFactor;
    vy = (vy + ay * clampedDt) * dampingFactor;
    vz = (vz + az * clampedDt) * dampingFactor;

    ox += vx * clampedDt;
    oy += vy * clampedDt;
    oz += vz * clampedDt;

    // Stability clamp so particles never fly uncontrollably away
    const dispSq = ox * ox + oy * oy + oz * oz;
    if (dispSq > maxDispSq) {
      const scale = maxDisplacement / Math.sqrt(dispSq);
      ox *= scale;
      oy *= scale;
      oz *= scale;
      vx *= 0.5;
      vy *= 0.5;
      vz *= 0.5;
    }

    offsets[i3] = ox;
    offsets[i3 + 1] = oy;
    offsets[i3 + 2] = oz;

    velocities[i3] = vx;
    velocities[i3 + 1] = vy;
    velocities[i3 + 2] = vz;

    const energySq = ox * ox + oy * oy + oz * oz + (vx * vx + vy * vy + vz * vz) * 0.04;
    if (energySq > maxEnergySq) {
      maxEnergySq = energySq;
    }
  }

  if (!isInteracting && maxEnergySq < 1e-6) {
    resetSpringBuffers(buffers);
    return true; // One final upload of clean zero offsets
  }

  buffers.active = isInteracting || maxEnergySq >= 1e-6;
  return true;
}
