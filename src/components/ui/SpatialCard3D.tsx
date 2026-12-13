import React, { useState } from 'react';

interface SpatialCard3DProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees (default 8) */
  maxTilt?: number;
  /** Disable 3D tilt & extrusion for flat accessibility mode */
  flat?: boolean;
  /** Subtle emerald specular sheen on pointer angle */
  accentSheen?: boolean;
}

/**
 * Physical 3D Apple Spatial Slab Card.
 * Provides real CSS 3D perspective tilt, machined edge bevel thickness,
 * directional specular sheen, and 3D depth stacking for child `.spatial-pop-*` layers.
 */
export function SpatialCard3D({
  children,
  className = '',
  maxTilt = 8,
  flat = false,
  accentSheen = false,
  ...rest
}: SpatialCard3DProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 20, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flat || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: Number(((0.5 - ny) * maxTilt * 2).toFixed(2)),
      ry: Number(((nx - 0.5) * maxTilt * 2).toFixed(2)),
      px: Math.round(nx * 100),
      py: Math.round(ny * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 50, py: 20, active: false });
  };

  if (flat) {
    return (
      <div className={`spatial-slab-flat ${className}`} {...rest}>
        {children}
      </div>
    );
  }

  return (
    <div
      className="spatial-scene"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        className={`spatial-slab ${className}`}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
            : 'rotateX(0deg) rotateY(0deg) translateY(0px)',
        }}
        {...rest}
      >
        {/* Subtle dynamic studio specular sheen following pointer light angle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: accentSheen
              ? `radial-gradient(280px circle at ${tilt.px}% ${tilt.py}%, rgba(var(--accent-rgb), 0.16), transparent 65%)`
              : `radial-gradient(260px circle at ${tilt.px}% ${tilt.py}%, rgba(255, 255, 255, 0.22), transparent 65%)`,
          }}
        />
        {children}
      </div>
    </div>
  );
}
