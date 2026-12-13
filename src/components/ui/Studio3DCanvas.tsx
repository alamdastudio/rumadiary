import React, { useEffect, useRef, useState } from 'react';
import { Move3d, Pause, Play, RotateCcw } from 'lucide-react';
import {
  DEFAULT_ACCENT_COLOR,
  deriveAccentPalette,
  type DerivedAccentPalette,
} from '../../utils/themeAccent';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface DrawItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

export interface Studio3DCanvasProps {
  variant?: 'studio' | 'vault';
  heightClass?: string;
  interactive?: boolean;
  /** Real live progress/collection percentage (0..100) reflected on the 3D optical ring */
  metricPct?: number;
  /** User-selected theme accent hex color */
  accentColor?: string;
  /** External override to pause auto-orbit / freeze static frame */
  flatMode?: boolean;
  ariaLabel?: string;
}

function rotX(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c };
}

function rotY(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.x * c + v.z * s, y: v.y, z: -v.x * s + v.z * c };
}

function rotZ(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c, z: v.z };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function buildCubeMesh(
  center: Vec3,
  size: number,
  localRx: number,
  localRy: number,
  baseRGB: [number, number, number],
  edgeColor: string
) {
  const h = size / 2;
  const raw: Vec3[] = [
    { x: -h, y: -h, z: -h },
    { x: h, y: -h, z: -h },
    { x: h, y: h, z: -h },
    { x: -h, y: h, z: -h },
    { x: -h, y: -h, z: h },
    { x: h, y: -h, z: h },
    { x: h, y: h, z: h },
    { x: -h, y: h, z: h },
  ].map((p) => {
    const r = rotY(rotX(p, localRx), localRy);
    return { x: r.x + center.x, y: r.y + center.y, z: r.z + center.z };
  });

  const faces: [number, number, number, number][] = [
    [4, 5, 6, 7], // front
    [1, 0, 3, 2], // back
    [0, 4, 7, 3], // left
    [5, 1, 2, 6], // right
    [3, 7, 6, 2], // top
    [0, 1, 5, 4], // bottom
  ];

  return faces.map((idxs) => ({
    pts: idxs.map((i) => raw[i]),
    baseRGB,
    edgeColor,
  }));
}

function buildOctagonalPrism(
  centerY: number,
  radius: number,
  height: number,
  sides: number,
  baseRGB: [number, number, number],
  topRGB: [number, number, number],
  edgeColor: string
) {
  const halfH = height / 2;
  const topRing: Vec3[] = [];
  const botRing: Vec3[] = [];
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + Math.PI / sides;
    const x = Math.cos(ang) * radius;
    const z = Math.sin(ang) * radius;
    topRing.push({ x, y: centerY + halfH, z });
    botRing.push({ x, y: centerY - halfH, z });
  }

  const polys: {
    pts: Vec3[];
    baseRGB: [number, number, number];
    edgeColor: string;
    alpha?: number;
  }[] = [];

  // Top & Bottom caps
  polys.push({ pts: [...topRing].reverse(), baseRGB: topRGB, edgeColor });
  polys.push({ pts: [...botRing], baseRGB, edgeColor });

  // Side facets
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    polys.push({
      pts: [botRing[i], botRing[next], topRing[next], topRing[i]],
      baseRGB,
      edgeColor,
    });
  }

  return polys;
}

function buildCrystalMonolith(palette: DerivedAccentPalette) {
  // Architectural double-beveled glass monolith shaded with active theme accent
  const w = 0.72;
  const h = 1.04;
  const midY = 0.42;
  const top: Vec3 = { x: 0, y: h, z: 0 };
  const bot: Vec3 = { x: 0, y: -h, z: 0 };
  const upper: Vec3[] = [];
  const lower: Vec3[] = [];
  const sides = 6;
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2 + Math.PI / 6;
    upper.push({ x: Math.cos(ang) * w, y: midY, z: Math.sin(ang) * w });
    lower.push({ x: Math.cos(ang) * w, y: -midY, z: Math.sin(ang) * w });
  }

  const polys: {
    pts: Vec3[];
    baseRGB: [number, number, number];
    edgeColor: string;
    alpha?: number;
  }[] = [];

  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    // Upper crown
    polys.push({
      pts: [top, upper[next], upper[i]],
      baseRGB: palette.prismCrownRgb,
      edgeColor: palette.prismEdgeRgba,
      alpha: 0.94,
    });
    // Mid vertical machined facets
    polys.push({
      pts: [upper[i], upper[next], lower[next], lower[i]],
      baseRGB: i % 2 === 0 ? palette.prismCoreRgb : palette.prismCrownRgb,
      edgeColor: palette.prismEdgeRgba,
      alpha: 0.95,
    });
    // Lower tapered base
    polys.push({
      pts: [lower[i], lower[next], bot],
      baseRGB: palette.prismDeepRgb,
      edgeColor: palette.ringBackRgba,
      alpha: 0.94,
    });
  }

  return polys;
}

/**
 * Interactive real-time 3D perspective studio engine on HiDPI HTML5 Canvas.
 * Renders true Z-sorted 3D solid geometry with Phong specular lighting,
 * interleaved orbital rings, and 360-degree mouse/touch drag-to-orbit.
 */
export function Studio3DCanvas({
  variant = 'studio',
  heightClass = 'h-[270px] sm:h-[310px]',
  interactive = true,
  metricPct = 68,
  accentColor = DEFAULT_ACCENT_COLOR,
  flatMode = false,
  ariaLabel,
}: Studio3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isTouchViewport, setIsTouchViewport] = useState(false);

  const basePitch = variant === 'vault' ? 0.38 : 0.26;
  const stateRef = useRef({
    yaw: variant === 'vault' ? 0.55 : 0.42,
    pitch: basePitch,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    time: 0,
    pointerLightX: 0.45,
    pointerLightY: -0.65,
  });

  useEffect(() => {
    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionMedia.matches) {
      setIsPaused(true);
    }

    const touchMedia = window.matchMedia('(hover: none), (pointer: coarse), (max-width: 1023px)');
    const syncTouch = () => setIsTouchViewport(touchMedia.matches);
    syncTouch();
    touchMedia.addEventListener('change', syncTouch);
    return () => touchMedia.removeEventListener('change', syncTouch);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const palette = deriveAccentPalette(accentColor);
    const studioCrystal = buildCrystalMonolith(palette);

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 400;
      const cssH = canvas.clientHeight || 280;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      const st = stateRef.current;
      if (!flatMode && !isPaused) {
        st.time += dt;
        if (isTouchViewport) {
          // Pure autonomous cinematic 3D orbit on mobile/touch (never interferes with vertical scroll)
          st.yaw += dt * 0.52;
          st.pitch = basePitch + Math.sin(st.time * 0.72) * 0.12;
          st.pointerLightX = Math.sin(st.time * 0.55) * 0.6;
        } else if (!st.dragging) {
          st.yaw += dt * 0.42 + st.velYaw;
          st.pitch = clamp(st.pitch + st.velPitch, -0.85, 0.95);
          st.velYaw *= 0.92;
          st.velPitch *= 0.92;
        }
      } else if (!st.dragging) {
        st.yaw += st.velYaw;
        st.pitch = clamp(st.pitch + st.velPitch, -0.85, 0.95);
        st.velYaw *= 0.85;
        st.velPitch *= 0.85;
      }

      const cx = cssW * 0.5;
      const cy = cssH * 0.51;
      const scale = Math.min(cssW, cssH) * 0.42;
      const camZ = 4.9;

      const worldTransform = (v: Vec3): Vec3 => {
        const yRot = rotY(v, st.yaw);
        return rotX(yRot, st.pitch);
      };

      const project = (v: Vec3) => {
        const zDepth = camZ - v.z;
        const factor = (scale * 3.2) / Math.max(1.2, zDepth);
        return {
          x: cx + v.x * factor,
          y: cy - v.y * factor,
          factor,
          zDepth,
        };
      };

      // Dual studio lighting: overhead cool key light + emerald rim back-light
      const keyLight = normalize({
        x: st.pointerLightX,
        y: 0.78,
        z: 0.85,
      });
      const rimLight = normalize({ x: -0.7, y: -0.35, z: 0.6 });
      const viewDir = { x: 0, y: 0, z: 1 };

      // 1. Subtle 3D Perspective Studio Floor Shadow & Calibration Ring
      const floorCenter = project(worldTransform({ x: 0, y: -1.52, z: 0 }));
      const floorRx = scale * 1.08;
      const floorRy = Math.max(10, scale * 0.28 * Math.abs(Math.cos(st.pitch * 0.65)));

      const floorGrad = ctx.createRadialGradient(
        floorCenter.x,
        floorCenter.y,
        4,
        floorCenter.x,
        floorCenter.y,
        floorRx
      );
      floorGrad.addColorStop(0, palette.floorGlowRgba);
      floorGrad.addColorStop(0.5, palette.ringBackRgba);
      floorGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.ellipse(floorCenter.x, floorCenter.y, floorRx, floorRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle architectural 3D floor orbit rings
      for (const rMult of [0.68, 1.05]) {
        ctx.beginPath();
        const segs = 48;
        for (let i = 0; i <= segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const p = project(
            worldTransform({
              x: Math.cos(ang) * 1.48 * rMult,
              y: -1.48,
              z: Math.sin(ang) * 1.48 * rMult,
            })
          );
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = rMult < 1 ? palette.ringBackRgba : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const drawList: DrawItem[] = [];

      const pushPolygon = (
        worldPts: Vec3[],
        baseRGB: [number, number, number],
        edgeColor: string,
        alpha = 0.96,
        doubleSided = false
      ) => {
        const e1 = sub(worldPts[1], worldPts[0]);
        const e2 = sub(worldPts[2], worldPts[0]);
        const n = normalize(cross(e1, e2));
        if (!doubleSided && n.z <= -0.08) return;

        const facingN = n.z < 0 ? { x: -n.x, y: -n.y, z: -n.z } : n;
        const diff = Math.max(0, dot(facingN, keyLight));
        const rim = Math.max(0, dot(facingN, rimLight));
        const halfVec = normalize({
          x: keyLight.x + viewDir.x,
          y: keyLight.y + viewDir.y,
          z: keyLight.z + viewDir.z,
        });
        const spec = Math.pow(Math.max(0, dot(facingN, halfVec)), 28);

        const shade = 0.34 + diff * 0.72 + rim * 0.16;
        const r = Math.round(clamp(baseRGB[0] * shade + spec * 175, 0, 255));
        const g = Math.round(clamp(baseRGB[1] * shade + spec * 215, 0, 255));
        const b = Math.round(clamp(baseRGB[2] * shade + spec * 190, 0, 255));

        const avgZ = worldPts.reduce((s, p) => s + p.z, 0) / worldPts.length;
        const projPts = worldPts.map(project);

        drawList.push({
          depth: avgZ,
          draw: (c) => {
            c.beginPath();
            projPts.forEach((pt, idx) => {
              if (idx === 0) c.moveTo(pt.x, pt.y);
              else c.lineTo(pt.x, pt.y);
            });
            c.closePath();
            c.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            c.fill();
            c.strokeStyle = edgeColor;
            c.lineWidth = 1;
            c.stroke();
          },
        });
      };

      const pushRing = (
        radius: number,
        tiltX: number,
        tiltZ: number,
        spinOffset: number,
        colorFront: string,
        colorBack: string,
        lineWidth: number,
        arcFraction = 1
      ) => {
        const segments = 44;
        const maxSeg = Math.max(2, Math.round(segments * arcFraction));
        for (let i = 0; i < maxSeg; i++) {
          const a0 = (i / segments) * Math.PI * 2 + spinOffset;
          const a1 = ((i + 1) / segments) * Math.PI * 2 + spinOffset;
          const local0 = rotZ(rotX({ x: Math.cos(a0) * radius, y: 0, z: Math.sin(a0) * radius }, tiltX), tiltZ);
          const local1 = rotZ(rotX({ x: Math.cos(a1) * radius, y: 0, z: Math.sin(a1) * radius }, tiltX), tiltZ);
          const w0 = worldTransform(local0);
          const w1 = worldTransform(local1);
          const midZ = (w0.z + w1.z) * 0.5;
          const p0 = project(w0);
          const p1 = project(w1);

          drawList.push({
            depth: midZ,
            draw: (c) => {
              c.beginPath();
              c.moveTo(p0.x, p0.y);
              c.lineTo(p1.x, p1.y);
              c.strokeStyle = midZ >= 0 ? colorFront : colorBack;
              c.lineWidth = midZ >= 0 ? lineWidth : Math.max(1, lineWidth * 0.72);
              c.lineCap = 'round';
              c.stroke();
            },
          });
        }
      };

      if (variant === 'studio') {
        const hoverFloat = flatMode ? 0 : Math.sin(st.time * 1.5) * 0.08;

        // Central Machined Emerald Studio Prism
        for (const poly of studioCrystal) {
          const wPts = poly.pts.map((p) =>
            worldTransform({ x: p.x, y: p.y + hoverFloat, z: p.z })
          );
          pushPolygon(wPts, poly.baseRGB, poly.edgeColor, poly.alpha ?? 0.94);
        }

        // 3 Precision Interleaved 3D Optical Aperture Gimbal Rings
        pushRing(
          1.46,
          0.48,
          0.18,
          st.time * 0.35,
          palette.ringFrontRgba,
          palette.ringBackRgba,
          2.6,
          Math.max(0.28, metricPct / 100)
        );
        pushRing(
          1.46,
          0.48,
          0.18,
          st.time * 0.35,
          'rgba(255, 255, 255, 0.24)',
          'rgba(255, 255, 255, 0.08)',
          1.35,
          1
        );
        pushRing(
          1.22,
          -0.88,
          0.54,
          -st.time * 0.28,
          'rgba(226, 232, 240, 0.56)',
          'rgba(148, 163, 184, 0.16)',
          1.8,
          1
        );
        pushRing(
          1.68,
          1.12,
          -0.44,
          st.time * 0.2,
          palette.prismEdgeRgba,
          palette.ringBackRgba,
          1.2,
          0.76
        );

        // 3 Orbiting 3D Sculpted Creative Cubes (Photo, Video, Graphic Design)
        const nodes: {
          radius: number;
          speed: number;
          phase: number;
          yAmp: number;
          size: number;
          rgb: [number, number, number];
          edge: string;
        }[] = [
          {
            radius: 1.56,
            speed: 0.65,
            phase: 0.4,
            yAmp: 0.46,
            size: 0.26,
            rgb: palette.prismCrownRgb,
            edge: palette.prismEdgeRgba,
          },
          {
            radius: 1.44,
            speed: 0.52,
            phase: 2.5,
            yAmp: -0.52,
            size: 0.22,
            rgb: [226, 232, 240],
            edge: 'rgba(255, 255, 255, 0.78)',
          },
          {
            radius: 1.66,
            speed: 0.44,
            phase: 4.5,
            yAmp: 0.32,
            size: 0.20,
            rgb: palette.rawRgb,
            edge: 'rgba(255, 255, 255, 0.72)',
          },
        ];

        for (const node of nodes) {
          const ang = st.time * node.speed + node.phase;
          const center: Vec3 = {
            x: Math.cos(ang) * node.radius,
            y: Math.sin(ang * 1.2) * node.yAmp + hoverFloat,
            z: Math.sin(ang) * node.radius,
          };
          const cubePolys = buildCubeMesh(
            center,
            node.size,
            st.time * 0.9 + node.phase,
            st.time * 1.1,
            node.rgb,
            node.edge
          );
          for (const poly of cubePolys) {
            pushPolygon(poly.pts.map(worldTransform), poly.baseRGB, poly.edgeColor, 0.95);
          }
        }
      } else {
        // Variant: 'vault' (Finance Database 3D Extruded Revenue Vault)
        const hover = flatMode ? 0 : Math.sin(st.time * 1.3) * 0.05;
        const tiers = [
          {
            y: -0.68,
            r: 1.16,
            h: 0.34,
            rgb: [30, 41, 59] as [number, number, number],
            top: [51, 65, 85] as [number, number, number],
            edge: 'rgba(226, 232, 240, 0.28)',
          },
          {
            y: -0.22,
            r: 0.90,
            h: 0.38,
            rgb: palette.prismDeepRgb,
            top: palette.prismCoreRgb,
            edge: palette.prismEdgeRgba,
          },
          {
            y: 0.28 + hover,
            r: 0.64,
            h: 0.42,
            rgb: palette.prismCoreRgb,
            top: palette.prismCrownRgb,
            edge: palette.ringFrontRgba,
          },
        ];

        for (const tier of tiers) {
          const polys = buildOctagonalPrism(tier.y, tier.r, tier.h, 8, tier.rgb, tier.top, tier.edge);
          for (const poly of polys) {
            pushPolygon(poly.pts.map(worldTransform), poly.baseRGB, poly.edgeColor, 0.96);
          }
        }

        // Apex floating ledger diamond cube
        const apexCube = buildCubeMesh(
          { x: 0, y: 0.96 + hover * 1.4, z: 0 },
          0.34,
          Math.PI / 4 + st.time * 0.6,
          Math.PI / 4 + st.time * 0.8,
          palette.rawRgb,
          'rgba(255, 255, 255, 0.8)'
        );
        for (const poly of apexCube) {
          pushPolygon(poly.pts.map(worldTransform), poly.baseRGB, poly.edgeColor, 0.96);
        }

        // Two precision 3D orbital financial telemetry rings
        pushRing(
          1.54,
          0.34,
          -0.22,
          st.time * 0.3,
          palette.ringFrontRgba,
          palette.ringBackRgba,
          2.8,
          Math.max(0.18, metricPct / 100)
        );
        pushRing(
          1.54,
          0.34,
          -0.22,
          st.time * 0.3,
          'rgba(255, 255, 255, 0.22)',
          'rgba(255, 255, 255, 0.08)',
          1.2,
          1
        );
        pushRing(
          1.34,
          -0.68,
          0.38,
          -st.time * 0.24,
          'rgba(251, 191, 36, 0.62)',
          'rgba(251, 191, 36, 0.16)',
          1.5,
          0.82
        );
      }

      // Painter's Algorithm Z-sort (back to front)
      drawList.sort((a, b) => a.depth - b.depth);
      for (const item of drawList) {
        item.draw(ctx);
      }

      ctx.restore();

      if (!flatMode && (!isPaused || st.dragging || Math.abs(st.velYaw) > 0.0005)) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [variant, basePitch, metricPct, accentColor, isPaused, flatMode, isDragging, isTouchViewport]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Never hijack touch scrolling on mobile/tablet
    if (!interactive || flatMode || isTouchViewport || e.pointerType === 'touch') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.velYaw = 0;
    stateRef.current.velPitch = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || flatMode || isTouchViewport || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    stateRef.current.pointerLightX = ((e.clientX - rect.left) / rect.width - 0.5) * 1.4;
    stateRef.current.pointerLightY = ((e.clientY - rect.top) / rect.height - 0.5) * 1.2;

    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.yaw += dx * 0.011;
    stateRef.current.pitch = clamp(stateRef.current.pitch + dy * 0.009, -0.85, 0.95);
    stateRef.current.velYaw = dx * 0.0025;
    stateRef.current.velPitch = dy * 0.0018;
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
    setIsDragging(false);
  };

  const handleResetView = () => {
    stateRef.current.yaw = variant === 'vault' ? 0.55 : 0.42;
    stateRef.current.pitch = variant === 'vault' ? 0.38 : 0.26;
    stateRef.current.velYaw = 0.025;
    stateRef.current.velPitch = 0;
    setIsDragging((v) => !v);
    setTimeout(() => setIsDragging(false), 16);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (flatMode) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stateRef.current.yaw -= 0.22;
      setIsDragging((v) => !v);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stateRef.current.yaw += 0.22;
      setIsDragging((v) => !v);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      stateRef.current.pitch = clamp(stateRef.current.pitch - 0.16, -0.85, 0.95);
      setIsDragging((v) => !v);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stateRef.current.pitch = clamp(stateRef.current.pitch + 0.16, -0.85, 0.95);
      setIsDragging((v) => !v);
    }
  };

  return (
    <div className={`relative w-full ${heightClass} select-none ${isTouchViewport ? 'touch-pan-y' : ''}`}>
      <canvas
        ref={canvasRef}
        tabIndex={interactive && !flatMode && !isTouchViewport ? 0 : -1}
        role="img"
        aria-label={
          ariaLabel ||
          (variant === 'vault'
            ? 'Visualisasi 3D Interaktif Brankas Pendapatan Ruma Diary Studio'
            : 'Visualisasi 3D Interaktif Monolit Optik Ruma Diary Studio')
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`w-full h-full block rounded-[18px] ${
          isTouchViewport
            ? 'touch-pan-y pointer-events-none'
            : interactive && !flatMode
              ? isDragging
                ? 'touch-none cursor-grabbing'
                : 'touch-none cursor-grab'
              : 'cursor-default'
        }`}
      />

      {interactive && !flatMode && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          {!isTouchViewport ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-black/45 border border-white/12 text-xs font-medium text-[#D6DBE5]">
              <Move3d className="w-3.5 h-3.5" style={{ color: 'var(--accent-text-dark, #34D399)' }} aria-hidden="true" strokeWidth={1.85} />
              <span>Geser 360°</span>
            </div>
          ) : (
            <span />
          )}

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-pressed={isPaused}
              aria-label={isPaused ? 'Putar animasi 3D' : 'Jeda animasi 3D'}
              title={isPaused ? 'Putar 3D' : 'Jeda 3D'}
              className="h-9 w-9 rounded-[9px] bg-black/50 hover:bg-black/70 border border-white/15 text-white flex items-center justify-center transition-colors"
            >
              {isPaused ? (
                <Play className="w-3.5 h-3.5" style={{ color: 'var(--accent-text-dark, #34D399)' }} aria-hidden="true" strokeWidth={2} />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
              )}
            </button>
            {!isTouchViewport && (
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset sudut kamera 3D"
                title="Reset sudut 3D"
                className="h-9 w-9 rounded-[9px] bg-black/50 hover:bg-black/70 border border-white/15 text-white flex items-center justify-center transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
