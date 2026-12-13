import { useMemo, useState } from 'react';
import type { FinanceBucket } from '../../utils/financeDatabase';
import { formatIDR } from '../../utils/format';
import { DEFAULT_ACCENT_COLOR, deriveAccentPalette } from '../../utils/themeAccent';

interface RevenueBarChart3DProps {
  buckets: FinanceBucket[];
  selectedBucketKey: string | null;
  onSelectBucket: (key: string | null) => void;
  accentColor?: string;
  flatMode?: boolean;
}

function formatCompactIDR(value: number): string {
  if (value <= 0) return 'Rp 0';
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, '')} M`;
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')} jt`;
  }
  if (value >= 1_000) {
    return `Rp ${Math.round(value / 1_000)} rb`;
  }
  return formatIDR(value);
}

/**
 * Interactive 3D Isometric Extruded Revenue Bar Chart.
 * Each period column renders three shaded 3D faces (front, bright top bevel cap,
 * shaded right depth face) with subtle floor elevation shadow and keyboard/pointer selection.
 */
export function RevenueBarChart3D({
  buckets,
  selectedBucketKey,
  onSelectBucket,
  accentColor = DEFAULT_ACCENT_COLOR,
  flatMode = false,
}: RevenueBarChart3DProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const palette = useMemo(() => deriveAccentPalette(accentColor), [accentColor]);

  const maxTotal = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.total, b.paid + b.unpaid))
  );

  const activeKey = hoveredKey ?? selectedBucketKey;
  const inspectedBucket =
    buckets.find((b) => b.key === activeKey) ??
    buckets.find((b) => b.isCurrent) ??
    buckets[buckets.length - 1] ??
    null;

  const hasAnyValue = buckets.some((b) => b.total > 0);

  return (
    <div className="space-y-4">
      {/* Live Inspected Period Readout Strip */}
      <div className="rounded-[14px] bg-[var(--surface-well)] border border-[var(--border-subtle)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--label-secondary)]">
            {selectedBucketKey ? 'Periode Dipilih (Klik lagi untuk reset)' : 'Detail Periode Disorot'}
          </div>
          <div className="text-[14px] font-semibold text-[var(--label-primary)] truncate">
            {inspectedBucket ? inspectedBucket.fullLabel : 'Belum ada transaksi'}
          </div>
        </div>

        {inspectedBucket && (
          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
            <div>
              <span className="text-[var(--label-secondary)]">Lunas: </span>
              <strong className="text-accent font-semibold">
                {formatIDR(inspectedBucket.paid)}
              </strong>{' '}
              <span className="text-[var(--label-tertiary)]">
                ({inspectedBucket.paidCount})
              </span>
            </div>
            <div>
              <span className="text-[var(--label-secondary)]">Belum Bayar: </span>
              <strong className="text-[#B45309] dark:text-[#FBBF24] font-semibold">
                {formatIDR(inspectedBucket.unpaid)}
              </strong>{' '}
              <span className="text-[var(--label-tertiary)]">
                ({inspectedBucket.unpaidCount})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 3D Extruded Isometric Bar Stage */}
      <div className="relative rounded-[18px] bg-[var(--surface-secondary)] border border-[var(--border-hairline)] p-4 sm:p-5 overflow-x-auto">
        {/* Subtle horizontal scale guide lines */}
        <div className="min-w-[540px] relative pt-5 pb-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-5 bottom-12 flex flex-col justify-between"
          >
            {[1, 0.66, 0.33, 0].map((ratio, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 border-b border-dashed border-[var(--border-subtle)] pb-1"
              >
                <span className="text-xs text-[var(--label-tertiary)] tabular-nums w-16 shrink-0">
                  {hasAnyValue ? formatCompactIDR(Math.round(maxTotal * ratio)) : idx === 3 ? 'Rp 0' : ''}
                </span>
              </div>
            ))}
          </div>

          {/* 3D Bars Row */}
          <div
            className="relative z-10 pl-[72px] pr-2 flex items-end justify-between gap-2 sm:gap-3"
            style={{ height: 224 }}
          >
            {buckets.map((bucket) => {
              const paidPct = hasAnyValue ? (bucket.paid / maxTotal) * 100 : 0;
              const unpaidPct = hasAnyValue ? (bucket.unpaid / maxTotal) * 100 : 0;
              const paidPx = bucket.paid > 0 ? Math.max(14, Math.round((paidPct / 100) * 164)) : 0;
              const unpaidPx = bucket.unpaid > 0 ? Math.max(10, Math.round((unpaidPct / 100) * 164)) : 0;
              const totalPx = Math.min(168, paidPx + unpaidPx);

              const isSelected = selectedBucketKey === bucket.key;
              const isHovered = hoveredKey === bucket.key;
              const isHighlighted = isSelected || isHovered;
              const depthX = flatMode ? 0 : 8;
              const depthY = flatMode ? 0 : 6;

              return (
                <button
                  key={bucket.key}
                  type="button"
                  onClick={() =>
                    onSelectBucket(isSelected ? null : bucket.key)
                  }
                  onMouseEnter={() => setHoveredKey(bucket.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(bucket.key)}
                  onBlur={() => setHoveredKey(null)}
                  aria-pressed={isSelected}
                  aria-label={`${bucket.fullLabel}: Lunas ${formatIDR(bucket.paid)}, Belum Bayar ${formatIDR(bucket.unpaid)}`}
                  className="group flex-1 min-w-[44px] h-full flex flex-col items-center justify-end focus-visible:outline-2 rounded-[10px] pb-1 transition-transform duration-200"
                >
                  {/* Floating compact amount label on active/peak bar */}
                  <div
                    className={`mb-2 text-xs font-semibold tabular-nums whitespace-nowrap transition-opacity ${
                      isHighlighted && bucket.total > 0
                        ? 'opacity-100 text-[var(--label-primary)]'
                        : 'opacity-0'
                    }`}
                  >
                    {formatCompactIDR(bucket.total)}
                  </div>

                  {/* 3D Isometric Prism Assembly */}
                  <div
                    className="relative flex flex-col justify-end items-center transition-transform duration-200"
                    style={{
                      width: 28,
                      height: 170,
                      transform: isHighlighted && !flatMode ? 'translateY(-4px)' : 'translateY(0px)',
                    }}
                  >
                    {/* Subtle ground shadow plate */}
                    {!flatMode && (
                      <div
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-1 right-0 h-2 rounded-full blur-[2px] transition-opacity"
                        style={{
                          backgroundColor:
                            bucket.total > 0
                              ? 'rgba(15, 23, 42, 0.24)'
                              : 'rgba(15, 23, 42, 0.08)',
                          transform: `translateX(${depthX * 0.45}px)`,
                        }}
                      />
                    )}

                    {totalPx === 0 ? (
                      /* Empty 3D Floor Pedestal Tile */
                      <div
                        aria-hidden="true"
                        className="relative w-full h-[5px] rounded-[2px] bg-[var(--surface-well)] border border-[var(--border-hairline)]"
                      />
                    ) : (
                      <div
                        className="relative w-full transition-[height] duration-300 ease-out"
                        style={{ height: totalPx }}
                      >
                        {/* TOP 3D BEVEL CAP */}
                        {!flatMode && (
                          <div
                            aria-hidden="true"
                            className="absolute left-0 right-0"
                            style={{
                              top: -depthY,
                              height: depthY,
                              transformOrigin: 'bottom left',
                              transform: 'skewX(-52deg)',
                              background:
                                unpaidPx > 0
                                  ? 'linear-gradient(90deg, #FBBF24, #FDE68A)'
                                  : `linear-gradient(90deg, ${palette.barTopCapStart}, ${palette.barTopCapEnd})`,
                              borderTop: '1px solid rgba(255,255,255,0.45)',
                            }}
                          />
                        )}

                        {/* RIGHT 3D SHADED DEPTH FACE */}
                        {!flatMode && (
                          <div
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 flex flex-col overflow-hidden"
                            style={{
                              right: -depthX,
                              width: depthX,
                              transformOrigin: 'top left',
                              transform: 'skewY(-38deg)',
                            }}
                          >
                            {unpaidPx > 0 && (
                              <div
                                style={{
                                  height: unpaidPx,
                                  backgroundColor: '#92400E',
                                }}
                              />
                            )}
                            {paidPx > 0 && (
                              <div
                                style={{
                                  flex: 1,
                                  backgroundColor: palette.barSideShade,
                                }}
                              />
                            )}
                          </div>
                        )}

                        {/* FRONT ILLUMINATED FACE (Stacked Unpaid on Top + Theme-Colored Paid Base) */}
                        <div
                          className={`relative w-full h-full flex flex-col overflow-hidden rounded-t-[2px] border transition-all ${
                            isSelected
                              ? 'border-[var(--accent-ring)] ring-2 ring-[var(--accent-ring)]/40'
                              : 'border-white/15'
                          }`}
                        >
                          {unpaidPx > 0 && (
                            <div
                              style={{
                                height: unpaidPx,
                                background:
                                  'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)',
                              }}
                            />
                          )}
                          {paidPx > 0 && (
                            <div
                              style={{
                                flex: 1,
                                background: `linear-gradient(180deg, ${palette.barFrontTop} 0%, ${palette.barFrontBottom} 100%)`,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* X-Axis Period Label */}
                  <span
                    className={`mt-2.5 text-xs tabular-nums whitespace-nowrap px-1.5 py-0.5 rounded-[6px] transition-colors ${
                      isSelected
                        ? 'bg-accent-solid text-white font-semibold'
                        : bucket.isCurrent
                          ? 'text-accent font-semibold'
                          : 'text-[var(--label-secondary)] font-medium'
                    }`}
                  >
                    {bucket.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Legend */}
        <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--label-secondary)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[3px]"
                style={{
                  background: `linear-gradient(180deg, ${palette.barFrontTop}, ${palette.barFrontBottom})`,
                }}
                aria-hidden="true"
              />
              <span>Pendapatan Masuk (Lunas)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] bg-gradient-to-b from-[#F59E0B] to-[#B45309]" aria-hidden="true" />
              <span>Piutang (Belum Bayar)</span>
            </span>
          </div>
          <span className="text-[var(--label-tertiary)]">
            Klik batang 3D untuk memfilter tabel transaksi di bawah
          </span>
        </div>
      </div>
    </div>
  );
}
