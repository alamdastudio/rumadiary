import { useId, useMemo } from 'react';
import {
  DEFAULT_ACCENT_COLOR,
  deriveAccentPalette,
  RUMA_CREAM_HEX,
} from '../../utils/themeAccent';

interface BrandLogoProps {
  /** Pixel width & height (renders as sharp vector SVG at any DPR) */
  size?: number;
  accentColor?: string;
  className?: string;
  title?: string;
}

/**
 * Dynamic Ruma Diary Studio Logo Mark.
 * Faithful vector reconstruction of the official Ruma Diary arch + home + lens emblem
 * in warm cream (#FBEDD6) over the active Theme Color (default: Ruma Burgundy #500410).
 */
export function BrandLogo({
  size = 36,
  accentColor = DEFAULT_ACCENT_COLOR,
  className = '',
  title = 'Ruma Diary Studio',
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const colors = useMemo(() => {
    const p = deriveAccentPalette(accentColor);
    return {
      stop0: p.logoStop0,
      stop1: p.logoStop1,
      stop2: p.logoStop2,
    };
  }, [accentColor]);

  const bgId = `ruma-bg-${uid}`;
  const sheenId = `ruma-sheen-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colors.stop0} />
          <stop offset="52%" stopColor={colors.stop1} />
          <stop offset="100%" stopColor={colors.stop2} />
        </linearGradient>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${bgId})`} />
      <rect
        x="8"
        y="8"
        width="496"
        height="496"
        rx="110"
        fill="none"
        stroke={RUMA_CREAM_HEX}
        strokeOpacity="0.18"
        strokeWidth="6"
      />
      <rect width="512" height="256" rx="116" fill={`url(#${sheenId})`} />
      {/* Official Ruma Diary Studio Arch + Home + Lens Monogram */}
      <path
        d="M 141 370 L 141 226 A 85 85 0 0 1 301.35 186.65 L 276.87 211.13 A 53 53 0 0 0 173 226 L 173 370 Z"
        fill={RUMA_CREAM_HEX}
      />
      <path
        fillRule="evenodd"
        d="M 308.5 202 L 370.5 253.5 L 370.5 370 L 226 370 L 226 284.5 Z M 308.5 246.5 L 255 300 L 255 337 L 338.5 337 L 338.5 271.5 Z"
        fill={RUMA_CREAM_HEX}
      />
      <circle cx="300" cy="302.5" r="17" fill={RUMA_CREAM_HEX} />
    </svg>
  );
}
