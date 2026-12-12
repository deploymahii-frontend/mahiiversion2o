import React from 'react';

type BadgeTone = 'orange' | 'navy' | 'green' | 'amber' | 'slate';

const toneClasses: Record<BadgeTone, string> = {
  orange: 'bg-orange-50 text-brand-orange border-orange-200 dark:bg-orange-950/40 dark:border-orange-900',
  navy: 'bg-slate-900 text-white border-slate-800 dark:bg-slate-800',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function Badge({
  tone = 'slate',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
