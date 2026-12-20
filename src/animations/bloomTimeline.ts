import gsap from 'gsap';
import { PETAL_OPENING_CONFIG } from './petalAnimation';

export interface BloomProgressState {
  stemGrowth: number;
  leafOpening: number;
  petalAssembly: number;
  petalOpening: [number, number, number, number, number, number];
  stamenExtension: number;
  pistilFormation: number;
  settlement: number;
  visibilityOpacity: number;
  cameraDistance: number;
  cameraPolar: number;
  cameraAzimuth: number;
  cameraTargetY: number;
  cameraTargetZ: number;
  cameraOverride: number;
}

export function createInitialBloomProgress(): BloomProgressState {
  return {
    stemGrowth: 0,
    leafOpening: 0,
    petalAssembly: 0,
    petalOpening: [0, 0, 0, 0, 0, 0],
    stamenExtension: 0,
    pistilFormation: 0,
    settlement: 0,
    visibilityOpacity: 0,
    cameraDistance: 6.2,
    cameraPolar: 1.62,
    cameraAzimuth: 0.24,
    cameraTargetY: -0.55,
    cameraTargetZ: 0,
    cameraOverride: 0,
  };
}

export function resetBloomProgress(state: BloomProgressState): void {
  state.stemGrowth = 0;
  state.leafOpening = 0;
  state.petalAssembly = 0;
  state.petalOpening.fill(0);
  state.stamenExtension = 0;
  state.pistilFormation = 0;
  state.settlement = 0;
  state.visibilityOpacity = 0;
  state.cameraDistance = 6.2;
  state.cameraPolar = 1.62;
  state.cameraAzimuth = 0.24;
  state.cameraTargetY = -0.55;
  state.cameraTargetZ = 0;
  state.cameraOverride = 1;
}

export interface BloomTimelineCallbacks {
  onStageLabel?: (label: string) => void;
  onBloomed?: () => void;
  onComplete?: () => void;
}

/**
 * Orchestrates the multi-stage Oriental lily bloom and a cinematic crane camera
 * sweep from a low stem-level angle up to an elevated overhead view as the corolla opens.
 */
export function createBloomTimeline(
  progress: BloomProgressState,
  callbacks: BloomTimelineCallbacks = {},
): gsap.core.Timeline {
  const tl = gsap.timeline({
    paused: true,
    onComplete: () => {
      progress.cameraOverride = 0;
      callbacks.onComplete?.();
    },
  });

  progress.cameraOverride = 1;

  // Fade flower particles in softly as formation begins
  tl.to(
    progress,
    {
      visibilityOpacity: 1,
      duration: 0.9,
      ease: 'power2.out',
      onStart: () => callbacks.onStageLabel?.('Stage I · Stem Rising'),
    },
    0,
  );

  // Stage 1: Stem growth (bottom-to-top)
  tl.to(
    progress,
    {
      stemGrowth: 1,
      duration: 2.3,
      ease: 'power2.inOut',
    },
    0.05,
  );

  // Cinematic camera phase 1: glide upward along the emerging stem & leaves
  tl.to(
    progress,
    {
      cameraDistance: 5.65,
      cameraPolar: 1.24,
      cameraAzimuth: 0.08,
      cameraTargetY: 0.0,
      cameraTargetZ: 0.04,
      duration: 2.6,
      ease: 'power2.inOut',
    },
    0.15,
  );

  // Stage 2: Leaves emerge folded from stem and unfold outward
  tl.to(
    progress,
    {
      leafOpening: 1,
      duration: 2.4,
      ease: 'power2.out',
      onStart: () => callbacks.onStageLabel?.('Stage II · Leaves Unfurling'),
    },
    1.15,
  );

  // Gather upper flower particles into the closed bud at the stem apex
  tl.to(
    progress,
    {
      petalAssembly: 1,
      duration: 1.7,
      ease: 'power3.inOut',
    },
    1.35,
  );

  // Stage 3: Staggered petal opening (1&4 -> 2&5 -> 3&6)
  const petalStart = 2.85;
  tl.call(() => callbacks.onStageLabel?.('Stage III · Corolla Opening'), undefined, petalStart);

  for (const cfg of PETAL_OPENING_CONFIG) {
    tl.to(
      progress.petalOpening,
      {
        [cfg.petalIndex]: 1,
        duration: cfg.duration,
        ease: cfg.ease,
      },
      petalStart + cfg.delay,
    );
  }

  // Cinematic camera phase 2: sweep to elevated overhead angle looking into the blooming corolla
  tl.to(
    progress,
    {
      cameraDistance: 4.95,
      cameraPolar: 0.42,
      cameraAzimuth: -0.22,
      cameraTargetY: 0.42,
      cameraTargetZ: 0.14,
      duration: 5.05,
      ease: 'power2.inOut',
    },
    2.75,
  );

  // Stage 4: Stamens extend outward and pollen materializes
  tl.to(
    progress,
    {
      stamenExtension: 1,
      duration: 2.0,
      ease: 'power2.out',
      onStart: () => callbacks.onStageLabel?.('Stage IV · Stamens Extending'),
    },
    4.65,
  );

  // Stage 5: Central pistil forms after petals and stamens
  tl.to(
    progress,
    {
      pistilFormation: 1,
      duration: 1.6,
      ease: 'sine.inOut',
      onStart: () => callbacks.onStageLabel?.('Stage V · Pistil Emerging'),
    },
    5.45,
  );

  // Stage 6: Final organic settlement & subtle luminance
  tl.to(
    progress,
    {
      settlement: 1,
      duration: 1.5,
      ease: 'sine.out',
      onStart: () => {
        callbacks.onStageLabel?.('Stage VI · In Full Bloom');
        callbacks.onBloomed?.();
      },
    },
    6.4,
  );

  return tl;
}
