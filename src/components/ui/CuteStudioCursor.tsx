import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { CursorStyle } from '../../types';

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

interface TrailDot {
  id: number;
  x: number;
  y: number;
  shape: 'circle' | 'diamond' | 'puff';
}

const INTERACTIVE_SELECTOR =
  'a[href], button, select, summary, label[for], [role="button"], [role="tab"], [role="radio"], [data-cursor="interactive"]';
const TEXT_INPUT_SELECTOR =
  'input[type="text"], input[type="search"], input[type="email"], input[type="tel"], input[type="url"], input[type="number"], input[type="password"], input:not([type]), textarea, [contenteditable="true"]';

/**
 * Playful, zero-lag Studio Cursor Companion for fine-pointer desktop devices.
 * Includes:
 * - Studio Buddy (theme-colored mochi mascot with tracking eyes & blink)
 * - Kucing Kejar Tikus (cartoon Tom & Jerry style chase: mouse at pointer tip, cat chasing behind!)
 * - Kuas Bintang (creative stylus with geometric trail)
 * Respects `prefers-reduced-motion: reduce`, skips touchscreens, and keeps native text cursor in inputs.
 */
export function CuteStudioCursor() {
  const { settings } = useApp();
  const style: CursorStyle = settings.cursorStyle || 'studio-buddy';

  const [eligible, setEligible] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [isTextMode, setIsTextMode] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [mouseFacingLeft, setMouseFacingLeft] = useState(false);
  const [catFacingLeft, setCatFacingLeft] = useState(false);
  const [catChasing, setCatChasing] = useState(false);
  const [runFrame, setRunFrame] = useState(false);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const [trails, setTrails] = useState<TrailDot[]>([]);

  const tipRef = useRef<HTMLDivElement | null>(null);
  const buddyRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef({
    tx: -100,
    ty: -100,
    bx: -100,
    by: -100,
    vx: 0,
    lastTrailX: -100,
    lastTrailY: -100,
    lastPuffTs: 0,
    chasingFlag: false,
    catLeftFlag: false,
  });

  // Only enable on fine pointer (mouse/trackpad) and when reduced motion is off
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      setEligible(finePointer.matches && !reducedMotion.matches && style !== 'default');
    };
    evaluate();
    finePointer.addEventListener('change', evaluate);
    reducedMotion.addEventListener('change', evaluate);
    return () => {
      finePointer.removeEventListener('change', evaluate);
      reducedMotion.removeEventListener('change', evaluate);
    };
  }, [style]);

  // Apply root cursor class when active
  useEffect(() => {
    const active = eligible && !isTextMode;
    document.documentElement.classList.toggle('studio-cursor-active', active);
    return () => {
      document.documentElement.classList.remove('studio-cursor-active');
    };
  }, [eligible, isTextMode]);

  // Cute periodic blink for Studio Buddy
  useEffect(() => {
    if (!eligible || style !== 'studio-buddy') return;
    let blinkTimeout = 0;
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => setIsBlinking(false), 150);
    }, 3400);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(blinkTimeout);
    };
  }, [eligible, style]);

  // Rapid cartoon running paw cycle for Cat & Mouse chase
  useEffect(() => {
    if (!eligible || style !== 'cat-mouse') return;
    const id = window.setInterval(() => {
      if (posRef.current.chasingFlag) {
        setRunFrame((f) => !f);
      }
    }, 110);
    return () => window.clearInterval(id);
  }, [eligible, style]);

  // Smooth spring animation loop + global pointer tracking
  useEffect(() => {
    if (!eligible) return;
    let rafId = 0;

    const tick = () => {
      const p = posRef.current;

      if (style === 'cat-mouse') {
        // Classic Tom & Jerry chase: cat keeps a playful trailing distance behind mouse
        const targetX = p.tx + (p.catLeftFlag ? 40 : -40);
        const targetY = p.ty + 14;
        const dx = targetX - p.bx;
        const dy = targetY - p.by;
        const rawMouseDx = p.tx - p.bx;
        const distToMouse = Math.hypot(rawMouseDx, p.ty - p.by);

        // Smooth responsive chase spring (faster when far, sneaky slow when close)
        const lerp = distToMouse > 90 ? 0.13 : 0.095;
        p.vx = dx * lerp;
        p.bx += dx * lerp;
        p.by += dy * lerp;

        const nextCatLeft = rawMouseDx < -6 ? true : rawMouseDx > 6 ? false : p.catLeftFlag;
        if (nextCatLeft !== p.catLeftFlag) {
          p.catLeftFlag = nextCatLeft;
          setCatFacingLeft(nextCatLeft);
        }

        const isChasingNow = distToMouse > 54;
        if (isChasingNow !== p.chasingFlag) {
          p.chasingFlag = isChasingNow;
          setCatChasing(isChasingNow);
        }

        // Spawn tiny comic dust puff behind running cat feet
        const now = performance.now();
        if (isChasingNow && now - p.lastPuffTs > 130) {
          p.lastPuffTs = now;
          const id = now + Math.random();
          const puffX = p.bx + (nextCatLeft ? 28 : 4);
          const puffY = p.by + 24;
          setTrails((prev) => [
            ...prev.slice(-5),
            { id, x: puffX, y: puffY, shape: 'puff' },
          ]);
          window.setTimeout(() => {
            setTrails((prev) => prev.filter((item) => item.id !== id));
          }, 360);
        }

        const leanDeg = isChasingNow ? (nextCatLeft ? -10 : 10) : 0;
        const bounceY = isChasingNow ? Math.sin(now * 0.028) * 3 : 0;
        if (buddyRef.current) {
          buddyRef.current.style.transform = `translate3d(${p.bx - 22}px, ${p.by - 18 + bounceY}px, 0) rotate(${leanDeg}deg)`;
        }
      } else {
        const dx = p.tx - p.bx;
        const dy = p.ty - p.by;
        p.vx = dx * 0.2;
        p.bx += dx * 0.2;
        p.by += dy * 0.2;

        const tilt = Math.max(-18, Math.min(18, p.vx * 1.15));
        if (buddyRef.current) {
          buddyRef.current.style.transform = `translate3d(${p.bx + 18}px, ${p.by + 16}px, 0) rotate(${tilt.toFixed(1)}deg)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const p = posRef.current;
      const moveDx = e.clientX - p.tx;
      const moveDy = e.clientY - p.ty;
      p.tx = e.clientX;
      p.ty = e.clientY;

      if (tipRef.current) {
        tipRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      if (!visible) {
        p.bx = e.clientX - 42;
        p.by = e.clientY + 12;
        setVisible(true);
      }

      if (Math.abs(moveDx) > 1.5) {
        setMouseFacingLeft(moveDx < 0);
      }

      // Subtle eye tracking toward movement vector
      if (Math.hypot(moveDx, moveDy) > 1.5) {
        const mag = Math.hypot(moveDx, moveDy) || 1;
        setEyeOffset({
          x: Number(((moveDx / mag) * 1.6).toFixed(2)),
          y: Number(((moveDy / mag) * 1.3).toFixed(2)),
        });
      }

      // Inspect target element for interactive / text states
      const target = e.target as Element | null;
      const inText = Boolean(target?.closest(TEXT_INPUT_SELECTOR));
      setIsTextMode(inText);
      setIsHovering(!inText && Boolean(target?.closest(INTERACTIVE_SELECTOR)));

      // Playful geometric micro-trail for spark-wand style
      if (
        style === 'spark-wand' &&
        Math.hypot(e.clientX - p.lastTrailX, e.clientY - p.lastTrailY) > 22
      ) {
        p.lastTrailX = e.clientX;
        p.lastTrailY = e.clientY;
        const id = Date.now() + Math.random();
        setTrails((prev) => [
          ...prev.slice(-6),
          {
            id,
            x: e.clientX,
            y: e.clientY,
            shape: Math.random() > 0.5 ? 'diamond' : 'circle',
          },
        ]);
        window.setTimeout(() => {
          setTrails((prev) => prev.filter((item) => item.id !== id));
        }, 380);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      setIsPressed(true);
      const id = Date.now() + Math.random();
      setBursts((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 360);
    };

    const onPointerUp = () => setIsPressed(false);
    const onPointerLeave = () => setVisible(false);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      cancelAnimationFrame(rafId);
    };
  }, [eligible, style, visible]);

  if (!eligible || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Trail particles (Kuas Bintang shapes OR Cartoon Cat Dust Puffs) */}
      {(style === 'spark-wand' || style === 'cat-mouse') &&
        trails.map((dot) =>
          dot.shape === 'puff' ? (
            <span
              key={dot.id}
              className="studio-cursor-trail absolute top-0 left-0 rounded-full"
              style={{
                transform: `translate3d(${dot.x - 6}px, ${dot.y - 6}px, 0)`,
                width: 12,
                height: 12,
                backgroundColor: 'rgba(148, 163, 184, 0.55)',
                border: '1px solid rgba(255, 255, 255, 0.5)',
              }}
            />
          ) : (
            <span
              key={dot.id}
              className="studio-cursor-trail absolute top-0 left-0"
              style={{
                transform: `translate3d(${dot.x - 4}px, ${dot.y - 4}px, 0) ${
                  dot.shape === 'diamond' ? 'rotate(45deg)' : ''
                }`,
                width: 8,
                height: 8,
                borderRadius: dot.shape === 'circle' ? '9999px' : '2px',
                backgroundColor: 'var(--accent-raw, #10B981)',
              }}
            />
          )
        )}

      {/* Click Pop Bursts */}
      {bursts.map((b) => (
        <div
          key={b.id}
          className="absolute top-0 left-0"
          style={{ transform: `translate3d(${b.x}px, ${b.y}px, 0)` }}
        >
          {[0, 72, 144, 216, 288].map((deg) => (
            <span
              key={deg}
              className="studio-cursor-burst-dot absolute"
              style={{
                ['--burst-angle' as string]: `${deg}deg`,
                backgroundColor:
                  style === 'cat-mouse'
                    ? deg % 144 === 0
                      ? '#FBBF24'
                      : '#FB7185'
                    : deg % 144 === 0
                      ? 'var(--accent-raw, #10B981)'
                      : '#FBBF24',
              }}
            />
          ))}
        </div>
      ))}

      {/* Layer A: Instant 0ms Precision Pointer Tip (or Nimble Little Jerry Mouse!) */}
      <div
        ref={tipRef}
        className="absolute top-0 left-0 transition-opacity duration-100"
        style={{
          opacity: isTextMode ? 0 : 1,
          willChange: 'transform',
        }}
      >
        <div
          className="transition-transform duration-150"
          style={{
            transform: isPressed
              ? style === 'cat-mouse'
                ? 'translateY(-6px) scale(1.08)'
                : 'scale(0.82)'
              : isHovering
                ? 'scale(1.12)'
                : 'scale(1)',
          }}
        >
          {style === 'cat-mouse' ? (
            /* Cartoon Little Mouse (Jerry-style) whose nose sits right at the clickable hotspot! */
            <div
              className="relative"
              style={{
                transform: mouseFacingLeft
                  ? 'translate(-3px, -14px) scaleX(-1)'
                  : 'translate(-25px, -14px) scaleX(1)',
              }}
            >
              <svg
                width="30"
                height="24"
                viewBox="0 0 36 28"
                fill="none"
                className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.28)]"
              >
                {/* Wiggly pink tail */}
                <path
                  d={runFrame ? 'M9 19C4 18 2 13 5 10' : 'M9 19C4 21 2 16 4 13'}
                  stroke="#F472B6"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                {/* Back round ear */}
                <circle cx="19" cy="8.5" r="5" fill="#B45309" stroke="#FFFFFF" strokeWidth="1.5" />
                <circle cx="19" cy="8.5" r="2.7" fill="#FDA4AF" />
                {/* Plump little mouse body */}
                <ellipse cx="18" cy="17.5" rx="9.5" ry="6.2" fill="#C26A1B" stroke="#FFFFFF" strokeWidth="1.6" />
                {/* Cute pointed snout facing right (hotspot!) */}
                <path
                  d="M24 14.2L32 16.8L25.5 20.5Z"
                  fill="#D97706"
                  stroke="#FFFFFF"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                {/* Front ear */}
                <circle cx="22.5" cy="9.5" r="4.8" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
                <circle cx="22.5" cy="9.5" r="2.6" fill="#FDA4AF" />
                {/* Bright cheeky eye */}
                <circle cx="25.5" cy="15.5" r="1.7" fill="#16181D" />
                <circle cx="26" cy="14.9" r="0.6" fill="#FFFFFF" />
                {/* Pink twitchy nose right at cursor click point */}
                <circle cx="32.2" cy="16.8" r="1.9" fill="#FB7185" />
                {/* Scurrying tiny feet */}
                <line
                  x1="14"
                  y1="23"
                  x2={runFrame ? '11' : '16'}
                  y2="26"
                  stroke="#FDBA74"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1="22"
                  y1="23"
                  x2={runFrame ? '25' : '20'}
                  y2="26"
                  stroke="#FDBA74"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          ) : style === 'spark-wand' ? (
            /* Precision Creative Stylus Tip */
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="-translate-x-[2px] -translate-y-[2px] drop-shadow-sm">
              <path
                d="M3 3L11.5 19.5L14 13.5L20 11L3 3Z"
                fill="var(--accent-raw, #10B981)"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            /* Precision Cute Rounded Arrow Pointer */
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="-translate-x-[2px] -translate-y-[2px] drop-shadow-sm">
              <path
                d="M4.5 3.8C4.2 3.1 5 2.4 5.7 2.8L20.1 10.7C20.9 11.1 20.7 12.3 19.8 12.5L13.5 13.9L10.3 19.6C9.9 20.4 8.7 20.2 8.5 19.3L4.5 3.8Z"
                fill={isHovering ? 'var(--accent-raw, #10B981)' : '#1D1D1F'}
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Layer B: Spring-Physics Adorable Studio Companion (or Tom Cat Chasing Mouse!) */}
      <div
        ref={buddyRef}
        className="absolute top-0 left-0 transition-opacity duration-150"
        style={{
          opacity: isTextMode ? 0.16 : 1,
          willChange: 'transform',
        }}
      >
        <div
          className="transition-transform duration-150 ease-out"
          style={{
            transform: isPressed
              ? style === 'cat-mouse'
                ? `scaleX(${catFacingLeft ? -1 : 1}) translate(8px, -4px) scale(1.12, 0.92)`
                : 'scale(0.84, 1.14)'
              : style === 'cat-mouse'
                ? `scaleX(${catFacingLeft ? -1 : 1}) scale(${isHovering ? 1.08 : 1})`
                : isHovering
                  ? 'scale(1.14) translateY(-2px)'
                  : 'scale(1)',
          }}
        >
          {style === 'cat-mouse' && (
            /* Classic Cartoon Slate-Blue Cat (Tom-style) Chasing the Mouse! */
            <svg
              width="46"
              height="38"
              viewBox="0 0 54 44"
              fill="none"
              className="drop-shadow-[0_5px_10px_rgba(0,0,0,0.28)]"
            >
              {/* Expressive swishing tail */}
              <path
                d={
                  catChasing
                    ? runFrame
                      ? 'M11 25C4 21 3 13 9 10'
                      : 'M11 25C3 24 2 16 7 13'
                    : 'M11 25C5 23 5 14 10 11'
                }
                stroke="#475569"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <path
                d={
                  catChasing
                    ? runFrame
                      ? 'M7 11.5C8 10.5 9 10 9.5 10'
                      : 'M5.5 14.5C6.3 13.5 7 13 7.5 13'
                    : 'M8.5 12.5C9.5 11.5 10 11 10.5 11'
                }
                stroke="#F8FAFC"
                strokeWidth="3.4"
                strokeLinecap="round"
              />

              {/* Running body & white belly */}
              <ellipse
                cx="22"
                cy="27"
                rx="13"
                ry="8.5"
                fill="#475569"
                stroke="#FFFFFF"
                strokeWidth="1.8"
              />
              <ellipse cx="25" cy="30" rx="7.5" ry="4.2" fill="#E2E8F0" />

              {/* Running / Pouncing paws */}
              <path
                d={
                  catChasing
                    ? runFrame
                      ? 'M14 33L9 39'
                      : 'M15 33L18 39'
                    : 'M15 33L15 39'
                }
                stroke="#F8FAFC"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <path
                d={
                  catChasing || isPressed
                    ? runFrame || isPressed
                      ? 'M31 30L42 26'
                      : 'M31 31L39 36'
                    : 'M29 33L31 39'
                }
                stroke="#F8FAFC"
                strokeWidth="3.4"
                strokeLinecap="round"
              />

              {/* Pointy cat ears with pink inside */}
              <path d="M27 14L26 4L34 10Z" fill="#475569" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M28 11.5L27.7 6.8L31.8 10Z" fill="#FDA4AF" />
              <path d="M35 12L41 4L43 14Z" fill="#475569" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M37 11.5L40.2 6.8L41.5 12.2Z" fill="#FDA4AF" />

              {/* Cat head */}
              <circle cx="35" cy="18" r="10.2" fill="#64748B" stroke="#FFFFFF" strokeWidth="1.8" />
              {/* White classic Tom muzzle */}
              <ellipse cx="39" cy="21.5" rx="6.2" ry="4.4" fill="#F8FAFC" />

              {/* Expressive yellow-green cartoon eyes staring at the mouse! */}
              <ellipse cx="35" cy="15.8" rx="2.8" ry="3.3" fill="#FEF08A" stroke="#1E293B" strokeWidth="0.8" />
              <ellipse cx="41" cy="15.8" rx="2.6" ry="3.1" fill="#FEF08A" stroke="#1E293B" strokeWidth="0.8" />
              <circle cx="36.2" cy="16" r="1.4" fill="#0F172A" />
              <circle cx="42.1" cy="16" r="1.35" fill="#0F172A" />

              {/* Determined mischievous eyebrows while chasing */}
              {catChasing || isPressed ? (
                <>
                  <line x1="32.5" y1="12.2" x2="37.2" y2="13.5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="39.2" y1="13.5" x2="43.5" y2="12" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
                </>
              ) : null}

              {/* Tiny pink/dark nose & cheeky grin */}
              <ellipse cx="42.5" cy="20" rx="1.9" ry="1.3" fill="#1E293B" />
              <path
                d={isPressed ? 'M37.5 23.2Q40.5 26 43 22.8' : 'M38 22.8Q40.5 24.4 42.5 22.8'}
                stroke="#1E293B"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              {/* Tiny theme-colored collar! */}
              <path
                d="M27.5 25.5Q34 28.5 39.5 25.2"
                stroke="var(--accent-glow-hex, #B60C27)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="35" cy="28" r="2" fill="#FBBF24" />
            </svg>
          )}

          {style === 'studio-buddy' && (
            /* Kawaii Mochi Studio Buddy with Tracking Eyes & Blink */
            <svg width="32" height="32" viewBox="0 0 36 36" fill="none" className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.22)]">
              <rect
                x="3"
                y="4"
                width="30"
                height="28"
                rx="11"
                fill="var(--accent-glow-hex, #B60C27)"
                stroke="#FFFFFF"
                strokeWidth="2.2"
              />
              <ellipse cx="13" cy="9.5" rx="5" ry="2" fill="#FFFFFF" fillOpacity="0.34" />
              <ellipse cx="9.5" cy="21" rx="2.3" ry="1.4" fill="#FDA4AF" fillOpacity="0.82" />
              <ellipse cx="26.5" cy="21" rx="2.3" ry="1.4" fill="#FDA4AF" fillOpacity="0.82" />

              {isHovering ? (
                <>
                  <path d="M10.5 17.5C11.4 15.2 13.6 15.2 14.5 17.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M21.5 17.5C22.4 15.2 24.6 15.2 25.5 17.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M14.5 22C16 24.2 20 24.2 21.5 22" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
                </>
              ) : isBlinking ? (
                <>
                  <line x1="10.5" y1="17" x2="14.5" y2="17" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="21.5" y1="17" x2="25.5" y2="17" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M15.5 22.5C17 23.8 19 23.8 20.5 22.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="12.5" cy="17" r="3.1" fill="#FFFFFF" />
                  <circle cx="23.5" cy="17" r="3.1" fill="#FFFFFF" />
                  <circle cx={12.5 + eyeOffset.x} cy={17 + eyeOffset.y} r="1.65" fill="#16181D" />
                  <circle cx={23.5 + eyeOffset.x} cy={17 + eyeOffset.y} r="1.65" fill="#16181D" />
                  <path d="M15.5 22.2C16.8 23.8 19.2 23.8 20.5 22.2" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
                </>
              )}
            </svg>
          )}

          {style === 'spark-wand' && (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="drop-shadow-[0_3px_8px_rgba(0,0,0,0.2)]">
              <path
                d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
                fill="var(--accent-raw, #10B981)"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
