import React, { useState } from 'react';
import { Box, Layers } from 'lucide-react';
import { formatIDR } from '../../utils/format';
import { BrandLogo } from '../ui/BrandLogo';
import { Studio3DCanvas } from '../ui/Studio3DCanvas';

interface FinanceVaultStage3DProps {
  studioName: string;
  totalPaid: number;
  totalUnpaid: number;
  collectionPct: number;
  totalTransactions: number;
  accentColor?: string;
  spatialEnabled: boolean;
  onToggleSpatial: () => void;
}

/**
 * Interactive 3D Revenue Vault Stage.
 * Shares exact architectural frame, BrandLogo identity bar, desktop 3D CSS tilt,
 * and sculptural Crystal Monolith aesthetic with SpatialStage3D on the Home screen.
 */
export function FinanceVaultStage3D({
  studioName,
  totalPaid,
  totalUnpaid,
  collectionPct,
  totalTransactions,
  accentColor,
  spatialEnabled,
  onToggleSpatial,
}: FinanceVaultStage3DProps) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({
    rx: 3,
    ry: -4,
  });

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
        {/* Unified studio lighting backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[24px]"
          style={{
            background:
              'radial-gradient(460px circle at 50% 38%, rgba(var(--accent-rgb), 0.34), transparent 65%), linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 40%)',
          }}
        />

        {/* Layer 1: Identical BrandLogo Header Bar + 3D Toggle */}
        <div className="spatial-layer-1 relative flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              size={32}
              accentColor={accentColor}
              title={studioName}
              className="h-8 w-8 rounded-[9px] shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold tracking-tight text-white truncate">
                Brankas Pendapatan
              </div>
              <div className="text-xs text-[#B4BAC6] truncate">
                {studioName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSpatial}
            aria-pressed={spatialEnabled}
            aria-label={spatialEnabled ? 'Nonaktifkan tampilan 3D' : 'Aktifkan tampilan 3D'}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[10px] bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-medium text-white transition shrink-0"
          >
            {spatialEnabled ? (
              <Box
                className="w-3.5 h-3.5"
                style={{ color: 'var(--accent-text-dark, #34D399)' }}
                aria-hidden="true"
                strokeWidth={1.85}
              />
            ) : (
              <Layers className="w-3.5 h-3.5 text-[#B4BAC6]" aria-hidden="true" strokeWidth={1.85} />
            )}
            <span>{spatialEnabled ? '3D Aktif' : 'Datar'}</span>
          </button>
        </div>

        {/* Layer 2: Unified Interactive 3D Crystal Sculpture Canvas */}
        <div className="spatial-layer-2 relative my-2.5 rounded-[18px] bg-[#090C11]/70 border border-white/10 overflow-hidden">
          <Studio3DCanvas
            variant="vault"
            heightClass="h-[222px] sm:h-[268px]"
            metricPct={collectionPct}
            accentColor={accentColor}
            flatMode={!spatialEnabled}
            ariaLabel={`Brankas Pendapatan 3D ${studioName}, rasio pelunasan ${collectionPct} persen`}
          />

          <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 rounded-[10px] bg-black/55 border border-white/12 px-2.5 py-1 sm:px-3 sm:py-1.5">
            <div className="text-xs text-[#B4BAC6]">Lunas</div>
            <div
              className="text-[14px] sm:text-[15px] font-bold tabular-nums leading-tight"
              style={{ color: 'var(--accent-text-dark, #34D399)' }}
            >
              {collectionPct}%
            </div>
          </div>

          <div className="pointer-events-none absolute top-2.5 right-2.5 sm:top-3 sm:right-3 rounded-[10px] bg-black/55 border border-white/12 px-2.5 py-1 sm:px-3 sm:py-1.5 text-right">
            <div className="text-xs text-[#B4BAC6]">Catatan</div>
            <div className="text-[14px] sm:text-[15px] font-bold text-white tabular-nums leading-tight">
              {totalTransactions} transaksi
            </div>
          </div>
        </div>

        {/* Layer 3: Elevated All-Time Cashflow Dock */}
        <div className="spatial-layer-3 relative grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-xl bg-white/[0.08] border border-white/12 px-3 py-2.5 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.65)] min-w-0">
            <div className="text-xs text-[#B4BAC6] leading-tight">
              Total Masuk
            </div>
            <div
              className="mt-1 text-[14px] sm:text-[16px] font-bold tabular-nums leading-tight break-words"
              style={{ color: 'var(--accent-text-dark, #34D399)' }}
            >
              {formatIDR(totalPaid)}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.08] border border-white/12 px-3 py-2.5 shadow-[0_12px_24px_-10px_rgba(0,0,0,0.65)] min-w-0">
            <div className="text-xs text-[#B4BAC6] leading-tight">
              Piutang
            </div>
            <div className="mt-1 text-[14px] sm:text-[16px] font-bold text-[#FBBF24] tabular-nums leading-tight break-words">
              {formatIDR(totalUnpaid)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
