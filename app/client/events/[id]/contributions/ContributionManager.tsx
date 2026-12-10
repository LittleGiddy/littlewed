// app/client/events/[id]/contributions/ContributionManager.tsx
// Tenant-facing contribution tracking.
//
// Layout: clean event header, premium financial summary, stats, then one
// searchable guest ledger. Settings and the per-guest editor live in bottom
// sheets. Data flow and all actions are preserved.
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Phone,
  Settings2,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  AppAvatar,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppCardTitle,
  AppChip,
  AppEmptyState,
  AppInput,
  AppSegmentedControl,
  AppSelect,
  ShareLinkButton,
  formatTZS,
  CONTRIBUTION_STATUS_META,
  type ContributionStatus,
} from '@/components/ui';
import { MCHANGO_OCCASIONS, formatSwahiliDate } from '@/lib/whatsapp/mchango';
import { useTransition } from '@/lib/motion';
import {
  ContributionHero,
  ContributionSummaryCard,
  DetailTile,
  HeroIconButton,
  LedgerCard,
  QUICK_ADD,
  QuickAmountButton,
  STATUS_TONE,
  formatDate,
  remainingOf,
} from './shell';
import { StatTiles, buildTiles } from './widgets';
import type {
  ManagerPayload,
  ManagerRow,
  ManagerSummary,
  SettingsForm,
} from './types';

const EMPTY_SUMMARY: ManagerSummary = {
  total: 0,
  pending: 0,
  partial: 0,
  paid: 0,
  settled: 0,
  outstanding: 0,
  collected: 0,
  target: null,
  currency: 'TZS',
};

function settingsFromPayload(data: ManagerPayload): SettingsForm {
  return {
    contributionsEnabled: data.event.contributionsEnabled,
    eventType: data.event.eventType ?? '',
    contributionTarget: data.event.contributionTarget
      ? String(data.event.contributionTarget)
      : '',
    contributionCurrency: data.event.contributionCurrency || 'TZS',
    mpesaInstructions: data.event.mpesaInstructions ?? '',
    airtelInstructions: data.event.airtelInstructions ?? '',
    bankInstructions: data.event.bankInstructions ?? '',
  };
}

export default function ContributionManager({ eventId }: { eventId: string }) {
  const router = useRouter();

  const [data, setData] = useState<ManagerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<ManagerRow | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const summary = data?.summary ?? EMPTY_SUMMARY;
  const currency = summary.currency || 'TZS';

  const trackerUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/${eventId}/contributions`;
  }, [eventId]);

  // Pure fetch, no setState: callers apply the result, so the same routine
  // serves the mount effect and the manual retry/refresh buttons.
  const fetchPayload = useCallback(async () => {
    const res = await fetch(`/api/events/${eventId}/contributions`, {
      credentials: 'include',
    });
    if (res.status === 401) {
      router.push('/login');
      return null;
    }
    if (!res.ok) throw new Error('Could not load contributions');
    return (await res.json()) as ManagerPayload;
  }, [eventId, router]);

  const applyPayload = useCallback((payload: ManagerPayload) => {
    setData(payload);
    setError(null);
    setLoading(false);
  }, []);

  const FAILURE = 'Could not load contributions. Check your connection and retry.';

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const payload = await fetchPayload();
        if (cancelled || !payload) return;
        applyPayload(payload);
      } catch {
        if (cancelled) return;
        setError(FAILURE);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchPayload, applyPayload]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const payload = await fetchPayload();
      if (payload) applyPayload(payload);
    } catch {
      setError(FAILURE);
    } finally {
      setRefreshing(false);
    }
  }, [fetchPayload, applyPayload]);

  // Seed settings from first successful load during render (not an effect) so a
  // later refresh from a row edit cannot discard in-progress form edits.
  const [seeded, setSeeded] = useState<ManagerPayload | null>(null);
  if (data && !form && seeded !== data) {
    setSeeded(data);
    setForm(settingsFromPayload(data));
  }

  const patchRow = useCallback(
    async (row: ManagerRow, patch: Record<string, unknown>) => {
      setSavingId(row.guestId);
      try {
        const res = await fetch(`/api/events/${eventId}/contributions`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ guestId: row.guestId, ...patch }),
        });
        if (!res.ok) {
          const problem = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(problem?.error || 'Could not save');
        }
        const payload: ManagerPayload = await res.json();
        setData(payload);
        return payload;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not save that change. Try again.');
        return null;
      } finally {
        setSavingId(null);
      }
    },
    [eventId]
  );

  const saveSettings = useCallback(async () => {
    if (!form) return;
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/events/${eventId}/contributions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          settings: {
            contributionsEnabled: form.contributionsEnabled,
            eventType: form.eventType || null,
            contributionTarget: form.contributionTarget ? Number(form.contributionTarget) : null,
            contributionCurrency: form.contributionCurrency || 'TZS',
            mpesaInstructions: form.mpesaInstructions || null,
            airtelInstructions: form.airtelInstructions || null,
            bankInstructions: form.bankInstructions || null,
          },
        }),
      });
      if (!res.ok) throw new Error('Could not save settings');
      setData(await res.json());
      setForm(null);
      setSettingsOpen(false);
      toast.success('Settings saved.');
    } catch {
      toast.error('Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  }, [eventId, form]);

  const closeSettings = useCallback(() => {
    if (data) setForm(settingsFromPayload(data));
    setSettingsOpen(false);
  }, [data]);

  const exportGuests = useCallback(async () => {
    if (!data) return;
    try {
      const XLSX = await import('xlsx');
      const currency = data.summary.currency || 'TZS';
      const rows = data.rows.map((r) => ({
        Name: r.guestName,
        'Phone Number': r.phone ?? '',
        Status: r.status === 'PAID' ? 'Completed' : r.status === 'PARTIAL' ? 'Part paid' : 'Not started',
        [`Amount Paid (${currency})`]: r.amountPaid,
        [`Amount Expected (${currency})`]: r.amountExpected ?? '',
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 30 }, { wch: 18 }, { wch: 14 }, { wch: 18 }, { wch: 20 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Contributions');
      const safeName = (data.event.name || 'contributions').replace(/[^\w\s-]/g, '').trim().slice(0, 40) || 'contributions';
      XLSX.writeFile(wb, `${safeName}-contributions.xlsx`);
      toast.success('Contributions exported');
    } catch {
      toast.error('Failed to export contributions');
    }
  }, [data]);

  const progressPct =
    summary.target && summary.target > 0
      ? Math.min(100, Math.round((summary.collected / summary.target) * 100))
      : null;

  const editingLive = editing
    ? (data?.rows.find((r) => r.guestId === editing.guestId) ?? editing)
    : null;

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="size-7 animate-spin text-brand" aria-label="Loading" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-6">
        <AppEmptyState
          icon={<Wallet size={22} />}
          title="Could not load contributions"
          description={error ?? 'Something went wrong.'}
          action={
            <AppButton
              onClick={() => {
                setLoading(true);
                void refresh();
              }}
            >
              Try again
            </AppButton>
          }
        />
      </div>
    );
  }

  const event = data.event;
  const venue = event.venue || event.address || null;

  return (
    <div className="-mx-4 -mt-5 sm:-mx-6 sm:-mt-6 lg:-mx-8 lg:-mt-8">
      <ContributionHero
        name={event.name}
        eventType={event.eventType}
        date={formatSwahiliDate(event.date)}
        venue={venue}
        actions={
          <>
            <HeroIconButton
              label="Export guest contributions"
              onClick={() => void exportGuests()}
            >
              <Download size={18} strokeWidth={1.8} aria-hidden="true" />
            </HeroIconButton>
            {trackerUrl ? (
              <ShareLinkButton
                url={trackerUrl}
                title={`${event.name} contributions`}
                text="Track who has completed their contribution."
                label="Share"
                variant="secondary"
                size="sm"
              />
            ) : null}
            <HeroIconButton
              label="Contribution settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings2 size={18} strokeWidth={1.8} aria-hidden="true" />
            </HeroIconButton>
          </>
        }
      />

      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 pb-8 pt-5 sm:px-6 sm:pt-6">
        {!event.contributionsEnabled ? (
          <AppCard tone="tinted" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Bell size={16} className="mt-0.5 shrink-0 text-brand" />
              <div>
                <p className="text-[13px] font-semibold text-gray-900">Tracking is switched off</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-gray-500">
                  The shared page stays hidden and reminders will keep going to guests who have
                  already paid.
                </p>
              </div>
            </div>
            <AppButton
              size="sm"
              onClick={() => {
                setForm((f) => (f ? { ...f, contributionsEnabled: true } : f));
                setSettingsOpen(true);
              }}
            >
              Turn on tracking
            </AppButton>
          </AppCard>
        ) : null}

        <ContributionSummaryCard
          summary={summary}
          currency={currency}
          progressPct={progressPct}
        />

        <StatTiles
          tiles={buildTiles({
            collected: summary.collected,
            currency,
            total: summary.total,
            pending: summary.pending,
            partial: summary.partial,
            paid: summary.paid,
            outstanding: summary.outstanding,
          })}
        />

        <LedgerCard
          rows={data.rows}
          summary={summary}
          currency={currency}
          onOpenRow={setEditing}
          onRefresh={() => void refresh()}
          refreshing={refreshing}
          busyGuestId={savingId}
          showReminded
          showTracked
          subtitle="Tap a guest to edit their details, amounts, or status."
        />

        <div className="rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5">
          <p className="flex items-start gap-2 text-[13px] font-medium text-gray-700">
            <Check size={15} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
            Guests marked completed stop receiving reminders.
          </p>
          <p className="mt-1.5 pl-[23px] text-[12px] leading-relaxed text-gray-500">
            Tap any guest to record what arrived, set an expected amount, or correct their
            name and number.
          </p>
        </div>
      </main>

      <GuestEditorSheet
        row={editingLive}
        currency={currency}
        saving={savingId === editingLive?.guestId}
        onClose={() => setEditing(null)}
        onSave={async (patch) => {
          if (!editingLive) return;
          const payload = await patchRow(editingLive, patch);
          if (payload) {
            const updated = payload.rows.find((r) => r.guestId === editingLive.guestId);
            setEditing(null);
            toast.success(`${updated?.guestName ?? editingLive.guestName} updated`);
          }
        }}
      />

      <SettingsSheet
        open={settingsOpen}
        form={form}
        saving={savingSettings}
        trackerUrl={trackerUrl}
        onChange={setForm}
        onSave={saveSettings}
        onClose={closeSettings}
      />
    </div>
  );
}

// �"?�"?�"? Guest editor sheet �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?

function GuestEditorSheet({
  row,
  currency,
  saving,
  onClose,
  onSave,
}: {
  row: ManagerRow | null;
  currency: string;
  saving: boolean;
  onClose: () => void;
  onSave: (patch: Record<string, unknown>) => void | Promise<void>;
}) {
  const [amount, setAmount] = useState('');
  const [expected, setExpected] = useState('');
  const [note, setNote] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<ContributionStatus>('PENDING');

  const [seededId, setSeededId] = useState<string | null>(null);
  if (row && seededId !== row.guestId) {
    setSeededId(row.guestId);
    setAmount(row.amountPaid ? String(row.amountPaid) : '');
    setExpected(row.amountExpected ? String(row.amountExpected) : '');
    setNote(row.note ?? '');
    setName(row.name ?? '');
    setPhone(row.phone ?? '');
    setStatus(row.status);
  }

  const paid = Number(amount.replace(/[^\d]/g, '')) || 0;
  const want = Number(expected.replace(/[^\d]/g, '')) || null;
  const guestDirty = !!row && (name !== (row.name ?? '') || phone !== (row.phone ?? ''));
  const amountsDirty =
    !!row &&
    (amount !== (row.amountPaid ? String(row.amountPaid) : '') ||
      expected !== (row.amountExpected ? String(row.amountExpected) : '') ||
      note !== (row.note ?? ''));
  const statusDirty = !!row && status !== row.status;
  const dirty = amountsDirty || statusDirty || guestDirty;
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

  const save = () => {
    if (!row) return;
    if (!name.trim()) {
      toast.error('Name is required.');
      return;
    }
    const patch: Record<string, unknown> = {};
    if (amountsDirty) {
      patch.amountPaid = paid;
      patch.amountExpected = want;
      patch.note = note.trim() || null;
    }
    if (statusDirty) patch.status = status;
    if (guestDirty) patch.guest = { name: name.trim(), phone: phone.trim() };
    void onSave(patch);
  };

  return (
    <AppBottomSheet
      open={!!row}
      onClose={onClose}
      title={row?.guestName}
      description={
        row && meta
          ? `${meta.label}${row.updatedByName ? ` · last updated by ${row.updatedByName}` : ''}`
          : undefined
      }
      footer={
        row ? (
          <div className="flex gap-2">
            <AppButton variant="ghost" onClick={onClose} fullWidth>
              Cancel
            </AppButton>
            <AppButton
              onClick={save}
              loading={saving}
              loadingText="Saving"
              disabled={!dirty}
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
              <DetailTile label="Expected" value={row.amountExpected ? formatTZS(row.amountExpected, currency) : 'Not set'} />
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
                <p className="mt-1 break-all text-[17px] font-semibold leading-tight tabular-nums text-gray-900">
                  {row.phone}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a
                    href={`tel:${row.phone}`}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand text-[13px] font-semibold text-white shadow-brand-sm transition active:bg-brand-dark"
                  >
                    <Phone size={14} aria-hidden="true" />
                    Call
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyPhone()}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-[13px] font-semibold text-gray-700 transition hover:border-brand/40"
                  >
                    <Copy size={14} aria-hidden="true" />
                    Copy
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-1 text-[14px] text-gray-500">
                No number on file. Add one below so reminders and calls can reach this guest.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">Guest details</p>
            <div className="mt-3 space-y-3.5">
              <AppInput
                label="Full name"
                hint={row.title ? `Saved without the "${row.title}" title, which stays as it is.` : 'Also updates this guest on your event guest list.'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. John Doe"
                maxLength={120}
              />
              <AppInput
                label="Phone number"
                hint="Include country code, e.g. +255712345678. Leave empty if there is no number."
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+255712345678"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">Contribution</p>
            <div className="mt-3 space-y-3.5">
              <AppInput
                label={`Amount received (${currency})`}
                hint="Set 0 if nothing has arrived yet."
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
              <AppInput
                label={`Amount expected (${currency})`}
                hint="Optional. Reaching this marks the guest completed automatically."
                inputMode="numeric"
                value={expected}
                onChange={(e) => setExpected(e.target.value)}
                placeholder="e.g. 500000"
              />
              <div className="flex flex-wrap gap-2">
                <QuickAmountButton
                  label={`+${formatTZS(QUICK_ADD, currency)}`}
                  onClick={() => setAmount(String(paid + QUICK_ADD))}
                />
                {want ? (
                  <QuickAmountButton label={`Full ${formatTZS(want, currency)}`} onClick={() => setAmount(String(want))} />
                ) : null}
                {paid > 0 ? <QuickAmountButton label="Clear" onClick={() => setAmount('')} /> : null}
              </div>
              <div>
                <p className="mb-2 text-[13px] font-semibold text-gray-800">Status</p>
                <AppSegmentedControl
                  label="Contribution status"
                  value={status}
                  onChange={(value) => setStatus(value as ContributionStatus)}
                  options={[
                    { value: 'PENDING', label: 'Not started', activeClassName: 'bg-gray-600' },
                    { value: 'PARTIAL', label: 'Part paid', activeClassName: 'bg-amber-600' },
                    { value: 'PAID', label: 'Completed', activeClassName: 'bg-emerald-600' },
                  ]}
                />
                <p className="mt-1.5 text-[12px] leading-relaxed text-gray-500">
                  Any amount above zero records part payment. Reaching the expected target marks the guest completed.
                </p>
              </div>
              {want && paid >= want ? (
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-700">
                  <Check size={14} />
                  This will be marked completed automatically.
                </p>
              ) : null}
              <AppInput
                label="Note"
                hint="Optional. Visible to the tenant only."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                placeholder="e.g. Paid via bank, confirmed 12 Nov"
              />
            </div>
          </section>
        </div>
      ) : null}
    </AppBottomSheet>
  );
}

// �"?�"?�"? Settings sheet �"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?�"?

function SettingsSheet({
  open,
  form,
  saving,
  trackerUrl,
  onChange,
  onSave,
  onClose,
}: {
  open: boolean;
  form: SettingsForm | null;
  saving: boolean;
  trackerUrl: string;
  onChange: (f: SettingsForm) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  if (!form) return null;
  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) =>
    onChange({ ...form, [key]: value });

  return (
    <AppBottomSheet
      open={open}
      onClose={onClose}
      title="Contribution settings"
      description="Controls what the shared tracker can do."
      footer={
        <div className="flex gap-2">
          <AppButton variant="ghost" onClick={onClose} fullWidth>
            Cancel
          </AppButton>
          <AppButton onClick={onSave} loading={saving} loadingText="Saving" fullWidth>
            Save settings
          </AppButton>
        </div>
      }
    >
      <div className="space-y-4">
        <section className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
          <AppCardTitle title="Tracking" subtitle="Publish the shared page and keep reminders accurate." />
          <div className="mt-3">
            <Toggle
              label="Enable tracking"
              description="Publishes the shared page and stops reminders going to guests who have paid in full."
              checked={form.contributionsEnabled}
              onChange={(v) => set('contributionsEnabled', v)}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4">
          <AppCardTitle title="Template details" subtitle="These fill the approved Mchango WhatsApp template." />
          <div className="mt-3 space-y-3.5">
            <AppSelect label="Occasion" hint="Template var1" value={form.eventType} onChange={(e) => set('eventType', e.target.value)}>
              <option value="">Not set</option>
              {MCHANGO_OCCASIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </AppSelect>
            <AppInput
              inputMode="numeric"
              label="Target amount"
              hint="Optional. Drives the progress ring and the outstanding figure."
              value={form.contributionTarget}
              onChange={(e) => set('contributionTarget', e.target.value)}
              placeholder="e.g. 5000000"
            />
            <div className="grid gap-3.5 sm:grid-cols-2">
              <AppInput label="M-Pesa" hint="Template var10" value={form.mpesaInstructions} onChange={(e) => set('mpesaInstructions', e.target.value)} placeholder="Name, number, what to write" />
              <AppInput label="Airtel Money" hint="Template var11" value={form.airtelInstructions} onChange={(e) => set('airtelInstructions', e.target.value)} placeholder="Name, number, what to write" />
            </div>
            <AppInput label="Bank" hint="Template var12" value={form.bankInstructions} onChange={(e) => set('bankInstructions', e.target.value)} placeholder="Bank, account name, number" />
          </div>
        </section>

        {trackerUrl ? (
          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">Shared tracker</p>
            <code className="mt-1 block break-all rounded-xl bg-gray-50 px-3 py-2.5 text-[12px] leading-relaxed text-gray-600">
              {trackerUrl}
            </code>
            <a
              href={trackerUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-brand"
            >
              Open tracker <ExternalLink size={13} aria-hidden="true" />
            </a>
          </section>
        ) : null}

        <p className="flex items-start gap-2 rounded-xl bg-brand-soft px-3 py-2.5 text-[12px] leading-relaxed text-brand">
          <SlidersHorizontal size={14} className="mt-0.5 shrink-0" />
          <span>
            Greetings, names, venue, address, the payment deadline and the contact number come
            from the event itself. Edit those from the reminder screen, where you can preview the
            finished message.
          </span>
        </p>
      </div>
    </AppBottomSheet>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const transition = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
        checked ? 'border-brand/30 bg-brand-soft' : 'border-gray-200 bg-white'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-gray-900">{label}</span>
        <span className="mt-0.5 block text-[12px] leading-relaxed text-gray-500">{description}</span>
      </span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? 'bg-brand' : 'bg-gray-200'}`}>
        <motion.span
          layout
          transition={transition}
          className="absolute top-0.5 size-5 rounded-full bg-white shadow-sm"
          style={{ left: checked ? 18 : 2 }}
        />
      </span>
    </button>
  );
}
