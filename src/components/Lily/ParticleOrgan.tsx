import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ParticleBufferData } from '../../geometry/sampleSurface';
import { FLOWER_RECEPTACLE } from '../../geometry/sampleSurface';
import {
  type ParticlePhysicsConfig,
  createSpringBuffers,
  resetSpringBuffers,
  stepSpringSimulation,
} from '../../animations/interactionAnimation';
import type { ParticleInteractionController } from '../../hooks/useParticleInteraction';
import particleVert from '../../shaders/particles/particle.vert?raw';
import particleFrag from '../../shaders/particles/particle.frag?raw';

export interface ParticleOrganProps {
  data: ParticleBufferData;
  partType: 0 | 1 | 2 | 3 | 4;
  pointScale: number;
  getAssembly: () => number;
  getProgress: () => number;
  getSettle: () => number;
  getOpacity: () => number;
  interactionEnabled: boolean;
  interaction: ParticleInteractionController;
  physicsConfig: ParticlePhysicsConfig;
}

export function ParticleOrgan({
  data,
  partType,
  pointScale,
  getAssembly,
  getProgress,
  getSettle,
  getOpacity,
  interactionEnabled,
  interaction,
  physicsConfig,
}: ParticleOrganProps) {
  const { gl } = useThree();
  const pointsRef = useRef<THREE.Points>(null);

  const springBuffers = useMemo(() => createSpringBuffers(data.count), [data]);

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    geom.setAttribute('aClosedPos', new THREE.BufferAttribute(data.closedPositions, 3));
    geom.setAttribute('aInitialPos', new THREE.BufferAttribute(data.initialPositions, 3));
    geom.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(data.sizes, 1));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(data.seeds, 1));
    geom.setAttribute('aParam', new THREE.BufferAttribute(data.params, 4));

    const offsetAttr = new THREE.BufferAttribute(springBuffers.offsets, 3);
    offsetAttr.setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('aOffset', offsetAttr);
    geom.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.2, 0), 4.6);
    return geom;
  }, [data, springBuffers]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: particleVert,
      fragmentShader: particleFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: gl.getPixelRatio() },
        uPointScale: { value: pointScale },
        uPartType: { value: partType },
        uAssemblyProgress: { value: 0 },
        uStageProgress: { value: 0 },
        uSettle: { value: 0 },
        uOpacity: { value: 0 },
        uReceptacle: { value: FLOWER_RECEPTACLE.clone() },
      },
    });
  }, [gl, partType]);

  useEffect(() => {
    material.uniforms.uPointScale.value = pointScale;
  }, [material, pointScale]);

  useEffect(() => {
    if (!interactionEnabled && springBuffers.active) {
      resetSpringBuffers(springBuffers);
      const attr = geometry.getAttribute('aOffset') as THREE.BufferAttribute;
      attr.needsUpdate = true;
    }
  }, [interactionEnabled, springBuffers, geometry]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const uniforms = material.uniforms;
    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uAssemblyProgress.value = getAssembly();
    uniforms.uStageProgress.value = getProgress();
    uniforms.uSettle.value = getSettle();
    uniforms.uOpacity.value = getOpacity();

    const activeMode = interactionEnabled ? interaction.modeRef.current : 'none';
    const moved = stepSpringSimulation(
      springBuffers,
      data.positions,
      interaction.cursorWorldRef.current,
      activeMode,
      physicsConfig,
      delta,
      interaction.cursorVelocityRef.current,
    );

    if (moved) {
      const attr = geometry.getAttribute('aOffset') as THREE.BufferAttribute;
      attr.needsUpdate = true;
    }
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}
