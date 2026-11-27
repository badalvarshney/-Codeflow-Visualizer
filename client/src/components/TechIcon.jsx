import React from 'react';

/**
 * Clean branded technology badge icon using each technology's official brand color.
 */
export default function TechIcon({ tech, size = 28 }) {
  const color = tech?.brandColor || '#F7DF1E';
  const label = tech?.shortLabel || 'JS';
  const isLightBrand = ['#F7DF1E', '#EAB308', '#3DDC84'].includes(color.toUpperCase());

  return (
    <span
      className="inline-flex items-center justify-center rounded-md font-mono font-bold tracking-tight select-none shrink-0 border border-black/10"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        color: isLightBrand ? '#111827' : '#FFFFFF',
        fontSize: label.length > 3 ? Math.max(9, Math.floor(size * 0.28)) : Math.max(10, Math.floor(size * 0.36)),
      }}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}
