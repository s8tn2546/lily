import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  createBloomTimeline,
  createInitialBloomProgress,
  resetBloomProgress,
} from '../../animations/bloomTimeline';
import {
  DEFAULT_PHYSICS_CONFIG,
  type ParticlePhysicsConfig,
} from '../../animations/interactionAnimation';
import {
  createInitialIntroState,
  createIntroDissolveTimeline,
} from '../../animations/introTimeline';
import { generateLily } from '../../geometry/generateLily';
import { useExperienceState } from '../../hooks/useExperienceState';
import { type ControlTool, useParticleInteraction } from '../../hooks/useParticleInteraction';
import { PALETTE } from '../../utils/colors';
import { IntroScene } from '../Introduction/IntroScene';
import { InteractiveText } from '../Introduction/InteractiveText';
import { LilyScene } from '../Lily/LilyScene';

const FINAL_INTRO_LINE = 'And some things deserve to bloom.';

function getInitialParticleCount(): number {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 7500;
  }
  return 15000;
}

export function Experience() {
  const { state, transition, resetToIntro, canInteract } = useExperienceState('INTRO');
  const [particleCount, setParticleCount] = useState<number>(getInitialParticleCount);
  const [controlTool, setControlTool] = useState<ControlTool>('orbit');
  const [stageLabel, setStageLabel] = useState<string>('');
  const [physicsConfig, setPhysicsConfig] = useState<ParticlePhysicsConfig>(DEFAULT_PHYSICS_CONFIG);
  const [canvasEl, setCanvasEl] = useState<HTMLElement | null>(null);

  const bloomProgressRef = useRef(createInitialBloomProgress());
  const introStateRef = useRef(createInitialIntroState());
  const introTlRef = useRef<gsap.core.Timeline | null>(null);
  const bloomTlRef = useRef<gsap.core.Timeline | null>(null);

  const lily = useMemo(() => generateLily(particleCount), [particleCount]);

  // Scale particle size slightly based on viewport and density
  const pointScale = useMemo(() => {
    const densityFactor = Math.sqrt(15000 / particleCount);
    return 1.15 * Math.min(1.45, Math.max(0.85, densityFactor));
  }, [particleCount]);

  const interaction = useParticleInteraction(canInteract, controlTool, canvasEl);

  const killTimelines = useCallback(() => {
    introTlRef.current?.kill();
    introTlRef.current = null;
    bloomTlRef.current?.kill();
    bloomTlRef.current = null;
  }, []);

  const startBloomSequence = useCallback(() => {
    bloomTlRef.current?.kill();
    resetBloomProgress(bloomProgressRef.current);

    const tl = createBloomTimeline(bloomProgressRef.current, {
      onStageLabel: (label) => setStageLabel(label),
      onBloomed: () => {
        transition('BLOOMED');
      },
      onComplete: () => {
        transition('INTERACTIVE');
      },
    });
    bloomTlRef.current = tl;
    tl.play(0);
  }, [transition]);

  const handleIntroComplete = useCallback(() => {
    if (!transition('TEXT_DISSOLVE')) return;

    killTimelines();
    introStateRef.current.dissolveProgress = 0;
    introStateRef.current.cloudOpacity = 0;

    const introTl = createIntroDissolveTimeline(
      introStateRef.current,
      () => {
        transition('FLOWER_FORMATION');
        startBloomSequence();
      },
      () => {
        // Cloud faded cleanly into rising stem
      },
    );
    introTlRef.current = introTl;
    introTl.play(0);
  }, [killTimelines, startBloomSequence, transition]);

  const handleSkipIntro = useCallback(() => {
    killTimelines();
    introStateRef.current.cloudOpacity = 0;
    if (transition('FLOWER_FORMATION')) {
      startBloomSequence();
    }
  }, [killTimelines, startBloomSequence, transition]);

  const handleReplayBloom = useCallback(() => {
    killTimelines();
    introStateRef.current.cloudOpacity = 0;
    if (state === 'FLOWER_FORMATION' || transition('FLOWER_FORMATION')) {
      startBloomSequence();
    }
  }, [killTimelines, startBloomSequence, state, transition]);

  const handleReplayIntro = useCallback(() => {
    killTimelines();
    resetBloomProgress(bloomProgressRef.current);
    introStateRef.current.dissolveProgress = 0;
    introStateRef.current.cloudOpacity = 0;
    setStageLabel('');
    resetToIntro();
  }, [killTimelines, resetToIntro]);

  useEffect(() => {
    return () => {
      killTimelines();
    };
  }, [killTimelines]);

  const isIntroVisible = state === 'INTRO' || state === 'TEXT_INTERACTION';
  const isDissolving = state === 'TEXT_DISSOLVE';
  const showHud = !isIntroVisible && !isDissolving;
  const orbitEnabled = !isIntroVisible && !isDissolving;

  return (
    <div className="experience-root">
      <div className="canvas-layer">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [1.47, -0.85, 6.01], fov: 42, near: 0.1, far: 50 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            setCanvasEl(gl.domElement);
          }}
        >
          <color attach="background" args={[PALETTE.background]} />

          <IntroScene
            finalText={FINAL_INTRO_LINE}
            introState={introStateRef.current}
            dissolveActive={isDissolving || state === 'FLOWER_FORMATION'}
          />

          <LilyScene
            lily={lily}
            bloomProgress={bloomProgressRef.current}
            pointScale={pointScale}
            orbitEnabled={orbitEnabled}
            interactionEnabled={canInteract}
            interaction={interaction}
            physicsConfig={physicsConfig}
          />
        </Canvas>
      </div>

      <InteractiveText
        visible={isIntroVisible}
        dissolving={isDissolving}
        onUserInteracted={() => transition('TEXT_INTERACTION')}
        onComplete={handleIntroComplete}
        onSkip={handleSkipIntro}
      />

      {showHud && (
        <div className="hud-chrome">
          <div className="hud-top">
            <div className="hud-title-group">
              <div className="hud-title">LILIUM</div>
              <div className="hud-subtitle">
                {stageLabel || 'Lilium orientalis · Particle Sculpture'}
              </div>
            </div>

            <div className="hud-controls">
              {canInteract && (
                <>
                  <button
                    type="button"
                    className={`hud-btn ${controlTool === 'sculpt' ? 'hud-btn--active' : ''}`}
                    onClick={() => setControlTool('sculpt')}
                  >
                    Sculpt
                  </button>
                  <button
                    type="button"
                    className={`hud-btn ${controlTool === 'orbit' ? 'hud-btn--active' : ''}`}
                    onClick={() => setControlTool('orbit')}
                  >
                    Orbit
                  </button>
                </>
              )}
              <button type="button" className="hud-btn" onClick={handleReplayBloom}>
                Replay Bloom
              </button>
              <button type="button" className="hud-btn" onClick={handleReplayIntro}>
                Replay Intro
              </button>
            </div>
          </div>

          <div className="hud-bottom">
            <div className="hud-hints">
              {canInteract ? (
                <>
                  <span className="hud-hint">
                    <strong>Move mouse</strong> Ripple
                  </span>
                  <span className="hud-hint">
                    <strong>Left drag</strong> {controlTool === 'orbit' ? 'Orbit camera' : 'Attract'}
                  </span>
                  <span className="hud-hint">
                    <strong>Right drag</strong> Repulse
                  </span>
                  <span className="hud-hint">
                    <strong>Scroll</strong> Zoom
                  </span>
                </>
              ) : (
                <span className="hud-hint">Blooming in progress — drag or scroll to explore</span>
              )}
            </div>

            <div className="hud-settings">
              <label>
                Particles{' '}
                <select
                  value={particleCount}
                  onChange={(e) => setParticleCount(Number(e.target.value))}
                  aria-label="Particle count"
                >
                  <option value={7500}>7.5k (Mobile)</option>
                  <option value={15000}>15k (Standard)</option>
                  <option value={24000}>24k (Dense)</option>
                </select>
              </label>

              {canInteract && (
                <>
                  <label>
                    Radius{' '}
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={physicsConfig.radius}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          radius: Number(e.target.value),
                        }))
                      }
                    />
                  </label>
                  <label>
                    Force{' '}
                    <input
                      type="range"
                      min={2}
                      max={14}
                      step={0.5}
                      value={physicsConfig.strength}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          strength: Number(e.target.value),
                        }))
                      }
                    />
                  </label>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
