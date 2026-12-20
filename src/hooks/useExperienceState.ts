import { useCallback, useRef, useState } from 'react';
import {
  canTransition,
  type ExperienceState,
  isInteractionEnabled,
} from '../components/Experience/ExperienceState';

export function useExperienceState(initial: ExperienceState = 'INTRO') {
  const [state, setState] = useState<ExperienceState>(initial);
  const stateRef = useRef<ExperienceState>(initial);

  const transition = useCallback((next: ExperienceState): boolean => {
    const prev = stateRef.current;
    if (!canTransition(prev, next)) {
      return false;
    }
    stateRef.current = next;
    setState(next);
    return true;
  }, []);

  const resetToIntro = useCallback(() => {
    stateRef.current = 'INTRO';
    setState('INTRO');
  }, []);

  return {
    state,
    stateRef,
    transition,
    resetToIntro,
    canInteract: isInteractionEnabled(state),
  };
}
