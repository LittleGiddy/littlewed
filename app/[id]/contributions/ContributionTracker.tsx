// app/[id]/contributions/ContributionTracker.tsx
//
// Public contribution ledger (event owner's share link). Visuals come from the
// shared shell; only the record/edit sheet and its save flow are specific here.
'use client';

import { useCallback, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Hourglass,
  Phone,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  AppAvatar,
  AppBottomSheet,
  AppButton,
  AppChip,
} from '@/components/ui';
import {
  CONTRIBUTION_STATUS_META,
  formatTZS,
  type ContributionStatus,
} from '@/lib/contributions';
import { confirmToast } from '@/lib/confirmToast';
import {
  ContributionHero,
  ContributionSummaryCard,
  DetailTile,
  LedgerCard,
  QUICK_ADD,
  QuickAmountButton,
  STATUS_TONE,
  formatDate,
  remainingOf,
  type LedgerRow,
  type LedgerSummary,
} from '@/app/client/events/[id]/contributions/shell';
import { StatTiles, buildTiles } from '@/app/client/events/[id]/contributions/widgets';

interface TrackerEvent {
  id: string;
  /** The event name as set in Event Details. */
  name: string;
  eventType: string | null;
  /** Already formatted as a Swahili date by the server. */
  date: string;
  /** From Event Details. Falls back to the address when no venue was set. */
  venue: string | null;
  address: string | null;
  currency: string;
  target: number | null;
}

interface TrackerRow extends LedgerRow {
  pendingEdit: { name: string; phone: string | null } | null;
}

interface TrackerPayload {
  event: TrackerEvent;
  summary: LedgerSummary;
  rows: TrackerRow[];
}

export default function ContributionTracker({
  eventId,
  initialData,
}: {
  eventId: string;
  initialData: TrackerPayload;
}) {
  const [data, setData] = useState<TrackerPayload>(initialData);
  const [lastInitial, setLastInitial] = useState(initialData);
  if (initialData !== lastInitial) {
    setLastInitial(initialData);
    setData(initialData);
  }

  const [savingId, setSavingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<TrackerRow | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currency = data.event.currency || data.summary.currency || 'TZS';

  const patch = useCallback(
    async (
      row: TrackerRow,
      body: Record<string, unknown>,
      successMessage: string
    ) => {
      setSavingId(row.guestId);
      const previous = data;
      if ('status' in body) {
        setData((cur) => ({
          ...cur,
          rows: cur.rows.map((r) =>
            r.guestId === row.guestId ? { ...r, status: body.status as ContributionStatus } : r
          ),
        }));
      }
      try {
        const res = await fetch(`/api/public/events/${eventId}/contributions`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guestId: row.guestId, ...body }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) throw new Error(payload?.error || 'Could not save');
        setData((cur) => ({ ...cur, summary: payload.summary, rows: payload.rows }));
        toast.success(successMessage);
        return true;
      } catch (error) {
        setData(previous);
        toast.error(error instanceof Error ? error.message : 'Could not save');
        return false;
      } finally {
        setSavingId(null);
      }
    },
    [data, eventId]
  );

  const recordContribution = useCallback(
    async (row: TrackerRow, amountPaid: number, finished: boolean, note: string) => {
      return patch(
        row,
        { amountPaid, status: finished ? 'PAID' : 'PARTIAL', note: note.trim() || undefined },
        finished
          ? `${row.guestName} marked complete`
          : `Recorded ${formatTZS(amountPaid, currency)} from ${row.guestName}`
      );
    },
    [patch, currency]
  );

  const sendEditRequest = useCallback(
    async (row: TrackerRow, details: { name: string; phone: string }) => {
      try {
        const res = await fetch(`/api/public/events/${eventId}/edit-requests`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guestId: row.guestId, ...details }),
        });
        const payload = (await res.json().catch(() => null)) as
          | { error?: string; unchanged?: boolean; pendingEdit?: TrackerRow['pendingEdit'] }
          | null;
        if (!res.ok) throw new Error(payload?.error || 'Could not send the request');
        if (payload?.pendingEdit) {
          const pendingEdit = payload.pendingEdit;
          setData((cur) => ({
            ...cur,
            rows: cur.rows.map((r) => (r.guestId === row.guestId ? { ...r, pendingEdit } : r)),
          }));
        }
        if (!payload?.unchanged) toast.success('Sent to the event planner for approval');
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not send the request');
        return false;
      }
    },
    [eventId]
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/public/events/${eventId}/contributions`);
      if (!res.ok) throw new Error('Could not refresh');
      setData(await res.json());
      toast.success('Updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not refresh');
    } finally {
      setRefreshing(false);
    }
  }, [eventId]);

  const progressPct =
    data.summary.target && data.summary.target > 0
      ? Math.min(100, Math.round((data.summary.collected / data.summary.target) * 100))
      : null;

  const eventName = data.event.name || 'Contributions';
  const venue = data.event.venue || data.event.address;
  const editingLive = editing
    ? (data.rows.find((r) => r.guestId === editing.guestId) ?? editing)
    : null;

  return (
    <div className="min-h-dvh bg-canvas pb-16">
      <ContributionHero
        name={eventName}
        eventType={data.event.eventType}
        date={data.event.date}
        venue={venue}
      />

      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pt-5 sm:px-6 sm:pt-6">
        <ContributionSummaryCard
          summary={data.summary}
          currency={currency}
          progressPct={progressPct}
        />

        <StatTiles
          tiles={buildTiles({
            collected: data.summary.collected,
            currency,
            total: data.summary.total,
            pending: data.summary.pending,
            partial: data.summary.partial,
            paid: data.summary.paid,
            outstanding: data.summary.outstanding,
          })}
        />

        <LedgerCard
          rows={data.rows}
          summary={data.summary}
          currency={currency}
          onOpenRow={setEditing}
          onRefresh={() => void refresh()}
          refreshing={refreshing}
          busyGuestId={savingId}
        />

        <div className="rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5">
          <p className="flex items-start gap-2 text-[13px] font-medium text-gray-700">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
            Guests marked completed stop receiving reminders.
          </p>
          <p className="mt-1.5 pl-[23px] text-[12px] leading-relaxed text-gray-500">
            Contributions are saved to this event straight away. Name and number
            corrections go to the event planner to approve first.
          </p>
        </div>
      </main>

      <GuestSheet
        row={editingLive}
        currency={currency}
        saving={savingId === editingLive?.guestId}
        onClose={() => setEditing(null)}
        onSave={async ({ record, details }) => {
          if (!editingLive) return false;
          if (details && !(await sendEditRequest(editingLive, details))) return false;
          if (
            record &&
            !(await recordContribution(editingLive, record.amountPaid, record.finished, record.note))
          ) {
            return false;
          }
          setEditing(null);
          return true;
        }}
      />
    </div>
  );
}

function GuestSheet({
  row,
  currency,
  saving,
  onClose,
  onSave,
}: {
  row: TrackerRow | null;
  currency: string;
  saving: boolean;
  onClose: () => void;
  onSave: (input: {
    record: { amountPaid: number; finished: boolean; note: string } | null;
    details: { name: string; phone: string } | null;
  }) => Promise<boolean>;
}) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [finished, setFinished] = useState<boolean | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [detailSeed, setDetailSeed] = useState({ name: '', phone: '' });

  const [seededId, setSeededId] = useState<string | null>(null);
  if (row && seededId !== row.guestId) {
    setSeededId(row.guestId);
    setAmount(row.amountPaid ? String(row.amountPaid) : '');
    setNote(row.note ?? '');
    setFinished(row.amountPaid > 0 ? row.status === 'PAID' : null);
    const seedName = row.pendingEdit?.name ?? row.name ?? '';
    const seedPhone = row.pendingEdit?.phone ?? row.phone ?? '';
    setName(seedName);
    setPhone(seedPhone);
    setDetailSeed({ name: seedName, phone: seedPhone });
  }

  const paid = Number(amount.replace(/[^\d]/g, '')) || 0;
  const canRecord = paid > 0 && finished !== null;
  const detailsDirty = !!row && (name !== detailSeed.name || phone !== detailSeed.phone);
  const canSave = canRecord || detailsDirty;
  const expected = row?.amountExpected ?? null;
  const coversExpected = expected !== null && paid >= expected;
  const remaining = row ? remainingOf(row) : 0;
  const meta = row ? CONTRIBUTION_STATUS_META[row.status] : null;

  const copyPhone = async () => {
    if (!row?.phone) return;
    try {
      await navigator.clipboard.writeText(row.phone);
      toast.success('Number copied');
    } catch {
      toast.error('Could not copy the number');
    }
  };

  const submit = () => {
    if (!row) return;
    if (detailsDirty && !name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    void (async () => {
      if (detailsDirty) {
        const goAhead = await confirmToast({
          title: 'Send these details to the event planner?',
          message:
            'Your name and number will only change once the event planner accepts the request.',
          confirmText: 'Send for approval',
        });
        if (!goAhead) return;
      }
      const ok = await onSave({
        record: canRecord && finished !== null
          ? { amountPaid: paid, finished, note: note.trim() }
          : null,
        details: detailsDirty && name.trim()
          ? { name: name.trim(), phone: phone.trim() }
          : null,
      });
      if (!ok) return;
    })();
  };

  return (
    <AppBottomSheet
      open={!!row}
      onClose={onClose}
      title={row?.guestName}
      description={
        row && meta
          ? `${meta.label}${expected ? ` · expected ${formatTZS(expected, currency)}` : ''}`
          : undefined
      }
      footer={
        row ? (
          <div className="flex gap-2">
            <AppButton variant="ghost" onClick={onClose} fullWidth>
              Cancel
            </AppButton>
            <AppButton
              onClick={submit}
              loading={saving}
              loadingText="Saving"
              disabled={!canSave}
              fullWidth
              data-autofocus
            >
              Save
            </AppButton>
          </div>
        ) : null
      }
    >
      {row ? (
        <div className="space-y-5">
          <section className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
            <div className="flex items-center gap-3">
              <AppAvatar name={row.guestName} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="break-words text-[15px] font-semibold leading-snug text-gray-900">
                  {row.guestName}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <AppChip tone={STATUS_TONE[row.status]}>{meta?.label}</AppChip>
                  {row.updatedAt ? (
                    <span className="text-[11px] text-gray-400">
                      Updated {formatDate(row.updatedAt)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2">
              <DetailTile label="Received" value={formatTZS(row.amountPaid, currency)} className="text-brand" />
              <DetailTile label="Expected" value={expected ? formatTZS(expected, currency) : 'Not set'} />
              <DetailTile
                label="Remaining"
                value={remaining > 0 ? formatTZS(remaining, currency) : 'Nothing left'}
                className={remaining > 0 ? 'text-amber-700' : 'text-emerald-700'}
              />
              <DetailTile label="Last updated" value={row.updatedAt ? formatDate(row.updatedAt) : 'Not yet'} />
            </dl>

              {row.note ? (
                <p className="mt-2.5 break-words text-[12px] italic leading-snug text-gray-500">&ldquo;{row.note}&rdquo;</p>
              ) : null}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">Phone number</p>
            {row.phone ? (
              <>
                <p className="mt-1 break-all text-[17px] font-semibold leading-tight tabular-nums text-gray-900">{row.phone}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a href={`tel:${row.phone}`} className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand text-[13px] font-semibold text-white shadow-brand-sm transition active:bg-brand-dark">
                    <Phone size={14} aria-hidden="true" />
                    Call
                  </a>
                  <button type="button" onClick={() => void copyPhone()} className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-[13px] font-semibold text-gray-700 transition hover:border-brand/40">
                    <Copy size={14} aria-hidden="true" />
                    Copy
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-1 text-[14px] text-gray-500">No number on file. Propose one below and the event planner can add it.</p>
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">Guest details</p>
            {row.pendingEdit ? (
              <p className="mt-2 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[12px] leading-relaxed text-amber-800">
                <Hourglass size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">With the event planner — awaiting approval before the list changes.</span>
              </p>
            ) : null}
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="tracker-name" className="mb-1.5 block text-[13px] font-semibold text-gray-800">Full name</label>
                <input id="tracker-name" type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. John Doe" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 transition-all duration-150 placeholder:text-gray-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10" />
              </div>
              <div>
                <label htmlFor="tracker-phone" className="mb-1.5 block text-[13px] font-semibold text-gray-800">Phone number</label>
                <input id="tracker-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+255712345678" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm tabular-nums text-gray-900 transition-all duration-150 placeholder:text-gray-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10" />
                <p className="mt-1.5 text-[12px] leading-relaxed text-gray-500">Include the country code, e.g. +255712345678. Leave empty for no number.</p>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-gray-50 px-3 py-2.5 text-[12px] leading-relaxed text-gray-500">
              Corrections are sent to the event planner and applied to the guest list only once they accept them.
            </p>
          </section>

          <div>
            <label htmlFor="tracker-amount" className="mb-1.5 block text-[13px] font-semibold text-gray-800">How much have you received?</label>
            <div className="relative">
              <input id="tracker-amount" type="text" inputMode="numeric" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" aria-describedby="tracker-amount-hint" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 pr-16 text-lg font-semibold tabular-nums text-gray-900 transition-all duration-150 placeholder:text-gray-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10" />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-gray-400">{currency}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <QuickAmountButton label={`+${formatTZS(QUICK_ADD, currency)}`} onClick={() => setAmount(String(paid + QUICK_ADD))} />
              {expected ? <QuickAmountButton label={`Full ${formatTZS(expected, currency)}`} onClick={() => setAmount(String(expected))} /> : null}
              {paid > 0 ? <QuickAmountButton label="Clear" onClick={() => setAmount('')} /> : null}
            </div>
            <p id="tracker-amount-hint" className="mt-2 text-[12px] leading-relaxed text-gray-500">The total received from this guest so far, including anything already recorded.</p>
          </div>

          {expected !== null ? (
            <p className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] ${coversExpected ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-50 text-gray-600'}`}>
              {coversExpected ? <Check size={14} className="shrink-0" /> : <Wallet size={14} className="shrink-0" />}
              <span className="min-w-0 break-words">
                {coversExpected ? `That covers the full ${formatTZS(expected, currency)}.` : `${formatTZS(expected - paid > 0 ? expected - paid : 0, currency)} still expected.`}
              </span>
            </p>
          ) : null}

          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold text-gray-800">Is the contribution complete?</legend>
            <div className="grid gap-2">
              {([
                { value: true, label: 'Yes, fully received', hint: 'They have paid everything expected.', Icon: CheckCircle2, on: 'border-emerald-200 bg-emerald-50', dot: 'bg-emerald-600' },
                { value: false, label: 'Not yet, more expected', hint: 'Only part of it has come in so far.', Icon: Hourglass, on: 'border-amber-200 bg-amber-50', dot: 'bg-amber-600' },
              ] as const).map((option) => (
                <button key={String(option.value)} type="button" onClick={() => setFinished(option.value)} aria-pressed={finished === option.value} className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${finished === option.value ? option.on : 'border-gray-200 bg-white hover:border-brand/40'}`}>
                  <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${finished === option.value ? 'border-transparent' : 'border-gray-200'} ${finished === option.value ? option.dot : ''}`}>
                    {finished === option.value ? <span className="size-1.5 rounded-full bg-white" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-gray-900"><option.Icon size={14} className="shrink-0" aria-hidden="true" />{option.label}</span>
                    <span className="mt-0.5 block text-[12px] leading-snug text-gray-500">{option.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="tracker-note" className="mb-1.5 block text-[13px] font-semibold text-gray-800">Note <span className="font-normal text-gray-400">(optional)</span></label>
            <input id="tracker-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. bank transfer, 20 Nov" className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 transition-all duration-150 placeholder:text-gray-300 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10" />
            <p className="mt-1.5 text-[12px] leading-relaxed text-gray-500">A short reminder for yourself, such as how it arrived or when.</p>
          </div>
        </div>
      ) : null}
    </AppBottomSheet>
  );
}
