import React from 'react';

export function ScooterBannerIllustration() {
  return (
    <svg
      viewBox="0 0 280 150"
      className="h-32 w-56 shrink-0 select-none sm:h-36 sm:w-64"
      aria-hidden="true"
    >
      {/* Subtle speed lines */}
      <line x1="18" y1="78" x2="54" y2="78" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      <line x1="8" y1="92" x2="44" y2="92" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" opacity="0.35" />
      <line x1="28" y1="106" x2="60" y2="106" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" opacity="0.25" />

      {/* Ground shadow */}
      <ellipse cx="155" cy="133" rx="88" ry="8" fill="#090F1F" opacity="0.45" />

      {/* Delivery box */}
      <rect x="74" y="58" width="44" height="36" rx="8" fill="#FF6B35" stroke="#FED7AA" strokeWidth="2" />
      <path d="M84 74 H108" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />

      {/* Rear wheel */}
      <circle cx="104" cy="116" r="18" fill="#0F172A" stroke="#94A3B8" strokeWidth="4" />
      <circle cx="104" cy="116" r="6" fill="#FF6B35" />

      {/* Front wheel */}
      <circle cx="206" cy="116" r="18" fill="#0F172A" stroke="#94A3B8" strokeWidth="4" />
      <circle cx="206" cy="116" r="6" fill="#FF6B35" />

      {/* Scooter body */}
      <path
        d="M84 108 Q106 86 138 92 L176 96 L194 64 L208 66 L194 110 Q168 118 134 114 L92 114 Z"
        fill="#F59E0B"
      />
      <path d="M126 88 H164 Q170 88 170 94 H122 Z" fill="#1E293B" />
      {/* Headlight */}
      <circle cx="208" cy="70" r="6" fill="#FEF08A" />

      {/* Rider legs & torso */}
      <path d="M144 86 L160 102 L152 114" stroke="#1E3A8A" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M138 54 L158 58 L152 88 L132 84 Z" fill="#FBBF24" />
      {/* Rider arm */}
      <path d="M154 60 L186 64" stroke="#FDE68A" strokeWidth="8" strokeLinecap="round" />

      {/* Helmet & head */}
      <circle cx="150" cy="40" r="14" fill="#FDE68A" />
      <path d="M135 40 A15 15 0 0 1 165 38 L166 44 H136 Z" fill="#FF6B35" />
      <rect x="154" y="34" width="11" height="7" rx="3" fill="#0F172A" />
    </svg>
  );
}
