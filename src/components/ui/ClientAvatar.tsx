import { useEffect, useState } from 'react';

const AVATAR_GRADIENTS = [
  'from-emerald-500 to-teal-700',
  'from-sky-500 to-blue-700',
  'from-amber-500 to-orange-700',
  'from-violet-500 to-indigo-700',
  'from-rose-500 to-pink-700',
  'from-cyan-500 to-teal-700',
];

function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Ust\.|Ustadz|Hj\.|H\.|Ibu|Bpk\.|Kak)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashIndex(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) % AVATAR_GRADIENTS.length;
  }
  return Math.abs(h);
}

const SIZE_MAP = {
  sm: { cls: 'h-7 w-7 text-xs rounded-[10px]', px: 28 },
  md: { cls: 'h-9 w-9 text-xs rounded-[12px]', px: 36 },
  lg: { cls: 'h-11 w-11 text-[14px] rounded-[14px]', px: 44 },
  xl: { cls: 'h-16 w-16 text-[18px] rounded-[18px]', px: 64 },
} as const;

export function ClientAvatar({
  name,
  seed,
  photoUrl,
  size = 'md',
}: {
  name: string;
  seed?: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const gradient = AVATAR_GRADIENTS[hashIndex(seed || name)];
  const { cls, px } = SIZE_MAP[size];

  if (photoUrl && !imgFailed) {
    return (
      <div
        className={`shrink-0 overflow-hidden bg-[var(--surface-well)] border border-[var(--border-hairline)] apple-icon-squircle select-none ${cls}`}
      >
        <img
          src={photoUrl}
          alt={`Foto profil ${name}`}
          width={px}
          height={px}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover block"
        />
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 bg-gradient-to-br ${gradient} text-white font-semibold tracking-tight flex items-center justify-center apple-icon-squircle select-none ${cls}`}
    >
      {getInitials(name)}
    </div>
  );
}
