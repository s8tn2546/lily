import { useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { IntroDissolveState } from '../../animations/introTimeline';
import { THREE_COLORS } from '../../utils/colors';
import { createRng } from '../../utils/random';

const DISSOLVE_VERT = /* glsl */ `
attribute vec3 aTarget;
attribute vec3 aColor;
attribute float aSeed;

uniform float uProgress;
uniform float uOpacity;
uniform float uPixelRatio;
uniform float uTime;

varying vec3 vColor;
varying float vAlpha;

void main() {
  float delay = aSeed * 0.28;
  float t = clamp((uProgress - delay) / 0.72, 0.0, 1.0);
  float easeT = t * t * (3.0 - 2.0 * t);

  // Spiral drift while flying toward the lily's stem & bud center
  float arc = sin(easeT * 3.14159265);
  float swirl = aSeed * 6.283185 + easeT * 3.4;
  vec3 pos = mix(position, aTarget, easeT);
  pos.x += cos(swirl) * arc * 0.34;
  pos.y += sin(easeT * 3.14159265) * (0.25 + aSeed * 0.25);
  pos.z += sin(swirl) * arc * 0.38;

  // Gentle pre-dissolve shimmer
  pos.y += sin(uTime * 1.5 + aSeed * 12.0) * 0.015 * (1.0 - easeT);

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = (1.6 + 1.8 * aSeed) * uPixelRatio * (16.0 / max(1.0, -mvPosition.z));

  vColor = mix(aColor, vec3(0.43, 0.67, 0.46), easeT * 0.45);
  vAlpha = uOpacity * (1.0 - smoothstep(0.75, 1.0, easeT));
}
`;

const DISSOLVE_FRAG = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.005) discard;
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;
  float glow = exp(-d * d * 4.8);
  gl_FragColor = vec4(vColor, vAlpha * glow * 0.72);
}
`;

interface TextDissolveProps {
  text: string;
  introState: IntroDissolveState;
  active: boolean;
}

/**
 * Samples the closing typography line on an offscreen 2D canvas into 3D particles
 * that dissolve and spiral into the lily's base as the bloom begins.
 */
function sampleTextToParticles(text: string, maxParticles = 2400) {
  const width = 960;
  const height = 180;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const positions = new Float32Array(maxParticles * 3);
  const targets = new Float32Array(maxParticles * 3);
  const colors = new Float32Array(maxParticles * 3);
  const seeds = new Float32Array(maxParticles);

  const rng = createRng(909);

  if (!ctx) {
    return { count: 0, positions, targets, colors, seeds };
  }

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '300 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(text, width / 2, height / 2);

  const img = ctx.getImageData(0, 0, width, height).data;
  const coords: Array<[number, number]> = [];
  const stride = 2;
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const alpha = img[(y * width + x) * 4 + 3];
      if (alpha > 90) {
        coords.push([x, y]);
      }
    }
  }

  const count = Math.min(maxParticles, coords.length);
  const worldScaleX = 3.2 / width;
  const worldScaleY = 0.72 / height;
  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const sampleIdx = Math.floor((i / count) * coords.length);
    const [px, py] = coords[sampleIdx];
    const i3 = i * 3;

    positions[i3] = (px - width / 2) * worldScaleX + (rng() - 0.5) * 0.012;
    positions[i3 + 1] = -(py - height / 2) * worldScaleY + 0.05 + (rng() - 0.5) * 0.012;
    positions[i3 + 2] = 0.4 + (rng() - 0.5) * 0.08;

    // Converge toward the lily's lower stem & bud column
    targets[i3] = (rng() - 0.5) * 0.24;
    targets[i3 + 1] = -2.1 + rng() * 2.1;
    targets[i3 + 2] = (rng() - 0.5) * 0.24;

    tempColor.copy(THREE_COLORS.highlightWhite).lerp(THREE_COLORS.lightPink, rng() * 0.7);
    colors[i3] = tempColor.r;
    colors[i3 + 1] = tempColor.g;
    colors[i3 + 2] = tempColor.b;

    seeds[i] = rng();
  }

  return { count, positions, targets, colors, seeds };
}

export function TextDissolve({ text, introState, active }: TextDissolveProps) {
  const { gl } = useThree();
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) setFontsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const geometry = useMemo(() => {
    const sampled = sampleTextToParticles(text);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.BufferAttribute(sampled.positions.subarray(0, sampled.count * 3), 3),
    );
    geom.setAttribute(
      'aTarget',
      new THREE.BufferAttribute(sampled.targets.subarray(0, sampled.count * 3), 3),
    );
    geom.setAttribute(
      'aColor',
      new THREE.BufferAttribute(sampled.colors.subarray(0, sampled.count * 3), 3),
    );
    geom.setAttribute(
      'aSeed',
      new THREE.BufferAttribute(sampled.seeds.subarray(0, sampled.count), 1),
    );
    return geom;
  }, [text, fontsLoaded]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: DISSOLVE_VERT,
      fragmentShader: DISSOLVE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: gl.getPixelRatio() },
        uTime: { value: 0 },
      },
    });
  }, [gl]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    material.uniforms.uProgress.value = introState.dissolveProgress;
    material.uniforms.uOpacity.value = active ? introState.cloudOpacity : 0;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
    material.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (!active) return null;

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
