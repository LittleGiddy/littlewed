'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Send, Loader2, CheckSquare, Square, X,
  MessageCircle, Phone, Info, Gift,
  AlertCircle, CheckCircle, MessageSquare,
  FileText, Hash, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import { isContributionSettled } from '@/lib/contributions';
import { useMessageDrafts } from '@/lib/messageDrafts';
import { AppButton, AppCard } from '@/components/ui';

interface Guest {
  id: string;
  name: string;
  phone: string;
  reminderCount: number;
  routingChannel: string;
  contribution?: {
    status: string;
    amountPaid: number;
    amountExpected: number | null;
  } | null;
}

interface Event {
  id: string;
  name: string;
  manualReminderSent?: boolean;
  contributionsEnabled?: boolean;
}

/** Who received the most recent reminder, and how many of them have since paid. */
interface LastReminderBatch {
  sentAt: string;
  total: number;
  settledCount: number;
}

export default function ReminderMessagePage({ params }: { params: Promise<{ eventId: string }> }) {
  const router = useRouter();
  const [eventId, setEventId] = useState<string | null>(null);
  const [event, setEvent] = useState<Event | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [lastReminderBatch, setLastReminderBatch] = useState<LastReminderBatch | null>(null);
  const [selectedGuests, setSelectedGuests] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [credits, setCredits] = useState<number | null>(null);
  const [bypassPayment, setBypassPayment] = useState(false);

  // The typed reminder is kept on the account (Event -> tenant), so the wording
  // follows the tenant to any device instead of living in this browser only.
  const { drafts, ready: draftsReady, saveStatus, set } = useMessageDrafts(eventId ?? undefined);

  // The typed reminder is read straight from the account copy. An emptied box
  // clears the stored draft so a later visit starts clean.
  const message = drafts.kumbushaMessage ?? '';
  const setMessage = (value: string) => set('kumbushaMessage', value.trim() ? value : null);

  const fetchEvent = async (id: string) => {
    try {
      const res = await fetch(`/api/events/${id}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to load event');
      const data = await res.json();
      setEvent(data.event);
      setGuests(data.guests || []);
      setLastReminderBatch(data.lastReminderBatch ?? null);
      setBypassPayment(!!data.bypassPayment);
    } catch {
      toast.error('Could not load event data');
    } finally {
      setLoading(false);
    }
  };

  const fetchCredits = async () => {
    try {
      const res = await fetch('/api/tenant/billing', { credentials: 'include' });
      const data = await res.json();
      setCredits(data.tenant?.credits ?? 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    params.then(({ eventId }) => {
      setEventId(eventId);
      fetchEvent(eventId);
      fetchCredits();
    });
  }, [params]);

  // Guests who have finished contributing are removed from the picker. The API
  // enforces the same rule, so offering them would only invite a mistake.
  const settledGuests = event?.contributionsEnabled
    ? guests.filter((g) => isContributionSettled(g.contribution))
    : [];
  const remindableGuests = event?.contributionsEnabled
    ? guests.filter((g) => !isContributionSettled(g.contribution))
    : guests;

  // How many of the guests chased in the most recent reminder have since
  // finished contributing. These are the people this send leaves out.
  const batchSettled = lastReminderBatch?.settledCount ?? 0;

  const toggleSelectAll = () => {
    if (selectedGuests.size === remindableGuests.length) {
      setSelectedGuests(new Set());
    } else {
      setSelectedGuests(new Set(remindableGuests.map(g => g.id)));
    }
  };

  const toggleSelectGuest = (id: string) => {
    const newSet = new Set(selectedGuests);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedGuests(newSet);
  };

  const selectedCount = selectedGuests.size;
  // Once-per-event lock: non-bypassed tenants can use the manual reminder once.
  const alreadyUsed = !bypassPayment && !!event?.manualReminderSent;
  // Cost: first 2 reminders free, then 50 TZS each
  const totalCost = remindableGuests
    .filter(g => selectedGuests.has(g.id))
    .reduce((sum, g) => sum + (g.reminderCount < 2 ? 0 : 50), 0);

  const sendReminders = async () => {
    if (alreadyUsed) {
      toast.error('Reminder messages have already been sent for this event.');
      return;
    }
    if (selectedCount === 0) {
      toast.error('Please select at least one guest.');
      return;
    }
    if (!message.trim()) {
      toast.error('Please enter a message.');
      return;
    }
    if (totalCost > 0 && credits !== null && credits < totalCost) {
      toast.error(`Insufficient credits. Need ${totalCost} TZS, you have ${credits} TZS.`);
      return;
    }
    const costText = totalCost === 0 ? 'Free' : `${totalCost} TZS`;
    const omittedLine =
      batchSettled > 0
        ? ` ${batchSettled} guest${batchSettled > 1 ? 's' : ''} from your last reminder completed their contribution and will be omitted automatically.`
        : '';
    const ok = await confirmToast({ title: `Send reminder to ${selectedCount} guest${selectedCount > 1 ? 's' : ''}?`, message: `Cost: ${costText}.${omittedLine}`, confirmText: 'Send' });
    if (!ok) return;

    setSending(true);
    try {
      const res = await fetch(`/api/events/${eventId}/send-reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestIds: Array.from(selectedGuests),
          message,
        }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        if (data.successCount === selectedCount) {
          toast.success(`Reminder sent to ${data.successCount} guest${data.successCount > 1 ? 's' : ''}.`);
        } else {
          toast.success(`Reminder sent to ${data.successCount}/${selectedCount} guest${selectedCount > 1 ? 's' : ''}.`);
          if (data.errors && data.errors.length > 0) {
            console.error('Reminder errors:', data.errors);
            toast.error('Some messages did not send. Please try again or contact support.');
          }
        }
        if (batchSettled > 0) {
          toast(
            `${batchSettled} guest${batchSettled > 1 ? 's' : ''} from your last reminder ${batchSettled > 1 ? 'were' : 'was'} omitted - contributions already completed.`
          );
        }
        router.push(`/client/events/${eventId}`);
      } else {
        console.error('Reminder API error:', data.error);
        toast.error(data.error || 'Failed to send reminders. Please try again.');
      }
    } catch (error) {
      console.error('Network error:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (loading || !draftsReady) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-brand" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <AppCard>
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-700 font-medium">Event not found.</p>
          <Link href="/client/dashboard" className="text-brand font-semibold underline mt-2 inline-block">
            Go back
          </Link>
        </AppCard>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href={`/client/events/${eventId}`}
          className="inline-flex items-center justify-center w-10 h-10 rounded-tap text-gray-500 hover:text-brand hover:bg-brand-soft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          aria-label="Back to event"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1">Reminders</p>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
            Kumbusha Michango
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{event.name}</p>
        </div>
      </div>

      {alreadyUsed ? (
        <div className="bg-warn-soft border border-warn-border rounded-tap p-4 mb-6 flex items-start gap-3">
          <AlertCircle size={20} className="text-warn flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-800">Reminder already sent</p>
            <p className="text-sm text-warn mt-0.5">
              Reminder messages can only be sent once per event. This event has already used its
              reminder. If you need to reach guests again, please contact support.
            </p>
          </div>
        </div>
      ) : bypassPayment ? (
        <div className="bg-success-soft border border-success-border rounded-tap p-4 mb-6 flex items-start gap-3">
          <CheckCircle size={20} className="text-success flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-green-800">Unlimited reminders</p>
            <p className="text-sm text-success mt-0.5">
              Your account is set to bypass usage limits, so you can send reminders as many times as
              you need.
            </p>
          </div>
        </div>
      ) : null}

      {event.contributionsEnabled && batchSettled > 0 ? (
        <div className="bg-success-soft border border-success-border rounded-tap p-4 mb-6 flex items-start gap-3">
          <ShieldCheck size={20} className="text-success flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-green-800">
              {batchSettled} guest{batchSettled > 1 ? 's' : ''} from your last reminder completed their contributions
            </p>
            <p className="text-sm text-success mt-0.5">
              They will be automatically omitted, so nobody who has paid in full is reminded again.
            </p>
          </div>
        </div>
      ) : event.contributionsEnabled && settledGuests.length > 0 ? (
        <div className="bg-success-soft border border-success-border rounded-tap p-4 mb-6 flex items-start gap-3">
          <ShieldCheck size={20} className="text-success flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-green-800">
              {settledGuests.length} guest{settledGuests.length > 1 ? 's have' : ' has'} already completed their contributions
            </p>
            <p className="text-sm text-success mt-0.5">
              They will be automatically omitted, so nobody who has paid in full is reminded again.
            </p>
          </div>
        </div>
      ) : null}

      <AppCard padded={false} className="overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleSelectAll}
                disabled={alreadyUsed}
                className="text-sm text-gray-600 hover:text-brand flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {selectedGuests.size === remindableGuests.length ? <CheckSquare size={16} /> : <Square size={16} />}
                {selectedGuests.size === remindableGuests.length ? 'Deselect All' : 'Select All'}
              </button>
              <span className="text-sm text-gray-500">
                {selectedCount} selected Â· {remindableGuests.length} total
              </span>
            </div>
            <div className="text-sm">
              <span className="font-medium">
                Cost: {totalCost === 0 ? 'Free' : `${totalCost} TZS`}
                <span className="text-xs text-gray-400 block">
                  <Info size={10} className="inline mr-0.5" />
                  First 2 reminders per guest are free
                </span>
              </span>
              {credits !== null && (
                <span className="text-gray-400 ml-2">(Available: {credits} TZS)</span>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
            <MessageSquare size={12} />
            Reminders are sent via SMS to all selected guests with a phone number.
          </p>
        </div>

        <div className="p-5">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1.5">
              <FileText size={15} />
              SMS Message
              <span className="text-gray-400 text-xs font-normal ml-1">
                (use {'{name}'} for guest name)
              </span>
            </label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 border border-gray-200 rounded-tap text-sm text-gray-900 placeholder:text-gray-300 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 resize-none transition-all duration-150 ease-soft"
              placeholder="e.g. Habari {name}, tunakumbusha kuhusu michango yako kwa {event}. Asante."
            />
            <p className="mt-1 text-[10px] text-gray-400">
              {saveStatus === 'saving'
                ? 'Saving to your accountâ€¦'
                : saveStatus === 'error'
                  ? 'Offline â€” the draft will retry automatically'
                  : 'Saved to your account'}
            </p>
          </div>

          <div className="max-h-80 overflow-y-auto border border-gray-200 rounded-tap divide-y divide-gray-100">
            {remindableGuests.map((guest) => {
              const isWhatsApp = guest.routingChannel === 'whatsapp';
              return (
                <div
                  key={guest.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition"
                >
                  <input
                    type="checkbox"
                    checked={selectedGuests.has(guest.id)}
                    onChange={() => toggleSelectGuest(guest.id)}
                    disabled={alreadyUsed}
                    className="w-4 h-4 rounded border-gray-300 text-brand focus:ring-brand/20 disabled:opacity-40"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-800">{guest.name}</p>
                      {isWhatsApp ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-brand bg-[rgba(13,75,75,0.07)] px-2 py-0.5 rounded-full">
                          <MessageCircle size={10} /> WhatsApp
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
                          <Phone size={10} /> SMS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">{guest.phone}</p>
                  </div>
                  <div className="text-xs text-gray-400">
                    {guest.reminderCount < 2 ? (
                      <span className="text-brand flex items-center gap-0.5">
                        <Gift size={10} /> Free
                      </span>
                    ) : (
                      <span>50 TZS</span>
                    )}
                    <span className="ml-2 bg-gray-100 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                      <Hash size={9} />
                      {guest.reminderCount} sent
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              onClick={sendReminders}
              disabled={sending || alreadyUsed || selectedCount === 0 || !message.trim() || (totalCost > 0 && credits !== null && credits < totalCost)}
              className="flex-1 bg-brand text-white min-h-[44px] py-2.5 rounded-tap font-semibold shadow-brand-sm hover:bg-brand-800 transition-all duration-150 ease-soft disabled:opacity-45 flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send size={18} />}
              {sending ? 'Sending...' : `Send Reminder${selectedCount > 1 ? 's' : ''}`}
            </button>
            <button
              onClick={() => router.push(`/client/events/${eventId}`)}
              className="px-6 border border-gray-200 bg-white text-gray-700 rounded-tap min-h-[44px] py-2.5 font-semibold hover:border-brand/30 hover:text-brand hover:bg-gray-50 transition-all duration-150 ease-soft flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <X size={16} />
              Cancel
            </button>
          </div>
        </div>
      </AppCard>
    </div>
  );
}


