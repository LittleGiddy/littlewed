'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Coins, Clock, Send, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import RequestCreditsModal from '@/app/components/RequestCreditsModal';
import {
  AppPageHeader,
  AppCard,
  AppButton,
  AppField,
  fieldClasses,
  buttonClasses,
} from '@/components/ui';

export default function NewEventPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    date: '',
    venue: '',
    address: '',
    guestCount: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [credits, setCredits] = useState<number | null>(null);
  const [hasPending, setHasPending] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requiredCredits, setRequiredCredits] = useState(0);

  const guestCount = parseInt(form.guestCount, 10) || 0;
  const commissionPerGuest = 500;
  const totalCommission = guestCount * commissionPerGuest;

  const fetchCredits = () => {
    Promise.all([
      fetch('/api/tenant/billing', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/credits/pending', { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(([billing, pending]) => {
        setCredits(billing.tenant?.credits ?? 0);
        setHasPending(!!pending.pending);
      })
      .catch(() => console.error('Failed to fetch credits'));
  };

  useEffect(() => { fetchCredits(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const localDate = new Date(form.date);
    if (isNaN(localDate.getTime())) {
      setError('Please select a valid date and time.');
      setLoading(false);
      return;
    }
    const offsetMinutes = localDate.getTimezoneOffset();
    const sign = offsetMinutes <= 0 ? '+' : '-';
    const absOffset = Math.abs(offsetMinutes);
    const offsetH = String(Math.floor(absOffset / 60)).padStart(2, '0');
    const offsetM = String(absOffset % 60).padStart(2, '0');
    const utcDateString = `${form.date}:00${sign}${offsetH}:${offsetM}`;

    const parsedGuestCount = parseInt(form.guestCount, 10);
    if (!parsedGuestCount || parsedGuestCount < 1) {
      setError('Please enter a valid number of guests (minimum 1).');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/events/create-with-credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: form.name,
          date: utcDateString,
          venue: form.venue,
          address: form.address,
          guestCount: parsedGuestCount,
        }),
      });
      const data = await res.json();

      if (res.ok && data.eventId) {
        toast.success(`Event created using ${data.creditsUsed || parsedGuestCount} credits`);
        router.push(`/client/events/${data.eventId}`);
        return;
      }

      if (res.status === 400 && data.error === 'Insufficient credits') {
        setRequiredCredits(data.required || parsedGuestCount);
        setShowRequestModal(true);
        setLoading(false);
        return;
      }

      setError(data.error || 'Failed to create event');
      setLoading(false);
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href="/client/events"
        className={`${buttonClasses({ variant: 'ghost', size: 'sm', className: 'no-underline mb-4' })}`}
      >
        <ArrowLeft size={14} /> Back to Events
      </Link>

      <AppPageHeader
        className="mb-5"
        eyebrow="Create"
        title="New Event"
        description="Set up your event details. Credits are used 1-per-guest when you add or import guests."
      />

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-sm font-semibold text-danger animate-enter">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      <AppCard tone="tinted" padded={false} className="mb-4 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-tap bg-white text-brand shadow-elev-1">
              <Coins size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">
                Available credits
              </p>
              <p className="mt-0.5 text-lg font-black leading-none text-gray-900 tabular-nums">
                {credits !== null ? credits.toLocaleString() : 'Loading…'}
              </p>
            </div>
          </div>
          <AppButton
            size="sm"
            variant="secondary"
            icon={<Send size={13} />}
            onClick={() => setShowRequestModal(true)}
          >
            Request
          </AppButton>
        </div>
      </AppCard>

      {hasPending && (
        <div className="mb-4 flex items-center gap-2 rounded-tap border border-warn-border bg-warn-soft px-3.5 py-2.5 text-xs font-semibold text-warn">
          <Clock size={14} className="shrink-0" />
          <span className="min-w-0">You have a pending credit request under review.</span>
        </div>
      )}

      <AppCard className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <AppField label="Event Name" required className="sm:col-span-2">
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  type="text"
                  required
                  className={fieldClasses}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              )}
            </AppField>

            <AppField label="Date & Time" required>
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  type="datetime-local"
                  required
                  className={fieldClasses}
                  value={form.date}
                  min={new Date().toISOString().slice(0, 16)}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              )}
            </AppField>

            <AppField label="Venue Name" required>
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  type="text"
                  required
                  className={fieldClasses}
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                />
              )}
            </AppField>

            <AppField label="Address" required className="sm:col-span-2">
              {(fieldProps) => (
                <textarea
                  {...fieldProps}
                  required
                  rows={3}
                  className={`${fieldClasses} resize-none`}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              )}
            </AppField>

            <AppField
              label="Number of Guests"
              required
              hint="You can add more guests later during event setup"
              className="sm:col-span-2"
            >
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  type="number"
                  required
                  min="1"
                  inputMode="numeric"
                  className={`${fieldClasses} tabular-nums`}
                  value={form.guestCount}
                  onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                  placeholder="e.g., 100"
                />
              )}
            </AppField>
          </div>

          {form.guestCount && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-tap border border-gray-200/80 bg-surface-2 px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">
                  <Users size={12} /> Guests
                </p>
                <p className="mt-1 font-display text-xl font-black leading-none text-gray-900 tabular-nums">
                  {guestCount}
                </p>
              </div>
              <div className="rounded-tap border border-gray-200/80 bg-surface-2 px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">
                  Rate
                </p>
                <p className="mt-1 font-display text-xl font-black leading-none text-gray-900 tabular-nums">
                  {commissionPerGuest.toLocaleString()}
                  <span className="ml-1 text-[11px] font-bold text-gray-400">TZS</span>
                </p>
              </div>
            </div>
          )}

          {form.guestCount && (
            <div className="rounded-card border border-brand/20 bg-brand-soft p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
                Estimated total
              </p>
              <p className="mt-1.5 font-display text-2xl font-black leading-none text-brand tabular-nums break-words sm:text-3xl">
                {totalCommission.toLocaleString()}
                <span className="ml-1.5 text-sm font-bold">TZS</span>
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-gray-500">
                Estimated cost for your planned guests. Credits are used 1-per-guest as you add or
                import them.
              </p>
            </div>
          )}

          <AppButton
            type="submit"
            size="lg"
            fullWidth
            loading={loading}
            loadingText="Creating…"
            icon={<Coins size={16} />}
            disabled={guestCount === 0}
          >
            Create Event
          </AppButton>
        </form>
      </AppCard>

      <RequestCreditsModal
        isOpen={showRequestModal}
        onClose={() => {
          setShowRequestModal(false);
          fetchCredits();
        }}
        onRequestSent={() => fetchCredits()}
        hasPending={hasPending}
      />
    </div>
  );
}
