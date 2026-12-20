import gsap from 'gsap';

export interface IntroDissolveState {
  dissolveProgress: number;
  cloudOpacity: number;
}

export function createInitialIntroState(): IntroDissolveState {
  return {
    dissolveProgress: 0,
    cloudOpacity: 0,
  };
}

/**
 * Synchronizes the typography particle dissolution toward the lily's base
 * with the start of the flower bloom timeline.
 */
export function createIntroDissolveTimeline(
  introState: IntroDissolveState,
  onStartFormation: () => void,
  onDissolveFinished: () => void,
): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true });

  tl.to(
    introState,
    {
      cloudOpacity: 1,
      duration: 0.45,
      ease: 'power2.out',
    },
    0,
  );

  tl.to(
    introState,
    {
      dissolveProgress: 1,
      duration: 2.35,
      ease: 'power3.inOut',
    },
    0.1,
  );

  // Begin flower formation seamlessly as text particles converge at the center
  tl.call(onStartFormation, undefined, 1.35);

  tl.to(
    introState,
    {
      cloudOpacity: 0,
      duration: 0.9,
      ease: 'power2.in',
    },
    1.75,
  );

  tl.call(onDissolveFinished, undefined, 2.65);

  return tl;
}
