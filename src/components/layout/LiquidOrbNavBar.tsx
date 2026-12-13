import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export interface LiquidNavSlot {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  onAction?: () => void;
  isPrimaryAction?: boolean;
  showDot?: boolean;
  ariaLabel?: string;
}

interface LiquidOrbNavBarProps {
  slots: LiquidNavSlot[];
  activeIndex: number;
}

const BAR_HEIGHT = 70;
const CRADLE_DEPTH = 34;

/**
 * Generates an organic, pixel-exact concave "liquid valley" SVG path in 1:1 CSS pixels.
 * Because `barWidth` matches the real DOM width via ResizeObserver, the curved cradle
 * keeps an exact ~6px circular halo around the 52px sphere on every screen width (360px-1023px).
 */
function buildNotchPath(barW: number, cx: number, depth: number): string {
  const w = Math.max(200, barW);
  const d = Math.max(0, Math.min(40, depth));
  if (d < 0.4) {
    return `M 0 0 L ${w} 0 L ${w} ${BAR_HEIGHT} L 0 ${BAR_HEIGHT} Z`;
  }

  const halfSpan = 48;
  const shoulder = 21;
  const inner = 23;

  const left = Math.max(2, cx - halfSpan);
  const right = Math.min(w - 2, cx + halfSpan);

  return [
    `M 0 0`,
    `L ${left.toFixed(2)} 0`,
    `C ${(left + shoulder).toFixed(2)} 0 ${(cx - inner).toFixed(2)} ${d.toFixed(2)} ${cx.toFixed(2)} ${d.toFixed(2)}`,
    `C ${(cx + inner).toFixed(2)} ${d.toFixed(2)} ${(right - shoulder).toFixed(2)} 0 ${right.toFixed(2)} 0`,
    `L ${w} 0`,
    `L ${w} ${BAR_HEIGHT}`,
    `L 0 ${BAR_HEIGHT}`,
    `Z`,
  ].join(' ');
}

function buildNotchStrokePath(barW: number, cx: number, depth: number): string {
  const w = Math.max(200, barW);
  const d = Math.max(0, Math.min(40, depth));
  if (d < 0.4) {
    return `M 0 0.6 L ${w} 0.6`;
  }
  const halfSpan = 48;
  const shoulder = 21;
  const inner = 23;
  const left = Math.max(2, cx - halfSpan);
  const right = Math.min(w - 2, cx + halfSpan);

  return [
    `M 0 0.6`,
    `L ${left.toFixed(2)} 0.6`,
    `C ${(left + shoulder).toFixed(2)} 0.6 ${(cx - inner).toFixed(2)} ${(d + 0.6).toFixed(2)} ${cx.toFixed(2)} ${(d + 0.6).toFixed(2)}`,
    `C ${(cx + inner).toFixed(2)} ${(d + 0.6).toFixed(2)} ${(right - shoulder).toFixed(2)} 0.6 ${right.toFixed(2)} 0.6`,
    `L ${w} 0.6`,
  ].join(' ');
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getSlotCenterPx(index: number, count: number, barW: number): number {
  const clamped = Math.max(0, Math.min(count - 1, index));
  return ((clamped + 0.5) / count) * barW;
}

/**
 * Signature Mobile Bottom Navigation Bar with Fluid Curved-Notch Valley & Parabolic Jumping 3D Orb.
 * - Real-time 60fps 1:1 CSS-pixel SVG cubic-Bézier valley morphing
 * - Parabolic arc jump + elastic squash-and-stretch landing for the glossy 3D Burgundy orb
 * - Full theme color sync (Light/Dark + custom accent), safe-area fill, & prefers-reduced-motion support
 */
export function LiquidOrbNavBar({ slots, activeIndex }: LiquidOrbNavBarProps) {
  const navigate = useNavigate();
  const count = slots.length || 5;
  const safeActive = Math.max(0, Math.min(count - 1, activeIndex));

  const [barWidth, setBarWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.max(320, window.innerWidth) : 390
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [orbIconIndex, setOrbIconIndex] = useState(safeActive);
  const [isFlying, setIsFlying] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const notchPathRef = useRef<SVGPathElement | null>(null);
  const notchStrokeRef = useRef<SVGPathElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);

  const animStateRef = useRef({
    currentIndex: safeActive,
    currentRatio: (safeActive + 0.5) / count,
    currentDepth: CRADLE_DEPTH,
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w >= 240) setBarWidth(w);
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const applyGeometry = (
    w: number,
    notchCx: number,
    notchDepth: number,
    orbPxX: number,
    orbArcY: number,
    scaleX: number,
    scaleY: number
  ) => {
    if (notchPathRef.current) {
      notchPathRef.current.setAttribute('d', buildNotchPath(w, notchCx, notchDepth));
    }
    if (notchStrokeRef.current) {
      notchStrokeRef.current.setAttribute('d', buildNotchStrokePath(w, notchCx, notchDepth));
    }
    if (orbRef.current) {
      orbRef.current.style.left = `${orbPxX.toFixed(2)}px`;
      orbRef.current.style.transform = `translate(-50%, ${orbArcY.toFixed(2)}px) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
    }
  };

  useEffect(() => {
    const startRatio = animStateRef.current.currentRatio;
    const targetRatio = (safeActive + 0.5) / count;
    const startCx = startRatio * barWidth;
    const targetCx = targetRatio * barWidth;

    if (reducedMotion || Math.abs(targetRatio - startRatio) < 0.001) {
      animStateRef.current.currentIndex = safeActive;
      animStateRef.current.currentRatio = targetRatio;
      animStateRef.current.currentDepth = CRADLE_DEPTH;
      setOrbIconIndex(safeActive);
      setIsFlying(false);
      applyGeometry(barWidth, targetCx, CRADLE_DEPTH, targetCx, 0, 1, 1);
      return;
    }

    const slotDistance = Math.abs(safeActive - animStateRef.current.currentIndex);
    const durationMs = Math.min(560, 390 + slotDistance * 46);
    const peakArcPx = Math.min(46, 26 + slotDistance * 6.5);
    const startTime = performance.now();
    let swappedIcon = false;
    let rafId = 0;

    setIsFlying(true);

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      const t = easeInOutCubic(rawT);

      // Parabolic flight of glossy 3D Burgundy orb
      const orbCx = startCx + (targetCx - startCx) * t;
      let orbY = -Math.sin(Math.PI * rawT) * peakArcPx;
      let sx = 1;
      let sy = 1;

      if (rawT < 0.16) {
        const p = rawT / 0.16;
        sx = 1 - 0.06 * Math.sin(Math.PI * p);
        sy = 1 + 0.08 * Math.sin(Math.PI * p);
      } else if (rawT > 0.78) {
        const p = (rawT - 0.78) / 0.22;
        const settle = Math.sin(Math.PI * p) * (1 - p * 0.35);
        sx = 1 + 0.1 * settle;
        sy = 1 - 0.09 * settle;
        orbY += settle * 3.0;
      }

      // Liquid valley morph: flattens smoothly behind takeoff, then carves open under destination
      let notchCx: number;
      let notchDepth: number;
      if (rawT < 0.44) {
        const p = rawT / 0.44;
        notchCx = startCx + (targetCx - startCx) * (p * 0.26);
        notchDepth = CRADLE_DEPTH * (1 - easeInOutCubic(p) * 0.9);
      } else {
        const p = (rawT - 0.44) / 0.56;
        const openEase = easeInOutCubic(p);
        notchCx = startCx + (targetCx - startCx) * (0.26 + openEase * 0.74);
        const cushion = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) * 3.5 : 0;
        notchDepth = 3.4 + openEase * (CRADLE_DEPTH - 3.4) + cushion;
      }

      if (!swappedIcon && rawT >= 0.46) {
        swappedIcon = true;
        setOrbIconIndex(safeActive);
      }

      animStateRef.current.currentRatio = notchCx / barWidth;
      animStateRef.current.currentDepth = notchDepth;
      applyGeometry(barWidth, notchCx, notchDepth, orbCx, orbY, sx, sy);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        animStateRef.current.currentIndex = safeActive;
        animStateRef.current.currentRatio = targetRatio;
        animStateRef.current.currentDepth = CRADLE_DEPTH;
        setOrbIconIndex(safeActive);
        setIsFlying(false);
        applyGeometry(barWidth, targetCx, CRADLE_DEPTH, targetCx, 0, 1, 1);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [safeActive, count, barWidth, reducedMotion]);

  const ActiveOrbIcon = slots[orbIconIndex]?.icon ?? slots[0].icon;
  const initialCx = getSlotCenterPx(safeActive, count, barWidth);

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40"
    >
      <div ref={containerRef} className="relative w-full">
        {/* Elevated Glossy 3D Floating Orb (Parabolic Hopping Sphere) */}
        <div
          ref={orbRef}
          aria-hidden="true"
          className="pointer-events-none absolute -top-[26px] z-20 h-[52px] w-[52px] rounded-full flex items-center justify-center will-change-transform"
          style={{
            left: `${initialCx}px`,
            transform: 'translate(-50%, 0px)',
            background:
              'radial-gradient(circle at 30% 26%, color-mix(in srgb, var(--accent-glow-hex, #B60C27) 72%, #FFFFFF 28%) 0%, var(--accent-glow-hex, #B60C27) 36%, var(--accent-emerald, #500410) 86%)',
            boxShadow:
              '0 10px 24px -4px rgba(var(--accent-rgb), 0.58), 0 3px 8px -2px rgba(0, 0, 0, 0.28), inset 0 2px 4px rgba(255, 255, 255, 0.38)',
          }}
        >
          {/* Specular studio highlight crescent */}
          <span
            className="pointer-events-none absolute top-[5px] left-[9px] h-[11px] w-[18px] rounded-full opacity-45 blur-[1px]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 100%)',
              transform: 'rotate(-18deg)',
            }}
          />
          <ActiveOrbIcon
            className={`relative z-10 w-[22px] h-[22px] text-white transition-all duration-150 ${
              isFlying ? 'opacity-85 scale-90' : 'opacity-100 scale-100'
            }`}
            strokeWidth={2.2}
          />
        </div>

        {/* Fluid Curved-Notch SVG Surface (1:1 CSS Pixels for Zero Distortion) */}
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
            aria-hidden="true"
            className="block w-full h-[70px] drop-shadow-[0_-10px_24px_rgba(15,23,42,0.14)] dark:drop-shadow-[0_-12px_28px_rgba(0,0,0,0.62)]"
          >
            <path
              ref={notchPathRef}
              d={buildNotchPath(barWidth, initialCx, CRADLE_DEPTH)}
              fill="var(--surface-solid)"
            />
            <path
              ref={notchStrokeRef}
              d={buildNotchStrokePath(barWidth, initialCx, CRADLE_DEPTH)}
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="1.2"
            />
          </svg>

          {/* Safe-Area Solid Fill for iPhone Home Indicator */}
          <div className="w-full bg-[var(--surface-solid)] pb-safe" />

          {/* Interactive 5-Slot Touch Targets */}
          <div className="absolute inset-x-0 top-0 h-[70px] grid grid-cols-5 items-end">
            {slots.map((slot, idx) => {
              const Icon = slot.icon;
              const isActive = idx === safeActive;

              const handlePress = (e: React.MouseEvent<HTMLButtonElement>) => {
                e.preventDefault();
                if (slot.onAction) {
                  slot.onAction();
                } else if (slot.to) {
                  navigate(slot.to);
                }
              };

              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={handlePress}
                  aria-current={isActive && !slot.isPrimaryAction ? 'page' : undefined}
                  aria-label={slot.ariaLabel || slot.label}
                  className="relative flex flex-col items-center justify-end pb-2 pt-2 h-full focus-visible:outline-2 rounded-[12px] select-none active:opacity-80 transition-opacity"
                >
                  {/* Resting Icon (fades down smoothly when glossy orb occupies this curved cradle) */}
                  <div
                    className={`relative flex items-center justify-center transition-all duration-200 ${
                      isActive
                        ? 'opacity-0 translate-y-2 scale-75'
                        : 'opacity-100 translate-y-0 scale-100'
                    }`}
                  >
                    {slot.isPrimaryAction ? (
                      <span className="h-8 w-8 rounded-full bg-accent-soft text-accent border border-[var(--accent-ring)]/25 flex items-center justify-center">
                        <Icon className="w-[18px] h-[18px]" aria-hidden="true" strokeWidth={2.4} />
                      </span>
                    ) : (
                      <Icon
                        className="w-[21px] h-[21px] text-[var(--label-secondary)]"
                        aria-hidden="true"
                        strokeWidth={1.85}
                      />
                    )}

                    {slot.showDot && !isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-[var(--surface-solid)]"
                      />
                    )}
                  </div>

                  {/* Crisp Label */}
                  <span
                    className={`mt-1 text-[11px] leading-none tracking-[-0.01em] transition-colors duration-200 ${
                      isActive
                        ? 'font-bold text-accent'
                        : slot.isPrimaryAction
                          ? 'font-semibold text-accent'
                          : 'font-medium text-[var(--label-secondary)]'
                    }`}
                  >
                    {slot.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
