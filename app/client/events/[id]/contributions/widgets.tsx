// app/client/events/[id]/contributions/widgets.tsx
// Summary widgets for the contributions overview. Shared by the tenant manager
// and the public tracker so the visual language stays consistent.
'use client';

import { motion } from 'framer-motion';
import { TrendingUp, CheckCircle2, Hourglass, CircleDashed } from 'lucide-react';
import { formatTZS } from '@/lib/contributions';
import { useReducedMotion, useTransition, motionEase } from '@/lib/motion';

export interface StatTile {
  key: string;
  label: string;
  value: number;
  currency: string;
  icon: typeof TrendingUp;
  tone: 'brand' | 'success' | 'warn' | 'muted';
  /** When true, the value is a monetary amount and should be formatted. */
  money?: boolean;
}

const TONE: Record<
  StatTile['tone'],
  { icon: string; value: string; rail: string }
> = {
  brand: { icon: 'bg-brand/8 text-brand', value: 'text-gray-900', rail: 'bg-brand/60' },
  success: { icon: 'bg-emerald-50 text-emerald-700', value: 'text-gray-900', rail: 'bg-emerald-500/70' },
  warn: { icon: 'bg-amber-50 text-amber-700', value: 'text-gray-900', rail: 'bg-amber-500/70' },
  muted: { icon: 'bg-gray-100 text-gray-500', value: 'text-gray-900', rail: 'bg-gray-300' },
};

export function StatTiles({ tiles }: { tiles: StatTile[] }) {
  const transition = useTransition();

  return (
    <div className="grid grid-cols-2 gap-3">
      {tiles.map((tile, i) => {
        const tone = TONE[tile.tone];
        const display = tile.money ? formatTZS(tile.value, tile.currency) : String(tile.value);
        return (
          <motion.div
            key={tile.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...transition, delay: i * 0.04 }}
            className="relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
          >
            <div className={`absolute inset-x-0 top-0 h-[2px] ${tone.rail}`} aria-hidden="true" />
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone.icon}`}>
              <tile.icon size={17} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <p
              className={`mt-4 font-sans text-[clamp(1.15rem,4.5vw,1.6rem)] font-semibold leading-none tracking-[-0.02em] tabular-nums ${tone.value} break-words`}
            >
              {display}
            </p>
            <p className="mt-1.5 text-[12px] font-medium leading-snug text-gray-500">
              {tile.label}
            </p>
            <span className="sr-only">
              {tile.money
                ? `${formatTZS(tile.value, tile.currency)} ${tile.label.toLowerCase()}`
                : `${tile.value} ${tile.label.toLowerCase()}`}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

export function buildTiles(args: {
  collected: number;
  currency: string;
  total: number;
  pending: number;
  partial: number;
  paid: number;
  outstanding: number;
}): StatTile[] {
  return [
    {
      key: 'outstanding',
      label: 'Still outstanding',
      value: args.outstanding,
      currency: args.currency,
      icon: TrendingUp,
      tone: args.outstanding > 0 ? 'warn' : 'success',
      money: true,
    },
    {
      key: 'notStarted',
      label: 'Not started',
      value: args.pending,
      currency: args.currency,
      icon: CircleDashed,
      tone: 'muted',
    },
    {
      key: 'partial',
      label: 'Part paid',
      value: args.partial,
      currency: args.currency,
      icon: Hourglass,
      tone: 'warn',
    },
    {
      key: 'paid',
      label: 'Completed',
      value: args.paid,
      currency: args.currency,
      icon: CheckCircle2,
      tone: 'success',
    },
  ];
}

/** Horizontal progress bar with a sliding fill. */
export function ProgressBar({
  pct,
  label,
  className = '',
}: {
  pct: number;
  label: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, pct));

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-2 overflow-hidden rounded-full bg-gray-100 ${className}`}
    >
      <motion.div
        className="h-full rounded-full bg-brand"
        initial={false}
        animate={{ width: `${clamped}%` }}
        transition={reduced ? { duration: 0 } : { duration: 0.6, ease: motionEase }}
      />
    </div>
  );
}

export const STATUS_ICONS = {
  PENDING: CircleDashed,
  PARTIAL: Hourglass,
  PAID: CheckCircle2,
} as const;
