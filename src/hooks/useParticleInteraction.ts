import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ParticleInteractionMode } from '../animations/interactionAnimation';

export type ControlTool = 'sculpt' | 'orbit';

export interface ParticleInteractionController {
  modeRef: React.MutableRefObject<ParticleInteractionMode>;
  cursorWorldRef: React.MutableRefObject<THREE.Vector3>;
  cursorVelocityRef: React.MutableRefObject<THREE.Vector3>;
  updatePointerWorld: (camera: THREE.Camera) => void;
  setOrbitControls: (controls: { enabled: boolean } | null) => void;
}

const FLOWER_CENTER = new THREE.Vector3(0, 0.2, 0);
const FLOWER_HIT_RADIUS = 2.25;
const HOVER_IDLE_MS = 180;

export function useParticleInteraction(
  enabled: boolean,
  controlTool: ControlTool,
  domElement: HTMLElement | null,
): ParticleInteractionController {
  const modeRef = useRef<ParticleInteractionMode>('none');
  const cursorWorldRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.2, 0));
  const prevCursorWorldRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.2, 0));
  const cursorVelocityRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const ndcRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const pointerDownModeRef = useRef<ParticleInteractionMode>('none');
  const isOrbitDraggingRef = useRef(false);
  const hoverActiveRef = useRef(false);
  const hoverTimerRef = useRef<number | null>(null);
  const hasWorldSampleRef = useRef(false);

  const raycasterRef = useRef(new THREE.Raycaster());
  const planeRef = useRef(new THREE.Plane());
  const planeNormalRef = useRef(new THREE.Vector3());
  const hitPointRef = useRef(new THREE.Vector3());
  const cameraRef = useRef<THREE.Camera | null>(null);
  const orbitRef = useRef<{ enabled: boolean } | null>(null);

  const setOrbitControls = useCallback((controls: { enabled: boolean } | null) => {
    orbitRef.current = controls;
  }, []);

  const updatePointerWorld = useCallback((camera: THREE.Camera) => {
    cameraRef.current = camera;
    const active = pointerDownModeRef.current !== 'none' || hoverActiveRef.current;
    if (!active) {
      cursorVelocityRef.current.multiplyScalar(0.8);
      hasWorldSampleRef.current = false;
      return;
    }

    raycasterRef.current.setFromCamera(ndcRef.current, camera);
    camera.getWorldDirection(planeNormalRef.current).negate();
    planeRef.current.setFromNormalAndCoplanarPoint(planeNormalRef.current, FLOWER_CENTER);
    if (raycasterRef.current.ray.intersectPlane(planeRef.current, hitPointRef.current)) {
      if (hasWorldSampleRef.current) {
        cursorVelocityRef.current
          .subVectors(hitPointRef.current, prevCursorWorldRef.current)
          .multiplyScalar(28)
          .clampLength(0, 6);
      } else {
        cursorVelocityRef.current.set(0, 0, 0);
        hasWorldSampleRef.current = true;
      }
      prevCursorWorldRef.current.copy(hitPointRef.current);
      cursorWorldRef.current.copy(hitPointRef.current);
    }
  }, []);

  useEffect(() => {
    if (!domElement) return;

    const clearHoverTimer = () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      ndcRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndcRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (enabled) {
        e.preventDefault();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!enabled) return;
      updateNdc(e.clientX, e.clientY);
      clearHoverTimer();
      hoverActiveRef.current = false;

      // Right-click always repulses particles without disturbing orbit controls
      if (e.button === 2) {
        pointerDownModeRef.current = 'repulse';
        modeRef.current = 'repulse';
        isOrbitDraggingRef.current = false;
        if (orbitRef.current) orbitRef.current.enabled = false;
        return;
      }

      // Left-click or touch
      if (e.button === 0) {
        if (controlTool === 'orbit') {
          if (orbitRef.current) orbitRef.current.enabled = true;
          pointerDownModeRef.current = 'none';
          isOrbitDraggingRef.current = true;
          modeRef.current = 'none';
          return;
        }

        // In sculpt mode, capture drag if the cursor ray intersects near the lily's 3D volume;
        // dragging outside the flower seamlessly orbits the camera.
        let isOnFlower = true;
        if (cameraRef.current) {
          raycasterRef.current.setFromCamera(ndcRef.current, cameraRef.current);
          const rayDist = raycasterRef.current.ray.distanceToPoint(FLOWER_CENTER);
          isOnFlower = rayDist < FLOWER_HIT_RADIUS;
        }
        if (isOnFlower) {
          pointerDownModeRef.current = 'attract';
          modeRef.current = 'attract';
          isOrbitDraggingRef.current = false;
          if (orbitRef.current) orbitRef.current.enabled = false;
        } else {
          pointerDownModeRef.current = 'none';
          isOrbitDraggingRef.current = true;
          modeRef.current = 'none';
          if (orbitRef.current) orbitRef.current.enabled = true;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!enabled) return;
      updateNdc(e.clientX, e.clientY);

      if (pointerDownModeRef.current !== 'none') {
        modeRef.current = pointerDownModeRef.current;
        return;
      }

      // Do not disturb particles while actively dragging to orbit the camera
      if (isOrbitDraggingRef.current) {
        return;
      }

      // Mouse hover ripples particles softly even in Orbit mode
      hoverActiveRef.current = true;
      modeRef.current = 'hover';
      clearHoverTimer();
      hoverTimerRef.current = window.setTimeout(() => {
        hoverActiveRef.current = false;
        if (pointerDownModeRef.current === 'none') {
          modeRef.current = 'none';
        }
      }, HOVER_IDLE_MS);
    };

    const endInteraction = () => {
      clearHoverTimer();
      pointerDownModeRef.current = 'none';
      isOrbitDraggingRef.current = false;
      hoverActiveRef.current = false;
      modeRef.current = 'none';
      if (orbitRef.current) {
        orbitRef.current.enabled = true;
      }
    };

    domElement.addEventListener('contextmenu', onContextMenu);
    domElement.addEventListener('pointerdown', onPointerDown);
    domElement.addEventListener('pointerleave', endInteraction);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endInteraction);
    window.addEventListener('pointercancel', endInteraction);

    return () => {
      clearHoverTimer();
      domElement.removeEventListener('contextmenu', onContextMenu);
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('pointerleave', endInteraction);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endInteraction);
      window.removeEventListener('pointercancel', endInteraction);
    };
  }, [domElement, enabled, controlTool]);

  return {
    modeRef,
    cursorWorldRef,
    cursorVelocityRef,
    updatePointerWorld,
    setOrbitControls,
  };
}
