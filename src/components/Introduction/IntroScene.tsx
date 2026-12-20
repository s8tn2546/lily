import type { IntroDissolveState } from '../../animations/introTimeline';
import { TextDissolve } from './TextDissolve';

interface IntroSceneProps {
  finalText: string;
  introState: IntroDissolveState;
  dissolveActive: boolean;
}

export function IntroScene({ finalText, introState, dissolveActive }: IntroSceneProps) {
  return <TextDissolve text={finalText} introState={introState} active={dissolveActive} />;
}
