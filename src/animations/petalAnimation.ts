export interface PetalTimingConfig {
  petalIndex: number;
  delay: number;
  duration: number;
  ease: string;
}

/**
 * Staggered opening schedule for the six Oriental lily petals:
 * Pair 1 (petals 1 & 4 -> indices 0 & 3) begins opening first,
 * Pair 2 (petals 2 & 5 -> indices 1 & 4) follows,
 * Pair 3 (petals 3 & 6 -> indices 2 & 5) completes the corolla.
 */
export const PETAL_OPENING_CONFIG: readonly PetalTimingConfig[] = [
  { petalIndex: 0, delay: 0.0, duration: 2.35, ease: 'power2.inOut' },
  { petalIndex: 3, delay: 0.1, duration: 2.4, ease: 'power2.inOut' },
  { petalIndex: 1, delay: 0.55, duration: 2.45, ease: 'sine.inOut' },
  { petalIndex: 4, delay: 0.66, duration: 2.5, ease: 'sine.inOut' },
  { petalIndex: 2, delay: 1.08, duration: 2.55, ease: 'power3.out' },
  { petalIndex: 5, delay: 1.2, duration: 2.6, ease: 'power3.out' },
];
