// app/client/events/[id]/contributions/shell.tsx
// Shared visual shell for the contribution ledger. The tenant manager and the
// public tracker render the same header, summary and guest list so the two views
// cannot drift apart. All data and interaction wiring stays in the callers.
'use client';

import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  CalendarDays,
  Check,
  ChevronRight,
  MapPin,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  AppAvatar,
  AppButton,
  AppCard,
  AppCardTitle,
  AppChip,
  AppEmptyState,
  AppInput,
} from '@/components/ui';
import {
  CONTRIBUTION_STATUS_META,
  formatTZS,
  type ContributionStatus,
} from '@/lib/contributions';
import { motionEase, useReducedMotion, useTransition } from '@/lib/motion';
import { phoneMatches } from '@/lib/phone';
import { ProgressBar } from './widgets';

export interface LedgerRow {
  /** Empty for a guest who has no Contribution row yet. */
  id: string;
  guestId: string;
  guestName: string;
  /** The guest's own name without the title. */
  name: string;
  phone: string | null;
  status: ContributionStatus;
  amountPaid: number;
  amountExpected: number | null;
  note: string | null;
  updatedAt: string | null;
  pendingEdit?: { name: string; phone: string | null } | null;
  remindedCount?: number;
  hasContribution?: boolean;
}

export interface LedgerSummary {
  total: number;
  pending: number;
  partial: number;
  paid: number;
  settled: number;
  outstanding: number;
  collected: number;
  target: number | null;
  currency: string;
}

type Filter = 'ALL' | ContributionStatus;
type SortKey = 'NAME' | 'OUTSTANDING' | 'RECENT';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Not started' },
  { value: 'PARTIAL', label: 'Part paid' },
  { value: 'PAID', label: 'Completed' },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'NAME', label: 'Name A-Z' },
  { value: 'OUTSTANDING', label: 'Most outstanding' },
  { value: 'RECENT', label: 'Recently updated' },
];

export const QUICK_ADD = 50_000;

export const STATUS_TONE: Record<ContributionStatus, 'success' | 'warn' | 'neutral'> = {
  PAID: 'success',
  PARTIAL: 'warn',
  PENDING: 'neutral',
};

const CHEVRON =
  "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280' stroke-width='2'%3e%3cpath stroke-linecap='round' stroke-linejoin='round' d='m19.5 8.25-7.5 7.5-7.5-7.5'/%3e%3c/svg%3e\")";

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function remainingOf(row: LedgerRow) {
  return row.amountExpected && row.amountExpected > row.amountPaid
    ? row.amountExpected - row.amountPaid
    : 0;
}

function reducedInitial(transition: { duration: number }) {
  return transition.duration === 0 ? { opacity: 0 } : { opacity: 0, y: 8 };
}

/** Clean event identity block with structured date and venue details. */
export function ContributionHero({
  name,
  eventType,
  date,
  venue,
  actions,
}: {
  name: string;
  eventType?: string | null;
  date: string;
  venue?: string | null;
  actions?: ReactNode;
}) {
  const transition = useTransition();
  const reduced = useReducedMotion();
  const details = [
    { icon: CalendarDays, label: 'Event date', value: date },
    { icon: MapPin, label: 'Venue', value: venue || 'Not set' },
  ];

  return (
    <header className="border-b border-gray-200/80 bg-white">
      <div className="relative mx-auto w-full max-w-3xl px-4 pt-5 sm:px-6 sm:pt-8">
        {actions ? (
          <div className="absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-6">
            {actions}
          </div>
        ) : null}
        <motion.div
          initial={reducedInitial(transition)}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
          className="min-w-0 pr-24 sm:pr-32"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
            Contributions
          </p>
          <h1 className="mt-1.5 break-words font-sans text-[clamp(1.35rem,5vw,2rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-gray-900">
            {name}
          </h1>
          {eventType ? (
            <p className="mt-1 break-words text-[13px] font-medium text-gray-500">{eventType}</p>
          ) : null}
        </motion.div>

        <motion.dl
          className="mt-5 grid gap-x-6 gap-y-3.5 pb-5 sm:grid-cols-2 sm:pb-7"
          initial="hidden"
          animate="shown"
          variants={{
            hidden: {},
            shown: { transition: { staggerChildren: reduced ? 0 : 0.05 } },
          }}
        >
          {details.map((item) => (
            <motion.div
              key={item.label}
              variants={{
                hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 8 },
                shown: { opacity: 1, y: 0 },
              }}
              transition={transition}
              className="flex min-w-0 items-start gap-2.5"
            >
              <item.icon
                size={17}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0 text-brand"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-400">
                  {item.label}
                </dt>
                <dd className="mt-0.5 break-words text-[13px] font-semibold leading-snug text-gray-800">
                  {item.value}
                </dd>
              </div>
            </motion.div>
          ))}
        </motion.dl>
      </div>
    </header>
  );
}

/** Compact icon button that works on the clean white header surface. */
export function HeroIconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-10 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:border-brand/30 hover:text-brand active:bg-gray-50 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

/** Headline balance card: the collected amount is the single focal point. */
export function ContributionSummaryCard({
  summary,
  currency,
  progressPct,
}: {
  summary: LedgerSummary;
  currency: string;
  progressPct: number | null;
}) {
  return (
    <AppCard className="border-gray-200/80 p-5 sm:p-6">
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">
              Total collected
            </p>
            <p
              className="mt-3 font-sans text-[clamp(1.9rem,9vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] tabular-nums text-gray-900 break-words"
              aria-live="polite"
            >
              {formatTZS(summary.collected, currency)}
            </p>
          </div>
          <span className="mt-0.5 shrink-0 rounded-lg bg-brand-soft px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-brand">
            {currency}
          </span>
        </div>

        {progressPct !== null && summary.target ? (
          <div className="mt-5 border-t border-gray-100 pt-4">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <p className="text-[12px] font-medium text-gray-500">Collection progress</p>
              <p className="shrink-0 font-sans text-[13px] font-semibold tabular-nums text-brand">
                {progressPct}%
              </p>
            </div>
            <ProgressBar pct={progressPct} label="Collection progress toward target" />
            <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[12px] text-gray-500">
              <span className="tabular-nums">
                Target <span className="font-semibold text-gray-700">{formatTZS(summary.target, currency)}</span>
              </span>
              <span className="tabular-nums">
                {summary.outstanding > 0 ? (
                  <>
                    <span className="font-semibold text-warn">{formatTZS(summary.outstanding, currency)}</span> outstanding
                  </>
                ) : (
                  <span className="font-semibold text-success">Nothing outstanding</span>
                )}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-4 border-t border-gray-100 pt-3.5 text-[12px] text-gray-500">
            Across <span className="font-semibold text-gray-700">{summary.total}</span> guest
            {summary.total === 1 ? '' : 's'}
            {summary.outstanding > 0 ? (
              <> &middot; <span className="font-semibold text-warn">{formatTZS(summary.outstanding, currency)}</span> outstanding</>
            ) : null}
          </p>
        )}
      </div>
    </AppCard>
  );
}

/**
 * Search, filter, sort and the guest list itself. The tenant and public views
 * differ only in the row extras they ask for (`showReminded` / `showTracked`).
 */
export function LedgerCard<T extends LedgerRow>({
  rows,
  summary,
  currency,
  onOpenRow,
  onRefresh,
  refreshing,
  busyGuestId,
  showReminded = false,
  showTracked = false,
  title = 'Guest contributions',
  subtitle = 'Tap a guest to see their full details and record what you received.',
  emptyTitle,
  emptyDescription,
}: {
  rows: T[];
  summary: LedgerSummary;
  currency: string;
  onOpenRow: (row: T) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  busyGuestId?: string | null;
  showReminded?: boolean;
  showTracked?: boolean;
  title?: string;
  subtitle?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [sort, setSort] = useState<SortKey>('NAME');
  const [recordedOnly, setRecordedOnly] = useState(false);
  const [notedOnly, setNotedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const reduced = useReducedMotion();

  const counts = useMemo(
    () => ({
      ALL: rows.length,
      PENDING: summary.pending,
      PARTIAL: summary.partial,
      PAID: summary.paid,
    }),
    [rows.length, summary]
  );

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();

    const filtered = rows.filter((r) => {
      if (filter !== 'ALL' && r.status !== filter) return false;
      if (recordedOnly && !r.id) return false;
      if (notedOnly && !r.note) return false;
      if (!q) return true;
      const byName = r.guestName.toLowerCase().includes(q);
      const byPhone = phoneMatches(r.phone, query);
      return byName || byPhone;
    });

    return filtered.sort((a, b) => {
      if (sort === 'OUTSTANDING') {
        const diff = remainingOf(b) - remainingOf(a);
        if (diff !== 0) return diff;
      }
      if (sort === 'RECENT') {
        const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        if (aTime !== bTime) return bTime - aTime;
      }
      return a.guestName.localeCompare(b.guestName);
    });
  }, [rows, filter, query, recordedOnly, notedOnly, sort]);

  const filtersActive =
    filter !== 'ALL' || sort !== 'NAME' || recordedOnly || notedOnly || query.trim() !== '';

  const clearFilters = () => {
    setFilter('ALL');
    setSort('NAME');
    setRecordedOnly(false);
    setNotedOnly(false);
    setQuery('');
  };

  return (
    <AppCard padded={false} className="overflow-hidden">
      <div className="space-y-3.5 border-b border-gray-100 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <AppCardTitle title={title} subtitle={subtitle} />
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-600 transition hover:border-brand/30 hover:text-brand disabled:opacity-50"
            >
              <RefreshCw
                className={refreshing ? 'animate-spin' : undefined}
                size={16}
                aria-hidden="true"
              />
            </button>
          ) : null}
        </div>

        <div className="relative">
          <Search
            size={18}
            strokeWidth={1.8}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <AppInput
            type="search"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or phone number"
            aria-label="Search guests by name or phone number"
            className="h-11 rounded-xl border-gray-200 bg-gray-50/60 py-0 pl-10 pr-10 focus:bg-white [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <X size={15} />
            </button>
          ) : null}
        </div>

        <div
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filter contributions by status"
        >
          {FILTERS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.value)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-gray-200 bg-white text-gray-500 hover:border-brand/40 hover:text-gray-900'
                }`}
              >
                {option.label}
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    active ? 'text-white/75' : 'text-gray-400'
                  }`}
                >
                  {counts[option.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <ArrowUpDown
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort guests"
              className="h-9 appearance-none rounded-full border border-gray-200 bg-white py-0 pl-8 pr-8 text-[12px] font-semibold text-gray-700 transition-colors hover:border-brand/40"
              style={{
                backgroundImage: CHEVRON,
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'right 0.65rem center',
                backgroundSize: '14px',
              }}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <ToggleChip
            label="With record"
            active={recordedOnly}
            onClick={() => setRecordedOnly((v) => !v)}
          />
          <ToggleChip
            label="With note"
            active={notedOnly}
            onClick={() => setNotedOnly((v) => !v)}
          />
        </div>

        <p className="text-[12px] text-gray-500" aria-live="polite">
          Showing <span className="font-semibold tabular-nums text-gray-900">{visibleRows.length}</span> of{' '}
          {summary.total} guest{summary.total === 1 ? '' : 's'}
          {filtersActive ? (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-2 font-semibold text-brand underline underline-offset-2"
            >
              Clear
            </button>
          ) : null}
        </p>
      </div>

      {visibleRows.length === 0 ? (
        <AppEmptyState
          icon={<Users size={20} />}
          size="sm"
          title={
            emptyTitle ??
            (rows.length === 0 ? 'No guests on this event yet' : 'No guests match')
          }
          description={
            emptyDescription ??
            (rows.length === 0
              ? 'Once guests are added to the event they will appear here.'
              : 'Try a different name, phone number, or filter.')
          }
          action={
            filtersActive && rows.length > 0 ? (
              <AppButton size="sm" variant="secondary" onClick={clearFilters}>
                Clear filters
              </AppButton>
            ) : undefined
          }
        />
      ) : (
        <ul className="divide-y divide-gray-100">
          <AnimatePresence initial={false} mode="popLayout">
            {visibleRows.map((row) => (
              <motion.li
                key={row.guestId}
                layout={!reduced}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.18, ease: motionEase }}
              >
                <LedgerGuestRow
                  row={row}
                  currency={currency}
                  busy={busyGuestId === row.guestId}
                  showReminded={showReminded}
                  showTracked={showTracked}
                  onOpen={() => onOpenRow(row)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </AppCard>
  );
}

function LedgerGuestRow({
  row,
  currency,
  busy,
  showReminded,
  showTracked,
  onOpen,
}: {
  row: LedgerRow;
  currency: string;
  busy: boolean;
  showReminded: boolean;
  showTracked: boolean;
  onOpen: () => void;
}) {
  const meta = CONTRIBUTION_STATUS_META[row.status];
  const remaining = remainingOf(row);
  const amountLabel = formatTZS(row.amountPaid, currency);

  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={busy}
      aria-label={`Open ${row.guestName}'s contribution`}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-gray-50/70 active:bg-gray-50 disabled:opacity-60 sm:px-5"
    >
      <AppAvatar name={row.guestName} size="md" className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="min-w-0 break-words text-[14px] font-semibold leading-snug text-gray-900">
                {row.guestName}
              </span>
              <AppChip tone={STATUS_TONE[row.status]} className="!px-2 !py-[3px] !text-[10px]">
                {meta.label}
              </AppChip>
              {row.pendingEdit ? (
                <AppChip tone="warn" className="!px-2 !py-[3px] !text-[10px]">
                  Awaiting approval
                </AppChip>
              ) : null}
            </span>

            {row.phone ? (
              <span className="mt-1 flex items-center gap-1.5 text-[12px] text-gray-500">
                <span className="tabular-nums break-all">{row.phone}</span>
              </span>
            ) : (
              <span className="mt-1 block text-[12px] text-gray-400">No phone number</span>
            )}

            {row.note ? (
              <span className="mt-1 block break-words text-[11px] leading-snug text-gray-400">
                {row.note}
              </span>
            ) : null}

            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-gray-400">
              {row.updatedAt ? <span>Updated {formatDate(row.updatedAt)}</span> : null}
              {showReminded ? (
                <span>
                  {row.remindedCount ? `reminded ${row.remindedCount}x` : 'not reminded'}
                </span>
              ) : null}
              {showTracked && row.hasContribution === false ? (
                <AppChip tone="outline" className="!px-2 !py-[3px] !text-[10px]">
                  Not tracked yet
                </AppChip>
              ) : null}
            </span>
          </span>

          <span className="shrink-0 text-right">
            <span
              className={`block font-sans font-semibold leading-tight tracking-[-0.01em] tabular-nums break-words ${amountLabel.length > 12 ? 'text-[13px]' : 'text-[15px]'} ${row.amountPaid > 0 ? 'text-gray-900' : 'text-gray-400'}`}
            >
              {row.amountPaid > 0 || row.amountExpected ? amountLabel : '—'}
            </span>
            {row.amountExpected ? (
              <span className="mt-1 block text-[11px] tabular-nums text-gray-400">
                of {formatTZS(row.amountExpected, currency)}
              </span>
            ) : null}
            {remaining > 0 ? (
              <span className="mt-1 block text-[11px] font-semibold tabular-nums text-warn">
                {formatTZS(remaining, currency)} left
              </span>
            ) : null}
          </span>
        </span>
      </span>

      <ChevronRight
        size={16}
        strokeWidth={1.8}
        className="mt-0.5 shrink-0 text-gray-300"
        aria-hidden="true"
      />
    </button>
  );
}

function ToggleChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition-colors ${
        active
          ? 'border-brand bg-brand text-white'
          : 'border-gray-200 bg-white text-gray-500 hover:border-brand/40 hover:text-gray-900'
      }`}
    >
      {active ? <Check size={13} aria-hidden="true" /> : null}
      {label}
    </button>
  );
}

export function DetailTile({
  label,
  value,
  className = '',
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-3 py-2.5">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</dt>
      <dd className={`mt-0.5 break-words text-[13px] font-semibold tabular-nums ${className}`}>
        {value}
      </dd>
    </div>
  );
}

export function QuickAmountButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center rounded-xl border border-gray-200 bg-white px-3.5 text-[12px] font-semibold text-gray-700 transition hover:border-brand/40 hover:text-brand active:bg-gray-50"
    >
      {label}
    </button>
  );
}
