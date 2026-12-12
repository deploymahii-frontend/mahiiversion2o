'use client';

import React, { useState } from 'react';
import { formatINR } from '@mahii/shared';

export interface SeriesPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

/**
 * Smooth SVG area chart inspired by modern SaaS/restaurant analytics dashboards.
 */
export function RevenueAreaChart({
  data,
  accentColor = '#10B981',
  isCurrency = true,
}: {
  data: SeriesPoint[];
  accentColor?: string;
  isCurrency?: boolean;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 560;
  const height = 210;
  const padX = 24;
  const padY = 20;

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const points = data.map((d, i) => {
    const x = padX + (i / Math.max(data.length - 1, 1)) * (width - padX * 2);
    const y = height - padY - (d.value / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1]?.x ?? padX} ${height - padY} L ${points[0]?.x ?? padX} ${height - padY} Z`;

  const gradId = `area-grad-${accentColor.replace('#', '')}`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={accentColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 6 : 3.5}
              fill={accentColor}
              className="cursor-pointer transition-all"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
            <text
              x={p.x}
              y={height - 2}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      {hoverIdx !== null && points[hoverIdx] && (
        <div className="pointer-events-none absolute right-3 top-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-md dark:border-slate-700 dark:bg-brand-obsidian">
          <span className="font-semibold text-slate-500">{points[hoverIdx].label}: </span>
          <span className="font-bold tabular-nums text-brand-navy dark:text-white">
            {isCurrency ? formatINR(points[hoverIdx].value) : points[hoverIdx].value}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Vertical Bar / Stacked Bar Chart inspired by Dashdark X & Restaurant Order Chart.
 */
export function VerticalBarChart({
  data,
  primaryColor = '#FF6B35',
  secondaryColor = '#6366F1',
}: {
  data: SeriesPoint[];
  primaryColor?: string;
  secondaryColor?: string;
}) {
  const maxVal = Math.max(...data.map((d) => d.value + (d.secondaryValue ?? 0)), 1);

  return (
    <div className="flex h-52 items-end justify-between gap-2 pt-4">
      {data.map((item) => {
        const total = item.value + (item.secondaryValue ?? 0);
        const primaryPct = Math.round((item.value / maxVal) * 100);
        const secondaryPct = Math.round(((item.secondaryValue ?? 0) / maxVal) * 100);

        return (
          <div key={item.label} className="group flex flex-1 flex-col items-center gap-2">
            <div className="relative flex h-40 w-full max-w-[26px] flex-col justify-end overflow-hidden rounded-t-lg bg-slate-100 dark:bg-slate-800/60">
              {secondaryPct > 0 && (
                <div
                  style={{ height: `${secondaryPct}%`, backgroundColor: secondaryColor }}
                  className="w-full transition-all duration-300 group-hover:opacity-90"
                />
              )}
              <div
                style={{ height: `${primaryPct}%`, backgroundColor: primaryColor }}
                className="w-full rounded-t-md transition-all duration-300 group-hover:opacity-90"
              />
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <span className="sr-only">{total}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Multi-segment SVG Ring / Donut Chart for category split.
 */
export function CategoryDonutChart({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: { label: string; value: number; color: string }[];
  centerValue: string;
  centerLabel: string;
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0) || 1;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeWidth="14"
          />
          {segments.map((seg) => {
            const segLen = (seg.value / total) * circumference;
            const dashOffset = -offsetAccumulator;
            offsetAccumulator += segLen;
            return (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${Math.max(segLen - 4, 2)} ${circumference}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold tabular-nums text-brand-navy dark:text-white">
            {centerValue}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {seg.label}
                </span>
              </div>
              <span className="font-bold tabular-nums text-brand-navy dark:text-white">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
