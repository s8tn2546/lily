import { useFrame, useThree } from '@react-three/fiber';
import type { BloomProgressState } from '../../animations/bloomTimeline';
import type { ParticlePhysicsConfig } from '../../animations/interactionAnimation';
import type { LilyGeometryData } from '../../geometry/generateLily';
import type { ParticleInteractionController } from '../../hooks/useParticleInteraction';
import { LilyControls } from './LilyControls';
import { LilyParticles } from './LilyParticles';

interface LilySceneProps {
  lily: LilyGeometryData;
  bloomProgress: BloomProgressState;
  pointScale: number;
  orbitEnabled: boolean;
  interactionEnabled: boolean;
  interaction: ParticleInteractionController;
  physicsConfig: ParticlePhysicsConfig;
}

export function LilyScene({
  lily,
  bloomProgress,
  pointScale,
  orbitEnabled,
  interactionEnabled,
  interaction,
  physicsConfig,
}: LilySceneProps) {
  const { camera } = useThree();

  useFrame(() => {
    interaction.updatePointerWorld(camera);
  });

  return (
    <>
      <LilyParticles
        lily={lily}
        bloomProgress={bloomProgress}
        pointScale={pointScale}
        interactionEnabled={interactionEnabled}
        interaction={interaction}
        physicsConfig={physicsConfig}
      />
      <LilyControls
        enabled={orbitEnabled}
        bloomProgress={bloomProgress}
        interaction={interaction}
      />
    </>
  );
}
