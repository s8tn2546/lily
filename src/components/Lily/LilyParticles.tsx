import type { BloomProgressState } from '../../animations/bloomTimeline';
import type { ParticlePhysicsConfig } from '../../animations/interactionAnimation';
import type { LilyGeometryData } from '../../geometry/generateLily';
import type { ParticleInteractionController } from '../../hooks/useParticleInteraction';
import { LeafParticles } from './LeafParticles';
import { PetalParticles } from './PetalParticles';
import { PistilParticles } from './PistilParticles';
import { StamenParticles } from './StamenParticles';
import { StemParticles } from './StemParticles';

interface LilyParticlesProps {
  lily: LilyGeometryData;
  bloomProgress: BloomProgressState;
  pointScale: number;
  interactionEnabled: boolean;
  interaction: ParticleInteractionController;
  physicsConfig: ParticlePhysicsConfig;
}

export function LilyParticles({
  lily,
  bloomProgress,
  pointScale,
  interactionEnabled,
  interaction,
  physicsConfig,
}: LilyParticlesProps) {
  return (
    <group>
      <StemParticles
        data={lily.stem}
        bloomProgress={bloomProgress}
        pointScale={pointScale}
        interactionEnabled={interactionEnabled}
        interaction={interaction}
        physicsConfig={physicsConfig}
      />
      <LeafParticles
        data={lily.leaves}
        bloomProgress={bloomProgress}
        pointScale={pointScale}
        interactionEnabled={interactionEnabled}
        interaction={interaction}
        physicsConfig={physicsConfig}
      />
      {lily.petals.map((petalData, index) => (
        <PetalParticles
          key={index}
          petalIndex={index}
          data={petalData}
          bloomProgress={bloomProgress}
          pointScale={pointScale}
          interactionEnabled={interactionEnabled}
          interaction={interaction}
          physicsConfig={physicsConfig}
        />
      ))}
      <StamenParticles
        data={lily.stamens}
        bloomProgress={bloomProgress}
        pointScale={pointScale}
        interactionEnabled={interactionEnabled}
        interaction={interaction}
        physicsConfig={physicsConfig}
      />
      <PistilParticles
        data={lily.pistil}
        bloomProgress={bloomProgress}
        pointScale={pointScale}
        interactionEnabled={interactionEnabled}
        interaction={interaction}
        physicsConfig={physicsConfig}
      />
    </group>
  );
}
