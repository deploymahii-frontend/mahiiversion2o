import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <img
      src="/mahii-logo.png"
      alt="MAHII.IN logo"
      className={`${sizeClasses[size]} shrink-0 rounded-full object-cover shadow-sm ring-1 ring-black/5 dark:ring-white/10 ${className}`}
    />
  );
}
