'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Phone, MessageCircle, Check } from 'lucide-react';
import { guestTypeLabel } from '@/lib/guestTypes';
import AppChip from '@/components/ui/AppChip';
import { AppCard } from '@/components/ui';

// ─── Types ────────────────────────────────────────────────────────────────

export interface SendGuest {
  id: string;
  name: string;
  title?: string | null;
  phone: string | null;
  routingChannel: string;
  guestType?: string | null;
  guestCount?: number | null;
  cardNumber?: string | null;
  passCode?: string | null;
  invitationCard?: string | null;
  invitationSentAt?: string | null;
  smsSentAt?: string | null;
  whatsappSentAt?: string | null;
  lastSendStatus?: string | null;
  lastSendError?: string | null;
  checkedIn?: boolean;
}

export interface SendResult {
  guestId: string;
  name: string;
  success: boolean;
  skipped?: boolean;
  reason?: string;
  error?: string;
  channel?: string;
  /** Channel that was asked for - differs from `channel` after an SMS fallback. */
  requestedChannel?: string;
  /** Why the WhatsApp send failed when the invitation fell back to SMS. */
  whatsappError?: string;
}

// ─── SMS: exactly 3 per-guest variables (Guest Name, Card No, Card Type) ─

export const SMS_VARIABLES = [
  { key: '{guestName}', label: 'Guest Name', example: 'Mr John Doe' },
  { key: '{cardNumber}', label: 'Card Number', example: '00123' },
  { key: '{cardType}', label: 'Card Type', example: 'Single / Double / Familia 10 / Wakwe 20' },
] as const;

export const DEFAULT_SMS_TEMPLATE = `Habari {guestName},

Karibu! Hii ni kadi yako ya mwaliko.

Card No: {cardNumber}
Aina: {cardType}

Tafadhali onyesha kadi hii wakati wa kuingia.
Ahsante!`;

// ─── WhatsApp-only approved templates ──────────────────────────────────────

export const INVITE_TEMPLATES: Record<
  string,
  { displayName: string; whatsappName: string; hasContact: boolean; hasEventType: boolean; hasContact2?: boolean; hasMoreInfoButton?: boolean; hasArea?: boolean; hasHostFamily?: boolean; hasQuickReply?: boolean; hasComposeFields?: boolean }
> = {
  mwalikoforth: { displayName: 'Template 1', whatsappName: 'MwalikoForth', hasContact: true, hasEventType: true },
  mwaliko: { displayName: 'Template 2', whatsappName: 'Mwalikotemp', hasContact: false, hasEventType: false },
  mwalikosecond: { displayName: 'Template 3', whatsappName: 'Mwalikosecond', hasContact: true, hasEventType: false },
  mwalikoplus: { displayName: 'Template 4 (With More Info)', whatsappName: 'Mwaliko Sixth', hasContact: true, hasEventType: true, hasContact2: true, hasMoreInfoButton: true },
  sendofftemp: { displayName: 'Send-Off RSVP (Quick Reply)', whatsappName: 'SandOffTemp', hasContact: true, hasEventType: true, hasContact2: true, hasArea: true, hasQuickReply: true },
  sendofftempnew: { displayName: 'Send-Off RSVP New (Quick Reply)', whatsappName: 'SendOffTempNew', hasContact: true, hasEventType: true, hasContact2: true, hasQuickReply: true },
  // Fixed "Kadi ya Mualiko Ukumbini" body for the MdaKumbe TV Blue & White
  // night. Only {var1} (guest name) and {var2} (card number) change; there is
  // no URL button - the guest card image is the header.
  mdakumbe: { displayName: 'Kadi ya Mualiko Ukumbini', whatsappName: 'Event', hasContact: false, hasEventType: false, hasComposeFields: false },
};

// ─── Helpers ───────────────────────────────────────────────────────────────

export function getFullName(g: SendGuest): string {
  return g.title ? `${g.title} ${g.name}`.trim() : g.name;
}

export function cardTypeLabel(g: { guestType?: string | null; guestCount?: number | null }): string {
  return guestTypeLabel(g.guestType, g.guestCount);
}

export function buildSmsMessage(template: string, guest: SendGuest): string {
  const fullName = getFullName(guest);
  const cardNumber = guest.cardNumber || '';
  const cardType = cardTypeLabel(guest);
  const varsMap: Record<string, string> = {
    guestName: fullName,
    name: fullName,
    fullName,
    cardNumber,
    cardNo: cardNumber,
    guestType: cardType,
    cardType,
  };
  return template.replace(/\{([^}]+)\}/g, (match: string, key: string) => varsMap[key] ?? match);
}

export const SAMPLE_GUEST: SendGuest = {
  id: 'sample',
  name: 'Gideon Tegemeo',
  title: 'Mr',
  phone: '+255769999902',
  routingChannel: 'whatsapp',
  cardNumber: '12356',
  passCode: 'WED-8F92',
  guestType: 'SINGLE',
  invitationSentAt: null,
  smsSentAt: null,
  whatsappSentAt: null,
};

// ─── Data hook: event + guests + bypass flag ────────────────────────────────

export function useGuestData(eventId: string | string[] | undefined) {
  const id = Array.isArray(eventId) ? eventId[0] : eventId;
  const [event, setEvent] = useState<{
    id: string;
    name: string;
    date?: string;
    venue?: string;
    address?: string;
    hostFamily?: string;
    person1?: string;
    person2?: string;
    time?: string;
    testMode?: boolean;
  } | null>(null);
  const [guests, setGuests] = useState<SendGuest[]>([]);
  const [bypassPayment, setBypassPayment] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!id) return { event: null as typeof event, bypass: false, guests: [] as SendGuest[] };
    const [eventRes, guestsRes] = await Promise.all([
      fetch(`/api/events/${id}`, { credentials: 'include' }),
      fetch(`/api/events/${id}/guests`, { credentials: 'include' }),
    ]);
    const eventData = await eventRes.json();
    const eventObj = eventData.event || eventData;
    let guests: SendGuest[] = [];
    try {
      const guestsData = await guestsRes.json();
      if (Array.isArray(guestsData)) guests = guestsData;
    } catch {
      // ignore
    }
    return {
      event: eventObj && eventObj.id ? eventObj : null,
      bypass: !!eventData.bypassPayment || !!eventObj?.bypassPayment,
      guests,
    };
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let ignore = false;
    fetchData()
      .then(data => {
        if (ignore) return;
        setEvent(data.event);
        setBypassPayment(data.bypass);
        setGuests(data.guests);
        setLoading(false);
      })
      .catch(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id, fetchData]);

  const reload = useCallback(async () => {
    const data = await fetchData();
    setEvent(data.event);
    setBypassPayment(data.bypass);
    setGuests(data.guests);
    setLoading(false);
  }, [fetchData]);

  const smsPending = guests.filter(g => g.phone && !g.smsSentAt);
  const whatsappPending = guests.filter(g => g.phone && !g.whatsappSentAt);
  const smsSent = guests.filter(g => g.smsSentAt);
  const whatsappSent = guests.filter(g => g.whatsappSentAt);
  const missingCards = guests.filter(g => !g.passCode);

  return {
    eventId: id,
    event,
    guests,
    bypassPayment,
    loading,
    reload,
    smsPending,
    whatsappPending,
    smsSent,
    whatsappSent,
    missingCards,
  };
}

// ─── iOS-style step indicator ───────────────────────────────────────────────

export const FLOW_STEPS = [
  { label: 'Channel', short: '1' },
  { label: 'Message', short: '2' },
  { label: 'Guests', short: '3' },
];

export function FlowSteps({ current }: { current: number }) {
  return (
    <div className="mb-6 flex w-full items-center gap-1 rounded-2xl border border-gray-200/80 bg-white p-1.5 shadow-elev-1">
      {FLOW_STEPS.map((s, i) => {
        const stepNum = i + 1;
        const isDone = stepNum < current;
        const isActive = stepNum === current;
        return (
          <div key={s.label} className="flex min-w-0 flex-1 items-center gap-1">
            <div
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 transition-all duration-200 ease-soft ${
                isActive ? 'bg-brand text-white shadow-brand-sm' : isDone ? 'bg-brand-soft/60' : ''
              }`}
            >
              <span
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : isDone
                      ? 'bg-brand text-white'
                      : 'bg-gray-100 text-gray-400'
                }`}
              >
                {isDone ? <Check size={11} strokeWidth={3} /> : s.short}
              </span>
              <span
                className={`truncate text-[11px] font-semibold ${
                  isActive ? 'text-white' : isDone ? 'text-brand' : 'text-gray-400'
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < FLOW_STEPS.length - 1 && (
              <span className={`h-px w-2 shrink-0 ${isDone ? 'bg-brand/30' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Screen header with back button ─────────────────────────────────────────

export function FlowHeader({
  backUrl,
  title,
  subtitle,
}: {
  backUrl: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <Link
        href={backUrl}
        aria-label="Go back"
        className="mt-0.5 grid h-11 w-11 flex-shrink-0 place-items-center rounded-tap border border-gray-200 bg-white text-gray-600 shadow-elev-1 transition-all duration-150 ease-soft hover:border-brand/30 hover:bg-brand-soft/40 hover:text-brand active:scale-95"
      >
        <ArrowLeft size={18} />
      </Link>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-brand/70">Invitations</p>
        <h1 className="truncate font-display text-[24px] font-black leading-tight tracking-tight text-gray-900 sm:text-[28px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 truncate text-[13px] text-gray-500">{subtitle}</p>}
      </div>
    </div>
  );
}

// ─── Variable chip (tap to insert) ──────────────────────────────────────────

export function VariableChip({ variable, onInsert }: { variable: { key: string; label: string; example: string }; onInsert: () => void }) {
  return (
    <button
      type="button"
      onClick={onInsert}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-brand/15 bg-brand-soft/50 px-3 py-1.5 text-[11px] transition-all duration-150 ease-soft hover:border-brand/30 hover:bg-brand-soft active:scale-[0.98]"
      title={`${variable.label}: ${variable.example}`}
    >
      <code className="font-mono font-semibold text-brand">{variable.key}</code>
      <span className="text-[9px] font-bold text-brand/50">+</span>
    </button>
  );
}

// ─── Whitespace-friendly card (used for iOS-like grouping) ───────────────────

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-card border border-gray-200/80 shadow-elev-1 ${className}`}>
      {children}
    </div>
  );
}

// ─── Loading spinner ─────────────────────────────────────────────────────────

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft">
        <Loader2 size={24} className="animate-spin text-brand" />
      </div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
    </div>
  );
}

// ─── Channel badges ──────────────────────────────────────────────────────────

export function ChannelBadge({ channel }: { channel: string }) {
  if (channel === 'whatsapp') {
    return (
      <AppChip tone="whatsapp" icon={<MessageCircle size={11} />}>
        WhatsApp
      </AppChip>
    );
  }
  return (
    <AppChip tone="brand" icon={<Phone size={11} />}>
      SMS
    </AppChip>
  );
}

// ─── Friendly "what's happening" send progress ────────────────────────────────
// The batch endpoint throttles on purpose (groups of 5, short pauses) so the
// WhatsApp/SMS provider never rejects the account. This card animates realistic
// progress while the request runs, then the screen swaps it for exact totals.

const SEND_STATUSES: Record<'whatsapp' | 'sms', string[]> = {
  whatsapp: [
    'Contacting WhatsApp…',
    'Finding your guests on WhatsApp…',
    'Sending the card image…',
    'Delivering the invitation + Confirm button…',
    'Confirming delivery…',
    'Finishing up…',
  ],
  sms: [
    'Dialing the SMS gateway…',
    'Sending your messages…',
    'Delivering card details…',
    'Confirming delivery…',
    'Finishing up…',
  ],
};

export function useSendSimulation(total: number, channel: 'whatsapp' | 'sms') {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (total <= 0) return;
    const start = Date.now();
    // Roughly matches server throttling: ~1.1s per message + 2s pause every 5.
    const expectedMs = total * 1100 + Math.ceil(total / 5) * 2000;
    const id = setInterval(() => {
      setProgress(Math.min(0.95, (Date.now() - start) / expectedMs));
    }, 250);
    return () => clearInterval(id);
  }, [total]);

  const statuses = SEND_STATUSES[channel];
  const processed = Math.round(progress * total);
  const status = statuses[Math.min(Math.floor(progress * statuses.length), statuses.length - 1)];
  return { percent: Math.round(progress * 100), processed, status };
}

export function SendProgressCard({
  total,
  channel,
  note,
}: {
  total: number;
  channel: 'whatsapp' | 'sms';
  note?: string;
}) {
  const { percent, processed, status } = useSendSimulation(total, channel);
  const isWa = channel === 'whatsapp';
  const accent = isWa ? '#25D366' : '#0D4B4B';

  return (
    <div className={`rounded-card border p-4 shadow-elev-1 ${isWa ? 'border-whatsapp/20 bg-[#f3fbf6]' : 'border-brand/15 bg-brand-soft/50'}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm">
            <Loader2 size={14} className="animate-spin" style={{ color: accent }} />
          </span>
          Sending {total} {isWa ? 'WhatsApp' : 'SMS'} invitation{total === 1 ? '' : 's'}
        </span>
        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-gray-600 shadow-sm">
          ~{processed} of {total}
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/80 ring-1 ring-black/5">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${Math.max(3, percent)}%`, backgroundColor: accent }}
        />
      </div>
      <p className={`mt-2.5 text-xs font-semibold ${isWa ? 'text-success' : 'text-brand'}`}>
        {status} <span className="font-medium text-gray-400 tabular-nums">({percent}%)</span>
      </p>
      <p className="mt-1.5 text-[11px] leading-relaxed text-gray-500">
        {isWa
          ? 'Invitations go out in small groups with built-in pauses so WhatsApp never blocks your number. Please keep this screen open until it finishes.'
          : 'Invitations go out in small groups with short pauses so the SMS gateway never rejects you. Please keep this screen open until it finishes.'}
      </p>
      {note && <p className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-[11px] leading-relaxed text-gray-600">{note}</p>}
    </div>
  );
}

export function NeedCardsBanner({ count }: { count: number }) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-warn-border bg-warn-soft px-4 py-3.5">
      <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-warn/10 text-sm font-bold tabular-nums text-warn">
        {count}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900">Cards not generated yet</p>
        <p className="mt-0.5 text-xs leading-relaxed text-gray-600">
          {count} guest{count === 1 ? '' : 's'} need a pass-code card before their invitation can be sent. Missing
          cards are generated automatically when you send — make sure the card design is final first.
        </p>
      </div>
    </div>
  );
}