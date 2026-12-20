export type ExperienceState =
  | 'INTRO'
  | 'TEXT_INTERACTION'
  | 'TEXT_DISSOLVE'
  | 'FLOWER_FORMATION'
  | 'BLOOMED'
  | 'INTERACTIVE';

export const ALLOWED_TRANSITIONS: Record<ExperienceState, readonly ExperienceState[]> = {
  INTRO: ['TEXT_INTERACTION', 'TEXT_DISSOLVE', 'FLOWER_FORMATION'],
  TEXT_INTERACTION: ['TEXT_DISSOLVE', 'INTRO'],
  TEXT_DISSOLVE: ['FLOWER_FORMATION', 'INTRO'],
  FLOWER_FORMATION: ['BLOOMED', 'INTRO', 'TEXT_DISSOLVE'],
  BLOOMED: ['INTERACTIVE', 'FLOWER_FORMATION', 'INTRO'],
  INTERACTIVE: ['FLOWER_FORMATION', 'INTRO'],
};

export function canTransition(from: ExperienceState, to: ExperienceState): boolean {
  if (from === to) return false;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionState(
  current: ExperienceState,
  next: ExperienceState,
): ExperienceState {
  if (!canTransition(current, next)) {
    throw new Error(`Invalid state transition: ${current} -> ${next}`);
  }
  return next;
}

export function isInteractionEnabled(state: ExperienceState): boolean {
  return state === 'INTERACTIVE' || state === 'BLOOMED';
}
