import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ImagePlus,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  clampCropOffset,
  computeAvatarCropBounds,
  renderCroppedAvatar,
  type LoadedImageSource,
} from '../../utils/imageProcessor';
import { SheetModal } from './SheetModal';

interface AvatarCropModalProps {
  open: boolean;
  source: LoadedImageSource | null;
  onClose: () => void;
  onApply: (croppedDataUrl: string) => void;
  onPickAnother?: () => void;
}

const CROP_DIAMETER = 224;
const STAGE_SIZE = 280;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

/**
 * Interactive Apple-style Circular Avatar Cropper.
 * Supports smooth mouse/touch drag, 2-finger pinch zoom, wheel zoom,
 * slider & single-tap directional nudge buttons (WCAG 2.5.7 Dragging Movements).
 */
export function AvatarCropModal({
  open,
  source,
  onClose,
  onApply,
  onPickAnother,
}: AvatarCropModalProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ offsetX: 0, offsetY: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [applying, setApplying] = useState(false);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragLastRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (open && source) {
      setZoom(1);
      setOffset({ offsetX: 0, offsetY: 0 });
      setIsDragging(false);
      pointersRef.current.clear();
      pinchStartRef.current = null;
      dragLastRef.current = null;
    }
  }, [open, source]);

  const bounds = useMemo(() => {
    if (!source) {
      return computeAvatarCropBounds(1, 1, CROP_DIAMETER, 1);
    }
    return computeAvatarCropBounds(source.width, source.height, CROP_DIAMETER, zoom);
  }, [source, zoom]);

  const applyZoom = (nextZoomRaw: number) => {
    if (!source) return;
    const nextZoom = Number(
      Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoomRaw)).toFixed(2)
    );
    const nextBounds = computeAvatarCropBounds(
      source.width,
      source.height,
      CROP_DIAMETER,
      nextZoom
    );
    const ratio = nextZoom / zoom;
    setZoom(nextZoom);
    setOffset((prev) =>
      clampCropOffset(prev.offsetX * ratio, prev.offsetY * ratio, nextBounds)
    );
  };

  const nudgeOffset = (dx: number, dy: number) => {
    setOffset((prev) => clampCropOffset(prev.offsetX + dx, prev.offsetY + dy, bounds));
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ offsetX: 0, offsetY: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragLastRef.current = { x: e.clientX, y: e.clientY };
      pinchStartRef.current = null;
      setIsDragging(true);
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist: Math.max(10, dist), zoom };
      dragLastRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleFactor = dist / pinchStartRef.current.dist;
      applyZoom(pinchStartRef.current.zoom * scaleFactor);
      return;
    }

    if (pointersRef.current.size === 1 && dragLastRef.current) {
      const dx = e.clientX - dragLastRef.current.x;
      const dy = e.clientY - dragLastRef.current.y;
      dragLastRef.current = { x: e.clientX, y: e.clientY };
      setOffset((prev) =>
        clampCropOffset(prev.offsetX + dx, prev.offsetY + dy, bounds)
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      dragLastRef.current = { x: remaining.x, y: remaining.y };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 0) {
      dragLastRef.current = null;
      pinchStartRef.current = null;
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    applyZoom(zoom + delta);
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 12;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nudgeOffset(-step, 0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nudgeOffset(step, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nudgeOffset(0, -step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      nudgeOffset(0, step);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      applyZoom(zoom + 0.15);
    } else if (e.key === '-') {
      e.preventDefault();
      applyZoom(zoom - 0.15);
    }
  };

  const handleConfirm = async () => {
    if (!source || applying) return;
    setApplying(true);
    try {
      const cropped = await renderCroppedAvatar(
        source.dataUrl,
        {
          offsetX: offset.offsetX,
          offsetY: offset.offsetY,
          zoom,
          viewportSize: CROP_DIAMETER,
        },
        256
      );
      onApply(cropped);
    } finally {
      setApplying(false);
    }
  };

  return (
    <SheetModal
      open={open && Boolean(source)}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-md"
      zIndexClass="z-[60]"
      title="Sesuaikan Foto Profil"
      subtitle="Geser foto untuk memposisikan wajah atau logo, lalu atur zoom sesuai keinginan."
      footer={
        <div className="flex items-center justify-between gap-2">
          {onPickAnother ? (
            <button
              type="button"
              onClick={onPickAnother}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
            >
              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
              <span>Ganti File</span>
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-[10px] liquid-btn-glass text-[13px] font-medium"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={applying}
              onClick={handleConfirm}
              className="min-h-[42px] px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              {applying ? 'Menyimpan...' : 'Terapkan Foto'}
            </button>
          </div>
        </div>
      }
    >
      {source && (
        <div className="space-y-4">
          {/* Interactive Circular Framing Stage */}
          <div className="flex flex-col items-center">
            <div
              role="application"
              tabIndex={0}
              aria-label="Area pemotongan foto profil. Geser atau gunakan tombol panah untuk memindahkan posisi foto, dan tombol tambah atau kurang untuk zoom."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              onKeyDown={handleStageKeyDown}
              className={`relative rounded-[22px] bg-[#0B0D12] border border-[var(--border-strong)] overflow-hidden select-none touch-none focus-visible:outline-2 ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{ width: STAGE_SIZE, height: STAGE_SIZE }}
            >
              <img
                src={source.dataUrl}
                alt="Pratinjau foto profil"
                width={source.width}
                height={source.height}
                draggable={false}
                className="pointer-events-none absolute top-1/2 left-1/2 max-w-none select-none will-change-transform"
                style={{
                  width: `${bounds.renderedW}px`,
                  height: `${bounds.renderedH}px`,
                  transform: `translate(calc(-50% + ${offset.offsetX}px), calc(-50% + ${offset.offsetY}px))`,
                }}
              />

              {/* Circular Aperture Mask with Dimmed Surround */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/85"
                style={{
                  width: CROP_DIAMETER,
                  height: CROP_DIAMETER,
                  boxShadow: '0 0 0 9999px rgba(9, 11, 16, 0.64)',
                }}
              >
                {/* Rule-of-thirds hairline guides visible while positioning */}
                <div
                  className={`absolute inset-0 rounded-full overflow-hidden transition-opacity duration-150 ${
                    isDragging ? 'opacity-55' : 'opacity-0'
                  }`}
                >
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/60" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/60" />
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/60" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/60" />
                </div>
              </div>
            </div>

            <p className="mt-2 text-xs text-[var(--label-tertiary)] text-center">
              Geser gambar di dalam lingkaran atau cubit untuk memperbesar.
            </p>
          </div>

          {/* Zoom Slider & Single-Tap Controls */}
          <div className="rounded-2xl bg-[var(--surface-secondary)] border border-[var(--border-hairline)] p-3.5 space-y-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.15)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Perkecil zoom"
                className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)] disabled:opacity-40 shrink-0"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
              </button>

              <div className="flex-1 flex flex-col gap-1">
                <input
                  type="range"
                  aria-label="Atur tingkat perbesaran foto"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => applyZoom(Number(e.target.value))}
                  className="w-full accent-[var(--accent-ring)] cursor-pointer"
                />
                <div className="flex items-center justify-between text-xs text-[var(--label-tertiary)] tabular-nums">
                  <span>1.0x</span>
                  <span className="font-semibold text-[var(--label-primary)]">
                    Zoom {zoom.toFixed(2)}x
                  </span>
                  <span>3.0x</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.15)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Perbesar zoom"
                className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-primary)] disabled:opacity-40 shrink-0"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" strokeWidth={1.9} />
              </button>
            </div>

            {/* Single-tap fine positioning & reset (WCAG 2.5.7 non-drag alternative) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[var(--label-secondary)] mr-0.5">Geser:</span>
                <button
                  type="button"
                  onClick={() => nudgeOffset(-14, 0)}
                  aria-label="Geser foto ke kiri"
                  className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => nudgeOffset(14, 0)}
                  aria-label="Geser foto ke kanan"
                  className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => nudgeOffset(0, -14)}
                  aria-label="Geser foto ke atas"
                  className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                >
                  <ArrowUp className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => nudgeOffset(0, 14)}
                  aria-label="Geser foto ke bawah"
                  className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                >
                  <ArrowDown className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </SheetModal>
  );
}
