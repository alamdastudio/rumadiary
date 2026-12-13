import React, { useEffect, useState } from 'react';
import { Box, Layers } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Studio3DCanvas } from './Studio3DCanvas';

interface SpatialStage3DProps {
  studioName: string;
  tagline: string;
  activeProjects: number;
  totalProjects: number;
  productionPct: number;
  collectionPct: number;
  unpaidInvoicesCount: number;
  accentColor?: string;
}

/**
 * Interactive Apple Spatial 3D Studio Showcase Stage.
 * Combines a real-time 360-degree drag-to-orbit 3D Optical Monolith & Aperture Rig
 * with floating CSS 3D HUD planes (translateZ depth layers) displaying real workspace data.
 */
export function SpatialStage3D({
  studioName,
  tagline,
  activeProjects,
  totalProjects,
  productionPct,
  collectionPct,
  unpaidInvoicesCount,
  accentColor,
}: SpatialStage3DProps) {
  const [spatialEnabled, setSpatialEnabled] = useState(true);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({
    rx: 3,
    ry: -4,
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) {
      setSpatialEnabled(false);
    }
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spatialEnabled || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 8).toFixed(2)),
      ry: Number((nx * 9).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 3, ry: -4 });
  };

  const transformStyle = spatialEnabled
    ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
    : 'rotateX(0deg) rotateY(0deg)';

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="spatial-scene relative"
    >
      <div
        className="spatial-rig relative rounded-[24px] bg-[#0E1218] text-[#F5F5F7] border border-white/14 p-4 sm:p-5 shadow-[0_28px_64px_-18px_rgba(15,23,42,0.52),0_6px_0_-1px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)]"
        style={{ transform: transformStyle }}
      >
        {/* Architectural studio lighting backdrop inside the 3D stage */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[24px]"
          style={{
            background:
              'radial-gradient(460px circle at 50% 38%, rgba(var(--accent-rgb), 0.34), transparent 65%), linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 40%)',
          }}
        />

        {/* Layer 1 (Z = 18px): Studio Identity Bar + 3D Toggle */}
        <div className="spatial-layer-1 relative flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              size={32}
              accentColor={accentColor}
              title={studioName}
              className="h-8 w-8 rounded-[9px] shadow-sm"
            />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold tracking-tight text-white truncate">
                {studioName}
              </div>
              <div className="text-xs text-[#B4BAC6] truncate">
                {tagline}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSpatialEnabled((v) => !v)}
            aria-pressed={spatialEnabled}
            aria-label={spatialEnabled ? 'Nonaktifkan tampilan 3D' : 'Aktifkan tampilan 3D'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[10px] bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-medium text-white transition shrink-0"
          >
            {spatialEnabled ? (
              <Box className="w-3.5 h-3.5" style={{ color: 'var(--accent-text-dark, #34D399)' }} aria-hidden="true" strokeWidth={1.85} />
            ) : (
              <Layers className="w-3.5 h-3.5 text-[#B4BAC6]" aria-hidden="true" strokeWidth={1.85} />
            )}
            <span>{spatialEnabled ? '3D Aktif' : 'Datar'}</span>
          </button>
        </div>

        {/* Layer 2 (Z = 34px): Interactive 360-Degree Real-Time 3D Sculpture Canvas */}
        <div className="spatial-layer-2 relative my-2.5 rounded-[18px] bg-[#090C11]/70 border border-white/10 overflow-hidden">
          <Studio3DCanvas
            variant="studio"
            heightClass="h-[222px] sm:h-[268px]"
            metricPct={productionPct}
            accentColor={accentColor}
            flatMode={!spatialEnabled}
            ariaLabel={`Objek 3D interaktif ${studioName}, progres produksi rata-rata ${productionPct} persen`}
          />

          {/* Floating top-left live progress pill */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 rounded-[10px] bg-black/55 border border-white/12 px-2.5 py-1 sm:px-3 sm:py-1.5">
            <div className="text-[11px] sm:text-xs text-[#B4BAC6]">Progres</div>
            <div
              className="text-[14px] sm:text-[15px] font-bold tabular-nums leading-tight"
              style={{ color: 'var(--accent-text-dark, #34D399)' }}
            >
              {productionPct}%
            </div>
          </div>

          {/* Floating top-right active project counter */}
          <div className="pointer-events-none absolute top-2.5 right-2.5 sm:top-3 sm:right-3 rounded-[10px] bg-black/55 border border-white/12 px-2.5 py-1 sm:px-3 sm:py-1.5 text-right">
            <div className="text-[11px] sm:text-xs text-[#B4BAC6]">Aktif</div>
            <div className="text-[14px] sm:text-[15px] font-bold text-white tabular-nums leading-tight">
              {activeProjects} proyek
            </div>
          </div>
        </div>

        {/* Layer 3 (Z = 48px): Floating Elevated Telemetry Dock */}
        <div className="spatial-layer-3 relative grid grid-cols-3 gap-1.5 sm:gap-2 pt-1">
          <div className="rounded-xl bg-white/[0.08] border border-white/12 px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.65)] min-w-0">
            <div className="text-[11px] sm:text-xs text-[#B4BAC6] leading-tight">Total</div>
            <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold text-white tabular-nums">
              {totalProjects}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.08] border border-white/12 px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.65)] min-w-0">
            <div className="text-[11px] sm:text-xs text-[#B4BAC6] leading-tight">Lunas</div>
            <div
              className="mt-0.5 text-[14px] sm:text-[15px] font-semibold tabular-nums"
              style={{ color: 'var(--accent-text-dark, #34D399)' }}
            >
              {collectionPct}%
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.08] border border-white/12 px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.65)] min-w-0">
            <div className="text-[11px] sm:text-xs text-[#B4BAC6] leading-tight">Tagihan</div>
            <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold text-white tabular-nums leading-tight">
              {unpaidInvoicesCount === 0 ? 'Lunas' : `${unpaidInvoicesCount} klien`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
