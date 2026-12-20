import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';

const LINES = [
  "Some things are beautiful but they are attained only after the thorns.",
  'And never let those thorns make you stop from blooming.',
] as const;

interface InteractiveTextProps {
  visible: boolean;
  dissolving: boolean;
  onUserInteracted: () => void;
  onComplete: (finalLine: string) => void;
  onSkip: () => void;
}

export function InteractiveText({
  visible,
  dissolving,
  onUserInteracted,
  onComplete,
  onSkip,
}: InteractiveTextProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const interactedRef = useRef(false);

  const currentLine = LINES[lineIndex];
  const characters = useMemo(() => Array.from(currentLine), [currentLine]);

  // Reset line state when intro becomes visible again (e.g. Replay)
  useEffect(() => {
    if (visible && !dissolving) {
      setLineIndex(0);
      setIsTransitioning(false);
      interactedRef.current = false;
    }
  }, [visible, dissolving]);

  // Entrance opacity + blur transition when line changes
  useEffect(() => {
    const el = lineRef.current;
    if (!el || !visible || dissolving) return;

    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      { opacity: 0, filter: 'blur(10px)', y: 12 },
      {
        opacity: 1,
        filter: 'blur(0px)',
        y: 0,
        duration: 1.15,
        ease: 'power2.out',
      },
    );
  }, [lineIndex, visible, dissolving]);

  // Dissolve fade-out synchronized with 3D particle cloud take-over
  useEffect(() => {
    const el = lineRef.current;
    if (!el || !dissolving) return;

    gsap.killTweensOf(el);
    gsap.to(el, {
      opacity: 0,
      filter: 'blur(8px)',
      scale: 1.02,
      duration: 0.45,
      ease: 'power2.in',
    });
  }, [dissolving]);

  // Cursor-reactive individual letter displacement
  useEffect(() => {
    if (!visible || dissolving) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactedRef.current) {
        interactedRef.current = true;
        onUserInteracted();
      }

      const radius = 140;
      for (const span of letterRefs.current) {
        if (!span) continue;
        const rect = span.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = cx - e.clientX;
        const dy = cy - e.clientY;
        const dist = Math.hypot(dx, dy);

        if (dist < radius && dist > 0.5) {
          const force = Math.pow(1 - dist / radius, 1.8) * 18;
          const tx = (dx / dist) * force;
          const ty = (dy / dist) * force;
          gsap.to(span, {
            x: tx,
            y: ty,
            opacity: 0.72 + 0.28 * (dist / radius),
            duration: 0.35,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        } else {
          gsap.to(span, {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [visible, dissolving, onUserInteracted, currentLine]);

  const handleAdvance = useCallback(() => {
    if (!visible || dissolving || isTransitioning) return;

    if (lineIndex < LINES.length - 1) {
      setIsTransitioning(true);
      const el = lineRef.current;
      if (el) {
        gsap.to(el, {
          opacity: 0,
          filter: 'blur(9px)',
          y: -10,
          duration: 0.65,
          ease: 'power2.in',
          onComplete: () => {
            letterRefs.current = [];
            setLineIndex((i) => i + 1);
            setIsTransitioning(false);
          },
        });
      }
    } else {
      onComplete(currentLine);
    }
  }, [visible, dissolving, isTransitioning, lineIndex, onComplete, currentLine]);

  // Automatically progress through the intro and trigger bloom without requiring clicks
  useEffect(() => {
    if (!visible || dissolving || isTransitioning) return;
    const delayMs = lineIndex === 0 ? 2700 : 2500;
    const timer = window.setTimeout(handleAdvance, delayMs);
    return () => window.clearTimeout(timer);
  }, [visible, dissolving, isTransitioning, lineIndex, handleAdvance]);

  if (!visible && !dissolving) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`intro-overlay ${dissolving ? 'intro-overlay--hidden' : ''}`}
      onClick={handleAdvance}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleAdvance();
        }
      }}
      aria-label="Interactive introduction text — click to continue"
    >
      <div className="intro-text-stage">
        <p ref={lineRef} className="intro-line">
          {characters.map((ch, idx) => (
            <span
              key={`${lineIndex}-${idx}`}
              ref={(el) => {
                letterRefs.current[idx] = el;
              }}
              className={`intro-letter ${ch === ' ' ? 'intro-letter--space' : ''}`}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          ))}
        </p>
        <p
          className="intro-prompt"
          style={{ opacity: isTransitioning || dissolving ? 0 : 0.72 }}
        >
          {lineIndex === 0 ? 'Click anywhere to continue' : 'Click to bloom'}
        </p>
      </div>

      {!dissolving && (
        <button
          type="button"
          className="intro-skip"
          onClick={(e) => {
            e.stopPropagation();
            onSkip();
          }}
        >
          Skip Intro
        </button>
      )}
    </div>
  );
}
