import React, { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import {
  ACCENT_PRESETS,
  DEFAULT_ACCENT_COLOR,
  isValidHexInput,
  normalizeHex,
} from '../../utils/themeAccent';

interface ThemeColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

/**
 * Interactive Theme Accent Color selector featuring 8 vibrant studio presets
 * in a 2-column pill grid plus a full-width Custom Hex color picker card.
 */
export function ThemeColorPicker({ value, onChange }: ThemeColorPickerProps) {
  const normalized = normalizeHex(value);
  const [hexDraft, setHexDraft] = useState(normalized.slice(1));

  useEffect(() => {
    setHexDraft(normalized.slice(1));
  }, [normalized]);

  const activePreset = ACCENT_PRESETS.find(
    (p) => p.hex.toUpperCase() === normalized
  );
  const isCustomActive = !activePreset;

  const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6).toUpperCase();
    setHexDraft(raw);
    if (isValidHexInput(raw)) {
      onChange(`#${raw}`);
    }
  };

  const handleHexBlur = () => {
    if (!isValidHexInput(hexDraft)) {
      setHexDraft(normalized.slice(1));
    }
  };

  return (
    <div className="space-y-3.5">
      {/* 2-Column Tactile Color Preset Pills */}
      <div
        role="radiogroup"
        aria-label="Pilihan warna tema"
        className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3"
      >
        {ACCENT_PRESETS.map((preset) => {
          const isSelected = normalized === preset.hex.toUpperCase();
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(preset.hex)}
              className={`group relative min-h-[54px] w-full rounded-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-all ${
                isSelected
                  ? 'border-2 border-[#1D1D1F] dark:border-white bg-[var(--surface-well)] shadow-sm'
                  : 'border border-[var(--border-hairline)] bg-[var(--surface-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-well)]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full shrink-0 transition-transform duration-150 group-hover:scale-105"
                  style={{
                    backgroundColor: preset.hex,
                    boxShadow: `0 0 14px ${preset.hex}88`,
                  }}
                />
                <span className="text-[14px] font-semibold tracking-tight text-[var(--label-primary)] truncate">
                  {preset.label}
                </span>
              </div>

              {isSelected && (
                <span
                  aria-hidden="true"
                  className="h-5 w-5 rounded-full bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] flex items-center justify-center shrink-0"
                >
                  <Check className="w-3 h-3" strokeWidth={2.8} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Full-Width Custom Hex Picker Card */}
      <div
        className={`rounded-[20px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 transition-all ${
          isCustomActive
            ? 'border-2 border-[#1D1D1F] dark:border-white bg-[var(--surface-well)] shadow-sm'
            : 'border border-[var(--border-hairline)] bg-[var(--surface-secondary)]'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Native OS Color Wheel Swatch */}
          <label
            className="relative block h-[40px] w-[58px] rounded-[9px] shrink-0 overflow-hidden border border-black/15 dark:border-white/20 shadow-inner cursor-pointer focus-within:outline-2 focus-within:outline-[var(--accent-ring)] focus-within:outline-offset-2"
            style={{ backgroundColor: normalized }}
            title="Pilih warna kustom"
          >
            <input
              type="color"
              value={normalized}
              onChange={(e) => onChange(e.target.value)}
              aria-label="Pilih warna kustom dengan color picker"
              className="sr-only"
            />
          </label>

          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[var(--label-primary)] leading-tight">
              Custom Hex
            </div>
            <div className="mt-1 inline-flex items-center gap-0.5 text-[13px] font-mono">
              <span className="text-[var(--label-tertiary)] select-none">#</span>
              <input
                type="text"
                value={hexDraft}
                onChange={handleHexInputChange}
                onBlur={handleHexBlur}
                maxLength={6}
                spellCheck={false}
                aria-label="Kode warna Hex 6 digit"
                placeholder="500410"
                className="w-[74px] rounded-[6px] px-1.5 py-0.5 font-mono font-semibold text-[13px] tracking-wide text-[var(--label-primary)] border border-transparent focus:border-[var(--accent-ring)]"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                }}
              />
            </div>
          </div>
        </div>

        {normalized !== DEFAULT_ACCENT_COLOR && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_ACCENT_COLOR)}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-[9px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)] shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.85} />
            <span>Reset Default</span>
          </button>
        )}
      </div>
    </div>
  );
}
