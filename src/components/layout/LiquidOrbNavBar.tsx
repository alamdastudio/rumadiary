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

const BAR_HEIGHT = 76;
const CRADLE_DEPTH = 36;
const INNER_PAD_X = 12;

/**
 * Generates a symmetrical, pixel-exact concave "liquid valley" SVG path in 1:1 CSS pixels.
 * Tuned with `INNER_PAD_X = 12`, `halfSpan = 42`, `shoulder = 14`, `inner = 27`, and `depth = 36`
 * so the 44px orb keeps a >=5.1px concentric halo all around AND even Slot 0 / Slot 4 keep
 * 100% unclamped symmetrical shoulders on 360px+ phones.
 */
function buildNotchPath(barW: number, cx: number, depth: number): string {
  const w = Math.max(240, barW);
  const d = Math.max(0, Math.min(42, depth));
  if (d < 0.4) {
    return `M 0 0 L ${w} 0 L ${w} ${BAR_HEIGHT} L 0 ${BAR_HEIGHT} Z`;
  }

  const halfSpan = 42;
  const shoulder = 14;
  const inner = 27;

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
  const w = Math.max(240, barW);
  const d = Math.max(0, Math.min(42, depth));
  if (d < 0.4) {
    return `M 0 0.6 L ${w} 0.6`;
  }
  const halfSpan = 42;
  const shoulder = 14;
  const inner = 27;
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
  const usableW = Math.max(200, barW - INNER_PAD_X * 2);
  const clamped = Math.max(0, Math.min(count - 1, index));
  return INNER_PAD_X + ((clamped + 0.5) / count) * usableW;
}

/**
 * Signature Mobile Bottom Navigation Bar with Fluid Curved-Notch Valley & Parabolic Jumping 3D Orb.
 * - Solid-to-transparent bottom canvas fade veil behind the bar prevents scrolling text bleed-through
 * - Pixel-exact 1:1 symmetrical curved notch across all 5 slots (including far-left & far-right)
 * - Compact 44px velvety Ruma Burgundy orb nestled snugly inside the curved cradle (5px concentric halo)
 * - Ruler-aligned resting icon baseline, full theme & Dark/Light parity, & prefers-reduced-motion support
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
    currentCx: getSlotCenterPx(safeActive, count, 390),
    currentDepth: CRADLE_DEPTH,
    initialized: false,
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
    const targetCx = getSlotCenterPx(safeActive, count, barWidth);
    const startCx = animStateRef.current.initialized
      ? getSlotCenterPx(animStateRef.current.currentIndex, count, barWidth)
      : targetCx;

    if (
      !animStateRef.current.initialized ||
      reducedMotion ||
      Math.abs(targetCx - startCx) < 1
    ) {
      animStateRef.current.initialized = true;
      animStateRef.current.currentIndex = safeActive;
      animStateRef.current.currentCx = targetCx;
      animStateRef.current.currentDepth = CRADLE_DEPTH;
      setOrbIconIndex(safeActive);
      setIsFlying(false);
      applyGeometry(barWidth, targetCx, CRADLE_DEPTH, targetCx, 0, 1, 1);
      return;
    }

    const slotDistance = Math.abs(safeActive - animStateRef.current.currentIndex);
    const durationMs = Math.min(540, 380 + slotDistance * 44);
    const peakArcPx = Math.min(42, 24 + slotDistance * 5.5);
    const startTime = performance.now();
    let swappedIcon = false;
    let rafId = 0;

    setIsFlying(true);

    const tick = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      const t = easeInOutCubic(rawT);

      // Parabolic arc flight for the velvety 3D Burgundy orb
      const orbCx = startCx + (targetCx - startCx) * t;
      let orbY = -Math.sin(Math.PI * rawT) * peakArcPx;
      let sx = 1;
      let sy = 1;

      if (rawT < 0.16) {
        const p = rawT / 0.16;
        sx = 1 - 0.05 * Math.sin(Math.PI * p);
        sy = 1 + 0.07 * Math.sin(Math.PI * p);
      } else if (rawT > 0.78) {
        const p = (rawT - 0.78) / 0.22;
        const settle = Math.sin(Math.PI * p) * (1 - p * 0.35);
        sx = 1 + 0.09 * settle;
        sy = 1 - 0.08 * settle;
        orbY += settle * 2.5;
      }

      // Liquid valley morph: softens flat at launch, then opens cleanly under landing slot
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
        const cushion = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) * 3.0 : 0;
        notchDepth = 3.5 + openEase * (CRADLE_DEPTH - 3.5) + cushion;
      }

      if (!swappedIcon && rawT >= 0.46) {
        swappedIcon = true;
        setOrbIconIndex(safeActive);
      }

      animStateRef.current.currentCx = notchCx;
      animStateRef.current.currentDepth = notchDepth;
      applyGeometry(barWidth, notchCx, notchDepth, orbCx, orbY, sx, sy);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        animStateRef.current.currentIndex = safeActive;
        animStateRef.current.currentCx = targetCx;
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
        {/* Safe-area-immune 2-layer Canvas Masking Veil behind the curved notch:
            1) Soft upper feather dissolves scrolling quote text & card borders smoothly into canvas
            2) Solid canvas backplate behind the entire SVG + safe area blocks any notch bleed-through */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-[40px] h-[40px] z-0"
          style={{
            background:
              'linear-gradient(to top, var(--bg-grouped) 0%, color-mix(in srgb, var(--bg-grouped) 82%, transparent) 38%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-0 bg-[var(--bg-grouped)]"
        />

        {/* Velvety 44px 3D Ruma Burgundy Floating Orb nestled snugly inside the curved valley */}
        <div
          ref={orbRef}
          aria-hidden="true"
          className="pointer-events-none absolute -top-[14px] z-20 h-[44px] w-[44px] rounded-full flex items-center justify-center will-change-transform"
          style={{
            left: `${initialCx}px`,
            transform: 'translate(-50%, 0px)',
            background:
              'radial-gradient(circle at 32% 26%, color-mix(in srgb, var(--accent-glow-hex, #B60C27) 64%, #FBEDD6 36%) 0%, var(--accent-glow-hex, #B60C27) 34%, var(--accent-raw, #500410) 90%)',
            boxShadow:
              '0 8px 18px -4px rgba(var(--accent-rgb), 0.52), 0 2px 6px -1px rgba(0, 0, 0, 0.34), inset 0 1.5px 3px rgba(251, 237, 214, 0.32)',
          }}
        >
          {/* Soft warm-cream studio specular reflection */}
          <span
            className="pointer-events-none absolute top-[4px] left-[8px] h-[9px] w-[15px] rounded-full opacity-35 blur-[1px]"
            style={{
              background:
                'linear-gradient(180deg, rgba(251,237,214,0.9) 0%, rgba(251,237,214,0) 100%)',
              transform: 'rotate(-18deg)',
            }}
          />
          <ActiveOrbIcon
            className={`relative z-10 w-[19px] h-[19px] text-white transition-all duration-150 ${
              isFlying ? 'opacity-85 scale-90' : 'opacity-100 scale-100'
            }`}
            strokeWidth={2.2}
          />
        </div>

        {/* Fluid Curved-Notch SVG Surface (1:1 CSS Pixels, crisp hairline rim) */}
        <div className="relative z-10 w-full">
          <svg
            viewBox={`0 0 ${barWidth} ${BAR_HEIGHT}`}
            aria-hidden="true"
            className="block w-full h-[76px] drop-shadow-[0_-6px_18px_rgba(15,23,42,0.10)] dark:drop-shadow-[0_-8px_22px_rgba(0,0,0,0.48)]"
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
              stroke="var(--border-strong)"
              strokeWidth="1.15"
            />
          </svg>

          {/* Safe-Area Solid Fill for iPhone Home Indicator (-mt-px eliminates HiDPI subpixel seam) */}
          <div className="-mt-px w-full bg-[var(--surface-solid)] pb-safe" />

          {/* Interactive 5-Slot Touch Targets with Symmetrical Padding & Baseline Alignment */}
          <div
            className="absolute inset-x-0 top-0 h-[76px] grid grid-cols-5 items-end"
            style={{ paddingLeft: `${INNER_PAD_X}px`, paddingRight: `${INNER_PAD_X}px` }}
          >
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
                  className="relative flex flex-col items-center justify-end pb-2.5 pt-2 h-full focus-visible:outline-2 rounded-[12px] select-none active:opacity-80 transition-opacity"
                >
                  {/* Uniform 28px baseline icon box so all resting icons align ruler-straight */}
                  <div
                    className={`relative h-[28px] w-[28px] flex items-center justify-center transition-all duration-200 ${
                      isActive
                        ? 'opacity-0 translate-y-2 scale-75'
                        : 'opacity-100 translate-y-0 scale-100'
                    }`}
                  >
                    {slot.isPrimaryAction ? (
                      <span className="h-[26px] w-[26px] rounded-full bg-[var(--surface-well)] text-[var(--label-primary)] border border-[var(--border-subtle)] flex items-center justify-center">
                        <Icon className="w-[15px] h-[15px]" aria-hidden="true" strokeWidth={2.4} />
                      </span>
                    ) : (
                      <Icon
                        className="w-[20px] h-[20px] text-[var(--label-secondary)]"
                        aria-hidden="true"
                        strokeWidth={1.85}
                      />
                    )}

                    {slot.showDot && !isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 right-0 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-[var(--surface-solid)]"
                      />
                    )}
                  </div>

                  {/* Crisp label sitting cleanly below the curved valley; only active slot carries accent color */}
                  <span
                    className={`mt-1.5 text-[11px] leading-none tracking-[-0.01em] transition-colors duration-200 ${
                      isActive
                        ? 'font-bold text-accent'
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
