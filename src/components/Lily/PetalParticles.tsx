import type { BloomProgressState } from '../../animations/bloomTimeline';
import type { ParticlePhysicsConfig } from '../../animations/interactionAnimation';
import type { ParticleBufferData } from '../../geometry/sampleSurface';
import type { ParticleInteractionController } from '../../hooks/useParticleInteraction';
import { ParticleOrgan } from './ParticleOrgan';

interface PetalParticlesProps {
  petalIndex: number;
  data: ParticleBufferData;
  bloomProgress: BloomProgressState;
  pointScale: number;
  interactionEnabled: boolean;
  interaction: ParticleInteractionController;
  physicsConfig: ParticlePhysicsConfig;
}

export function PetalParticles({
  petalIndex,
  data,
  bloomProgress,
  pointScale,
  interactionEnabled,
  interaction,
  physicsConfig,
}: PetalParticlesProps) {
  return (
    <ParticleOrgan
      data={data}
      partType={2}
      pointScale={pointScale}
      getAssembly={() => bloomProgress.petalAssembly}
      getProgress={() => bloomProgress.petalOpening[petalIndex] ?? 0}
      getSettle={() => bloomProgress.settlement}
      getOpacity={() => bloomProgress.visibilityOpacity}
      interactionEnabled={interactionEnabled}
      interaction={interaction}
      physicsConfig={physicsConfig}
    />
  );
}
