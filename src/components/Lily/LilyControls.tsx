import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { BloomProgressState } from '../../animations/bloomTimeline';
import type { ParticleInteractionController } from '../../hooks/useParticleInteraction';

interface LilyControlsProps {
  enabled: boolean;
  bloomProgress: BloomProgressState;
  interaction: ParticleInteractionController;
}

export function LilyControls({ enabled, bloomProgress, interaction }: LilyControlsProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    interaction.setOrbitControls(controlsRef.current);
    return () => {
      interaction.setOrbitControls(null);
    };
  }, [interaction]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls || bloomProgress.cameraOverride < 0.5) return;

    const r = bloomProgress.cameraDistance;
    const phi = bloomProgress.cameraPolar;
    const theta = bloomProgress.cameraAzimuth;
    const ty = bloomProgress.cameraTargetY;
    const tz = bloomProgress.cameraTargetZ;

    controls.target.set(0, ty, tz);
    camera.position.set(
      r * Math.sin(phi) * Math.sin(theta),
      ty + r * Math.cos(phi),
      tz + r * Math.sin(phi) * Math.cos(theta),
    );
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={enabled}
      target={[0, 0.25, 0.08]}
      enablePan={false}
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.68}
      zoomSpeed={0.85}
      minDistance={2.4}
      maxDistance={9.2}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI * 0.72}
      onStart={() => {
        // Yield camera control immediately if user manually grabs the view
        bloomProgress.cameraOverride = 0;
      }}
      mouseButtons={{
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: undefined as unknown as THREE.MOUSE,
      }}
    />
  );
}
