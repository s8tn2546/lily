import type { BloomProgressState } from '../../animations/bloomTimeline';
import type { ParticlePhysicsConfig } from '../../animations/interactionAnimation';
import type { ParticleBufferData } from '../../geometry/sampleSurface';
import type { ParticleInteractionController } from '../../hooks/useParticleInteraction';
import { ParticleOrgan } from './ParticleOrgan';

interface OrganProps {
  data: ParticleBufferData;
  bloomProgress: BloomProgressState;
  pointScale: number;
  interactionEnabled: boolean;
  interaction: ParticleInteractionController;
  physicsConfig: ParticlePhysicsConfig;
}

export function LeafParticles({
  data,
  bloomProgress,
  pointScale,
  interactionEnabled,
  interaction,
  physicsConfig,
}: OrganProps) {
  return (
    <ParticleOrgan
      data={data}
      partType={1}
      pointScale={pointScale}
      getAssembly={() => bloomProgress.leafOpening}
      getProgress={() => bloomProgress.leafOpening}
      getSettle={() => bloomProgress.settlement}
      getOpacity={() => bloomProgress.visibilityOpacity}
      interactionEnabled={interactionEnabled}
      interaction={interaction}
      physicsConfig={physicsConfig}
    />
  );
}
