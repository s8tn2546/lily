import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  createBloomTimeline,
  createInitialBloomProgress,
} from '../src/animations/bloomTimeline.ts';
import {
  DEFAULT_PHYSICS_CONFIG,
  createSpringBuffers,
  stepSpringSimulation,
} from '../src/animations/interactionAnimation.ts';
import { canTransition, transitionState } from '../src/components/Experience/ExperienceState.ts';
import { generateLily } from '../src/geometry/generateLily.ts';
import type { ParticleBufferData } from '../src/geometry/sampleSurface.ts';

function assertFiniteBuffer(label: string, buf: ParticleBufferData) {
  assert.ok(buf.count > 0, `${label} count must be > 0`);
  assert.equal(buf.positions.length, buf.count * 3);
  assert.equal(buf.closedPositions.length, buf.count * 3);
  assert.equal(buf.initialPositions.length, buf.count * 3);
  assert.equal(buf.colors.length, buf.count * 3);
  assert.equal(buf.sizes.length, buf.count);
  assert.equal(buf.seeds.length, buf.count);
  assert.equal(buf.params.length, buf.count * 4);

  for (let i = 0; i < buf.positions.length; i++) {
    assert.ok(Number.isFinite(buf.positions[i]), `${label} position[${i}] finite`);
    assert.ok(Number.isFinite(buf.closedPositions[i]), `${label} closed[${i}] finite`);
    assert.ok(Number.isFinite(buf.initialPositions[i]), `${label} initial[${i}] finite`);
    assert.ok(buf.colors[i] >= 0 && buf.colors[i] <= 1.01, `${label} color[${i}] in [0,1]`);
  }
}

test('generateLily produces 15,000 finite particles across all botanical organs', () => {
  const lily = generateLily(15000);
  const actualTotal =
    lily.stem.count +
    lily.leaves.count +
    lily.petals.reduce((sum, p) => sum + p.count, 0) +
    lily.stamens.count +
    lily.pistil.count;

  assert.equal(actualTotal, 15000);
  assert.equal(lily.petals.length, 6);

  assertFiniteBuffer('stem', lily.stem);
  assertFiniteBuffer('leaves', lily.leaves);
  lily.petals.forEach((p, idx) => assertFiniteBuffer(`petal-${idx}`, p));
  assertFiniteBuffer('stamens', lily.stamens);
  assertFiniteBuffer('pistil', lily.pistil);

  // Verify open petals span wider radially than closed bud petals
  const petal0 = lily.petals[0];
  let openSpread = 0;
  let closedSpread = 0;
  for (let i = 0; i < petal0.count; i++) {
    const i3 = i * 3;
    openSpread += Math.hypot(petal0.positions[i3], petal0.positions[i3 + 2]);
    closedSpread += Math.hypot(petal0.closedPositions[i3], petal0.closedPositions[i3 + 2]);
  }
  assert.ok(
    openSpread / petal0.count > (closedSpread / petal0.count) * 1.8,
    'open petal should flare significantly wider than closed bud',
  );
});

test('ExperienceState enforces valid transitions', () => {
  assert.equal(canTransition('INTRO', 'TEXT_INTERACTION'), true);
  assert.equal(canTransition('INTRO', 'INTERACTIVE'), false);
  assert.equal(canTransition('BLOOMED', 'INTERACTIVE'), true);
  assert.equal(transitionState('TEXT_DISSOLVE', 'FLOWER_FORMATION'), 'FLOWER_FORMATION');
  assert.throws(() => transitionState('INTRO', 'BLOOMED'));
});

test('Spring particle physics attracts, repulses, clamps, and returns smoothly', () => {
  const base = new Float32Array([0, 0, 0, 5, 5, 5]);
  const buffers = createSpringBuffers(2);
  const cursor = new THREE.Vector3(0.4, 0, 0);

  // Attract particle 0 (particle 1 is outside radius)
  for (let step = 0; step < 20; step++) {
    stepSpringSimulation(buffers, base, cursor, 'attract', DEFAULT_PHYSICS_CONFIG, 0.016);
  }
  assert.ok(buffers.offsets[0] > 0.05, 'particle 0 attracted toward +X cursor');
  assert.equal(buffers.offsets[3], 0, 'distant particle 1 unaffected');
  assert.ok(
    Math.hypot(buffers.offsets[0], buffers.offsets[1], buffers.offsets[2]) <=
      DEFAULT_PHYSICS_CONFIG.maxDisplacement + 1e-4,
  );

  // Release and verify spring returns toward 0
  const displacedX = buffers.offsets[0];
  for (let step = 0; step < 120; step++) {
    stepSpringSimulation(buffers, base, cursor, 'none', DEFAULT_PHYSICS_CONFIG, 0.016);
  }
  assert.ok(Math.abs(buffers.offsets[0]) < displacedX * 0.25, 'particle settles back toward rest');

  // Repulse particle 0 away from +X cursor -> moves negative X
  for (let step = 0; step < 20; step++) {
    stepSpringSimulation(buffers, base, cursor, 'repulse', DEFAULT_PHYSICS_CONFIG, 0.016);
  }
  assert.ok(buffers.offsets[0] < -0.05, 'particle 0 repulsed away from +X cursor');

  // Hover mode gently ripples particles with cursor velocity and returns on release
  const brushVel = new THREE.Vector3(0, 3.0, 0);
  for (let step = 0; step < 15; step++) {
    stepSpringSimulation(buffers, base, cursor, 'hover', DEFAULT_PHYSICS_CONFIG, 0.016, brushVel);
  }
  assert.ok(buffers.offsets[1] > 0.01, 'hover brush velocity ripples nearby particle along +Y');
});

test('createBloomTimeline drives all stage uniforms from 0 to 1', () => {
  const progress = createInitialBloomProgress();
  let bloomedCalled = false;
  let completeCalled = false;
  const tl = createBloomTimeline(progress, {
    onBloomed: () => {
      bloomedCalled = true;
    },
    onComplete: () => {
      completeCalled = true;
    },
  });

  // Seek to end of timeline
  tl.progress(1);
  assert.equal(progress.visibilityOpacity, 1);
  assert.equal(progress.stemGrowth, 1);
  assert.equal(progress.leafOpening, 1);
  assert.equal(progress.petalAssembly, 1);
  for (let i = 0; i < 6; i++) {
    assert.equal(progress.petalOpening[i], 1, `petal ${i} reaches 1`);
  }
  assert.equal(progress.stamenExtension, 1);
  assert.equal(progress.pistilFormation, 1);
  assert.equal(progress.settlement, 1);
  assert.ok(progress.cameraPolar < 0.6, 'camera sweeps up to overhead view');
  assert.equal(progress.cameraOverride, 0, 'camera override hands back to OrbitControls');
  assert.equal(bloomedCalled, true);
  assert.equal(completeCalled, true);
  tl.kill();
});

