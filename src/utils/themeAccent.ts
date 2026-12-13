export interface AccentPreset {
  id: string;
  label: string;
  hex: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'ruma-burgundy', label: 'Ruma Burgundy', hex: '#500410' },
  { id: 'electric-violet', label: 'Electric Violet', hex: '#8B5CF6' },
  { id: 'neon-magenta', label: 'Neon Magenta', hex: '#EC4899' },
  { id: 'cyber-cyan', label: 'Cyber Cyan', hex: '#06B6D4' },
  { id: 'neon-emerald', label: 'Neon Emerald', hex: '#10B981' },
  { id: 'solar-amber', label: 'Solar Amber', hex: '#F59E0B' },
  { id: 'crimson-neon', label: 'Crimson Neon', hex: '#F43F5E' },
  { id: 'electric-blue', label: 'Electric Blue', hex: '#3B82F6' },
];

export const DEFAULT_ACCENT_COLOR = '#500410';
export const RUMA_CREAM_HEX = '#FBEDD6';

export type RGBTuple = [number, number, number];

export interface DerivedAccentPalette {
  rawHex: string;
  rawRgb: RGBTuple;
  rawRgbStr: string;
  btnLight: string;
  btnHoverLight: string;
  btnDark: string;
  btnHoverDark: string;
  textLight: string;
  textDark: string;
  ringLight: string;
  ringDark: string;
  softLight: string;
  softDark: string;
  logoStop0: string;
  logoStop1: string;
  logoStop2: string;
  // 3D Studio & Isometric Chart derived shading tokens
  prismCoreRgb: RGBTuple;
  prismCrownRgb: RGBTuple;
  prismDeepRgb: RGBTuple;
  prismEdgeRgba: string;
  ringFrontRgba: string;
  ringBackRgba: string;
  floorGlowRgba: string;
  barFrontTop: string;
  barFrontBottom: string;
  barTopCapStart: string;
  barTopCapEnd: string;
  barSideShade: string;
}

export function normalizeHex(input?: string): string {
  if (!input) return DEFAULT_ACCENT_COLOR;
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return DEFAULT_ACCENT_COLOR;
}

export function isValidHexInput(input: string): boolean {
  const cleaned = input.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(cleaned);
}

export function hexToRgb(hex: string): RGBTuple {
  const norm = normalizeHex(hex).slice(1);
  return [
    parseInt(norm.slice(0, 2), 16),
    parseInt(norm.slice(2, 4), 16),
    parseInt(norm.slice(4, 6), 16),
  ];
}

export function rgbToHex([r, g, b]: RGBTuple): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl([r, g, b]: RGBTuple): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      default:
        h = ((rn - gn) / d + 4) / 6;
        break;
    }
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb(h: number, s: number, l: number): RGBTuple {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return [v, v, v];
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

function relativeLuminance([r, g, b]: RGBTuple): number {
  const chan = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

export function contrastRatio(rgbA: RGBTuple, rgbB: RGBTuple): number {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const WHITE_RGB: RGBTuple = [255, 255, 255];
const LIGHT_CANVAS_RGB: RGBTuple = [245, 245, 247]; // #F5F5F7
const DARK_CARD_RGB: RGBTuple = [22, 24, 29]; // #16181D

/** Adjusts lightness downward until contrast against targetBg >= minRatio. */
function darkenUntilContrast(
  h: number,
  s: number,
  startL: number,
  targetBg: RGBTuple,
  minRatio: number
): RGBTuple {
  let l = Math.min(startL, 58);
  let rgb = hslToRgb(h, s, l);
  while (contrastRatio(rgb, targetBg) < minRatio && l > 12) {
    l -= 2;
    rgb = hslToRgb(h, Math.min(100, s + 2), l);
  }
  return rgb;
}

/** Adjusts lightness upward until contrast against dark card >= minRatio. */
function lightenUntilContrast(
  h: number,
  s: number,
  startL: number,
  targetBg: RGBTuple,
  minRatio: number
): RGBTuple {
  let l = Math.max(startL, 54);
  let rgb = hslToRgb(h, Math.max(45, s), l);
  while (contrastRatio(rgb, targetBg) < minRatio && l < 88) {
    l += 2;
    rgb = hslToRgb(h, Math.max(40, s), l);
  }
  return rgb;
}

/**
 * Derives a complete WCAG AA compliant Light & Dark token palette plus 3D shading
 * and logo gradient tokens from any user-selected preset or Custom Hex color.
 */
export function deriveAccentPalette(inputHex?: string): DerivedAccentPalette {
  const rawHex = normalizeHex(inputHex);
  const rawRgb = hexToRgb(rawHex);
  const [h, s, l] = rgbToHsl(rawRgb);
  const isDeepHue = l < 26;

  // Light Mode Primary Button (exact rich Burgundy when deep hue; darkened for bright hues)
  const btnLightRgb = isDeepHue
    ? rawRgb
    : darkenUntilContrast(h, Math.min(92, Math.max(s, 42)), Math.min(l, 42), WHITE_RGB, 5.4);
  const [, btnS, btnL] = rgbToHsl(btnLightRgb);
  const btnHoverLightRgb = isDeepHue
    ? hslToRgb(h, btnS, Math.min(28, btnL + 6))
    : hslToRgb(h, btnS, Math.max(14, btnL - 6));

  // Dark Mode Primary Button (lifted enough to pop crisply off #16181D while staying >= 5.0:1 vs white)
  const btnDarkRgb = isDeepHue
    ? darkenUntilContrast(h, Math.min(86, Math.max(s, 55)), 31, WHITE_RGB, 5.4)
    : darkenUntilContrast(h, Math.min(92, Math.max(s, 48)), Math.min(l, 46), WHITE_RGB, 5.0);
  const [, darkBtnS, darkBtnL] = rgbToHsl(btnDarkRgb);
  const btnHoverDarkRgb = isDeepHue
    ? darkenUntilContrast(h, darkBtnS, Math.min(39, darkBtnL + 6), WHITE_RGB, 4.8)
    : hslToRgb(h, darkBtnS, Math.max(16, darkBtnL - 5));

  // Accessible Text Tokens
  const textLightRgb = isDeepHue
    ? hslToRgb(h, Math.min(92, s), Math.max(21, l + 4))
    : darkenUntilContrast(h, Math.min(92, s), Math.min(l, 44), LIGHT_CANVAS_RGB, 5.2);
  const textDarkRgb = lightenUntilContrast(
    h,
    Math.min(92, Math.max(s, 58)),
    Math.max(l, 62),
    DARK_CARD_RGB,
    6.8
  );

  // Luminous RGB for ambient skylight, glow, cursor & soft badges (lifted for deep hues so tints feel rich!)
  const glowRgb = isDeepHue
    ? hslToRgb(h, Math.min(88, Math.max(s, 62)), 38)
    : rawRgb;

  // Logo gradient stops (faithful exact #500410 Burgundy when Ruma Burgundy is active!)
  const logoStop0 = rgbToHex(
    isDeepHue
      ? hslToRgb(h, Math.min(90, s), Math.min(26, l + 6))
      : hslToRgb(h, Math.min(90, Math.max(s, 48)), 48)
  );
  const logoStop1 = isDeepHue
    ? rawHex
    : rgbToHex(hslToRgb(h, Math.min(86, Math.max(s, 42)), 34));
  const logoStop2 = rgbToHex(
    isDeepHue
      ? hslToRgb(h, Math.min(92, s), Math.max(10, l - 5))
      : hslToRgb(h, Math.min(82, Math.max(s, 36)), 21)
  );

  // 3D Geometry Shading Shades (deep, core, luminous ruby/accent crown)
  const prismDeepRgb = hslToRgb(h, Math.min(86, Math.max(s, 38)), 20);
  const prismCoreRgb = hslToRgb(h, Math.min(88, Math.max(s, 44)), 33);
  const prismCrownRgb = hslToRgb(h, Math.min(92, Math.max(s, 52)), 49);
  const edgeLightRgb = hslToRgb(h, Math.min(95, Math.max(s, 58)), 76);

  const barTopStartRgb = hslToRgb(h, Math.min(92, Math.max(s, 55)), 62);
  const barTopEndRgb = hslToRgb(h, Math.min(94, Math.max(s, 55)), 76);
  const barFrontTopRgb = hslToRgb(h, Math.min(88, Math.max(s, 52)), 42);
  const barFrontBotRgb = hslToRgb(h, Math.min(88, Math.max(s, 48)), 23);
  const barSideRgb = hslToRgb(h, Math.min(86, Math.max(s, 44)), 14);

  return {
    rawHex,
    rawRgb: glowRgb,
    rawRgbStr: `${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}`,
    btnLight: rgbToHex(btnLightRgb),
    btnHoverLight: rgbToHex(btnHoverLightRgb),
    btnDark: rgbToHex(btnDarkRgb),
    btnHoverDark: rgbToHex(btnHoverDarkRgb),
    textLight: rgbToHex(textLightRgb),
    textDark: rgbToHex(textDarkRgb),
    ringLight: rgbToHex(textLightRgb),
    ringDark: rgbToHex(textDarkRgb),
    softLight: `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0.11)`,
    softDark: `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0.22)`,
    logoStop0,
    logoStop1,
    logoStop2,
    prismCoreRgb,
    prismCrownRgb,
    prismDeepRgb,
    prismEdgeRgba: `rgba(${edgeLightRgb[0]}, ${edgeLightRgb[1]}, ${edgeLightRgb[2]}, 0.54)`,
    ringFrontRgba: `rgba(${edgeLightRgb[0]}, ${edgeLightRgb[1]}, ${edgeLightRgb[2]}, 0.90)`,
    ringBackRgba: `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0.34)`,
    floorGlowRgba: `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, 0.32)`,
    barFrontTop: rgbToHex(barFrontTopRgb),
    barFrontBottom: rgbToHex(barFrontBotRgb),
    barTopCapStart: rgbToHex(barTopStartRgb),
    barTopCapEnd: rgbToHex(barTopEndRgb),
    barSideShade: rgbToHex(barSideRgb),
  };
}

/** Builds an SVG data URL of the Ruma Diary Studio logo tinted to the active theme color (for dynamic favicon). */
export function buildThemedLogoDataUrl(palette: DerivedAccentPalette): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="b" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${palette.logoStop0}"/><stop offset="52%" stop-color="${palette.logoStop1}"/><stop offset="100%" stop-color="${palette.logoStop2}"/></linearGradient></defs><rect width="512" height="512" rx="116" fill="url(#b)"/><rect x="8" y="8" width="496" height="496" rx="110" fill="none" stroke="${RUMA_CREAM_HEX}" stroke-opacity="0.18" stroke-width="6"/><path d="M 141 370 L 141 226 A 85 85 0 0 1 301.35 186.65 L 276.87 211.13 A 53 53 0 0 0 173 226 L 173 370 Z" fill="${RUMA_CREAM_HEX}"/><path fill-rule="evenodd" d="M 308.5 202 L 370.5 253.5 L 370.5 370 L 226 370 L 226 284.5 Z M 308.5 246.5 L 255 300 L 255 337 L 338.5 337 L 338.5 271.5 Z" fill="${RUMA_CREAM_HEX}"/><circle cx="300" cy="302.5" r="17" fill="${RUMA_CREAM_HEX}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Applies derived theme color CSS variables + dynamic favicon to `:root` cleanly at runtime. */
export function applyAccentColorToDocument(inputHex?: string): DerivedAccentPalette {
  const palette = deriveAccentPalette(inputHex);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--accent-raw', palette.rawHex);
    root.style.setProperty('--accent-glow-hex', rgbToHex(palette.rawRgb));
    root.style.setProperty('--accent-rgb', palette.rawRgbStr);
    root.style.setProperty('--accent-btn-light', palette.btnLight);
    root.style.setProperty('--accent-btn-hover-light', palette.btnHoverLight);
    root.style.setProperty('--accent-btn-dark', palette.btnDark);
    root.style.setProperty('--accent-btn-hover-dark', palette.btnHoverDark);
    root.style.setProperty('--accent-text-light', palette.textLight);
    root.style.setProperty('--accent-text-dark', palette.textDark);
    root.style.setProperty('--accent-soft-light', palette.softLight);
    root.style.setProperty('--accent-soft-dark', palette.softDark);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', palette.btnLight);
    }

    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (favicon) {
      favicon.href = buildThemedLogoDataUrl(palette);
    }
  }
  return palette;
}
