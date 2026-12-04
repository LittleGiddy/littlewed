'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, User, Phone, Hash, UserCheck, Coins, CheckCircle, XCircle,
  AlertCircle, Info, RotateCw, Users, UserPlus
} from 'lucide-react';
import toast from 'react-hot-toast';
import { GUEST_TITLES } from '@/lib/guestTypes';
import {
  AppButton,
  AppCard,
  AppChip,
  AppField,
  AppInput,
  AppPageHeader,
  AppSelect,
  buttonClasses,
  fieldClasses,
} from '@/components/ui';

const CARD_CHOICES = [
  { value: 'SINGLE', label: 'Single (1 person)' },
  { value: 'DOUBLE_SHARED', label: 'Double (2 people, shared card)' },
  { value: 'DOUBLE_SINGLE', label: 'Double (1 guest, card scanned twice)' },
  { value: 'FAMILIA', label: 'Familia (group card)' },
  { value: 'WAKWE', label: 'Wakwe (group card)' },
  { value: 'GROUP', label: 'Group (N people, one card)' },
];
const GROUP_TYPES = new Set(['FAMILIA', 'WAKWE', 'GROUP']);

export default function AddGuestPage() {
  const { eventId } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkingWhatsApp, setCheckingWhatsApp] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<{ hasWhatsApp: boolean; waId?: string; status?: string } | null>(null);
  const [form, setForm] = useState({
    title: '',
    name: '',
    phone: '',
    cardNumber: '',
    email: '',
    guestType: 'SINGLE',
    guestCount: 2,
  });
  const [guest2, setGuest2] = useState({
    title: '',
    name: '',
    phone: '',
    email: '',
  });
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);

  const isSharedDouble = form.guestType === 'DOUBLE_SHARED';
  const isSingleDouble = form.guestType === 'DOUBLE_SINGLE';
  const baseGuestType = isSharedDouble || isSingleDouble ? 'DOUBLE' : form.guestType;
  const isGroupType = GROUP_TYPES.has(form.guestType);

  // Auto-generate card number on load
  useEffect(() => {
    generateCardNumber();
  }, []);

  async function generateCardNumber() {
    setIsGeneratingCard(true);
    try {
      const res = await fetch('/api/guests/next-card-number', { 
        method: 'GET',
        credentials: 'include' 
      });
      const data = await res.json();
      if (res.ok && data.cardNumber) {
        setForm(prev => ({ ...prev, cardNumber: data.cardNumber }));
      } else {
        // Fallback: generate a random 5-digit number
        const rand = Math.floor(10000 + Math.random() * 90000).toString();
        setForm(prev => ({ ...prev, cardNumber: rand }));
      }
    } catch {
      const rand = Math.floor(10000 + Math.random() * 90000).toString();
      setForm(prev => ({ ...prev, cardNumber: rand }));
    } finally {
      setIsGeneratingCard(false);
    }
  }

  // ─── Check WhatsApp Number via NexSMS ────────────────────────────────
  const checkWhatsApp = async () => {
    if (!form.phone) {
      toast.error('Please enter a phone number first');
      return;
    }
    setCheckingWhatsApp(true);
    setWhatsappStatus(null);
    try {
      const res = await fetch('/api/whatsapp/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: form.phone }),
        credentials: 'include',
      });
      const data = await res.json();

      if (res.ok) {
        setWhatsappStatus(data);
        if (data.hasWhatsApp) {
          toast.success('Number has WhatsApp!', {
            icon: <CheckCircle size={18} className="text-success" />,
            duration: 3000,
          });
        } else {
          toast('Number does not have WhatsApp (SMS will be used)', {
            icon: <Info size={18} className="text-warn" />,
            duration: 4000,
          });
        }
      } else {
        toast.error(data.error || 'Failed to check WhatsApp', {
          icon: <AlertCircle size={18} className="text-danger" />,
        });
      }
    } catch {
      toast.error('Failed to check WhatsApp', {
        icon: <AlertCircle size={18} className="text-danger" />,
      });
    } finally {
      setCheckingWhatsApp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!form.name.trim() || !form.phone.trim()) {
      setError('Name and phone are required');
      setLoading(false);
      return;
    }

    if (isSharedDouble && (!guest2.name.trim() || !guest2.phone.trim())) {
      setError('Enter the second guest name and phone number, or choose "Double (1 guest, card scanned twice)"');
      setLoading(false);
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        title: form.title,
        name: form.name.trim(),
        phone: form.phone.trim(),
        cardNumber: form.cardNumber.trim() || undefined,
        email: form.email.trim() || undefined,
        eventId,
        guestType: baseGuestType,
        guestCount: isGroupType ? form.guestCount : undefined,
      };

      if (isSharedDouble) {
        payload.guest2 = {
          title: guest2.title,
          name: guest2.name.trim(),
          phone: guest2.phone.trim(),
          email: guest2.email.trim() || undefined,
        };
      }

      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',
      });

      const data = await res.json();
      if (res.ok) {
        const channel = data.routingChannel === 'whatsapp' ? 'WhatsApp' : 'SMS';
        const nameWith = (title: string, name: string) => (title ? `${title} ${name}` : name);
        if (isSharedDouble && data.sharedGuest) {
          toast.success(`Shared double card added: ${nameWith(form.title, form.name)} & ${nameWith(guest2.title, guest2.name)} (${channel})`, {
            icon: <UserCheck size={18} className="text-success" />,
            duration: 5000,
          });
        } else {
          const guestTypeLabel = isGroupType
            ? `${form.guestType.charAt(0) + form.guestType.slice(1).toLowerCase()} ${form.guestCount || ''}`
            : isSharedDouble
              ? 'Double (shared card)'
              : isSingleDouble
                ? 'Double (scanned twice)'
                : 'Single';
          toast.success(`Guest "${nameWith(form.title, form.name)}" added (${guestTypeLabel}, ${channel})`, {
            icon: <UserCheck size={18} className="text-success" />,
          });
        }
        router.push(`/client/events/${eventId}`);
      } else {
        setError(data.error || 'Failed to add guest');
        if (data.needsCredits) {
          toast.custom(
            (t) => (
              <div
                className={`${t.visible ? 'animate-enter' : 'animate-leave'
                  } max-w-md w-full bg-white shadow-lg rounded-card pointer-events-auto overflow-hidden border border-warn-border`}
              >
                <div className="p-4 bg-warn-soft border-b border-warn-border">
                  <h3 className="font-semibold text-amber-800 flex items-center gap-2 text-sm">
                    <Coins size={18} />
                    No credits left
                  </h3>
                </div>
                <div className="p-4">
                  <p className="text-sm text-gray-600 mb-4">
                    {data.error || 'You have no credits remaining. Request more from the admin to keep adding guests.'}
                  </p>
                  <div className="flex gap-3">
                    <Link
                      href="/client/billing"
                      onClick={() => toast.dismiss(t.id)}
                      className="flex-1 bg-brandbg text-white px-4 py-2.5 rounded-tap text-center text-sm font-semibold hover:bg-brand-deepbg transition"
                    >
                      Request Credits
                    </Link>
                    <button
                      onClick={() => toast.dismiss(t.id)}
                      className="flex-1 bg-gray-100 text-gray-700 px-4 py-2.5 rounded-tap text-sm font-semibold hover:bg-gray-200 transition"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ),
            { duration: 8000 }
          );
        } else {
          toast.error(data.error || 'Failed to add guest', {
            icon: <AlertCircle size={18} className="text-danger" />,
          });
        }
      }
    } catch {
      setError('Network error');
      toast.error('Network error. Please try again.', {
        icon: <AlertCircle size={18} className="text-danger" />,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <style jsx global>{`
        .add-guest-form input,
        .add-guest-form select,
        .add-guest-form textarea {
          font-size: 16px;
        }
      `}</style>

      <Link
        href={`/client/events/${eventId}`}
        className="mb-3 -ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[13px] font-semibold text-gray-500 transition-colors hover:text-brand"
      >
        <ArrowLeft size={16} />
        Back to event
      </Link>

      <AppPageHeader
        compact
        className="mb-5"
        eyebrow="Guests"
        title="Add Guest"
        description="Add a guest, or a plus-one so both share the same card."
        actions={
          <Link
            href={`/client/events/${eventId}`}
            className={`${buttonClasses({ variant: 'outline' })} no-underline`}
          >
            Cancel
          </Link>
        }
      />

      <AppCard padded={false} className="add-guest-form">
        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-6">
            <AppSelect
              label={
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck size={14} />
                  Title
                </span>
              }
              value={form.title}
              onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
            >
              <option value="">No title (NULL)</option>
              {GUEST_TITLES.map(title => (
                <option key={title} value={title}>{title}</option>
              ))}
            </AppSelect>

            <AppField
              label={
                <span className="inline-flex items-center gap-1.5">
                  <User size={14} />
                  Full Name
                </span>
              }
              required
            >
              {(field) => (
                <input
                  {...field}
                  type="text"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  className={fieldClasses}
                  placeholder="e.g., John Doe"
                  required
                />
              )}
            </AppField>

            <AppField
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={14} />
                  Phone Number
                </span>
              }
              hint="Include country code with + (e.g., +255...)."
              required
            >
              {(field) => (
                <div className="space-y-1.5">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      {...field}
                      type="tel"
                      value={form.phone}
                      onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))}
                      className={`${fieldClasses} flex-1 tabular-nums`}
                      placeholder="+255712345678"
                      required
                    />
                    <AppButton
                      type="button"
                      variant="secondary"
                      onClick={checkWhatsApp}
                      loading={checkingWhatsApp}
                      loadingText="Checking…"
                      icon={<Phone size={16} />}
                      className="shrink-0"
                    >
                      Check WA
                    </AppButton>
                  </div>
                  {whatsappStatus && (
                    <p className={`flex items-center gap-1.5 text-xs ${whatsappStatus.hasWhatsApp ? 'text-success' : 'text-warn'}`}>
                      {whatsappStatus.hasWhatsApp ? (
                        <><CheckCircle size={12} /> WhatsApp number detected {whatsappStatus.waId && `(ID: ${whatsappStatus.waId})`}</>
                      ) : (
                        <><XCircle size={12} /> SMS will be used (no WhatsApp detected)</>
                      )}
                    </p>
                  )}
                </div>
              )}
            </AppField>

            <AppSelect
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Users size={14} />
                  Guest Type
                </span>
              }
              value={form.guestType}
              onChange={e => setForm(prev => ({ ...prev, guestType: e.target.value }))}
              hint={
                isGroupType ? (
                  <>Choose Group for a normal group card — one card can be scanned up to the number of people set below.</>
                ) : isSharedDouble ? (
                  <>Two guests share one card number — both phone numbers receive the invitation card (2 credits).</>
                ) : isSingleDouble ? (
                  <>One guest, one phone number — the card can be scanned twice for the guest and their companion (1 credit).</>
                ) : (
                  <>A single guest receives one invitation card and the QR is scanned once.</>
                )
              }
            >
              {CARD_CHOICES.map(choice => (
                <option key={choice.value} value={choice.value}>{choice.label}</option>
              ))}
            </AppSelect>

            {isGroupType && (
              <AppInput
                label={
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={14} />
                    Number of People
                  </span>
                }
                hint={
                  <>
                    The card can be scanned up to{' '}
                    <span className="tabular-nums font-semibold text-gray-500">{form.guestCount}</span>{' '}
                    times (1 credit).
                  </>
                }
                type="number"
                min={2}
                value={form.guestCount}
                onChange={e => setForm(prev => ({ ...prev, guestCount: Math.max(2, Number(e.target.value) || 2) }))}
              />
            )}

          {isSharedDouble && (
            <div className="space-y-3 rounded-card border border-warn-border bg-warn-soft/60 p-4 sm:space-y-4">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-warn">
                  <UserPlus size={13} /> Second Guest (shared card)
                </p>
                <p className="mt-1 text-[11px] leading-snug text-warn">
                  This creates a 2-person double card. Both guests share one card number and receive one invitation card (2 credits).
                </p>
              </div>

              <AppSelect
                label="Title"
                value={guest2.title}
                onChange={e => setGuest2(prev => ({ ...prev, title: e.target.value }))}
              >
                <option value="">No title (NULL)</option>
                {GUEST_TITLES.map(t => <option key={t} value={t}>{t}</option>)}
              </AppSelect>

              <AppField label="Full Name" required>
                {(field) => (
                  <input
                    {...field}
                    type="text"
                    value={guest2.name}
                    onChange={e => setGuest2(prev => ({ ...prev, name: e.target.value }))}
                    className={fieldClasses}
                    placeholder="e.g., Jane Doe"
                  />
                )}
              </AppField>

              <AppField label="Phone Number" required>
                {(field) => (
                  <input
                    {...field}
                    type="tel"
                    value={guest2.phone}
                    onChange={e => setGuest2(prev => ({ ...prev, phone: e.target.value }))}
                    className={`${fieldClasses} tabular-nums`}
                    placeholder="+255712345678"
                  />
                )}
              </AppField>

              <AppInput
                label="Email (optional)"
                type="email"
                value={guest2.email}
                onChange={e => setGuest2(prev => ({ ...prev, email: e.target.value }))}
                placeholder="guest2@example.com"
              />
            </div>
          )}

          <AppField
            label={
              <span className="inline-flex items-center gap-1.5">
                <Hash size={14} />
                Card Number
              </span>
            }
            hint="Auto-generated 5-digit number. You can customize it."
          >
            {(field) => (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  {...field}
                  type="text"
                  value={form.cardNumber}
                  onChange={e => setForm(prev => ({ ...prev, cardNumber: e.target.value }))}
                  className={`${fieldClasses} flex-1 tabular-nums`}
                  placeholder="e.g., 00001"
                />
                <AppButton
                  type="button"
                  variant="secondary"
                  onClick={generateCardNumber}
                  loading={isGeneratingCard}
                  loadingText="Generating…"
                  icon={<RotateCw size={16} />}
                  className="shrink-0"
                >
                  Auto
                </AppButton>
              </div>
            )}
          </AppField>

          <AppInput
            label="Email (optional)"
            type="email"
            value={form.email}
            onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
            placeholder="guest@example.com"
          />

          {error && (
            <div className="flex items-center gap-2 rounded-card border border-danger-border bg-danger-soft px-4 py-3 text-xs text-danger sm:text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span className="break-words">{error}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:gap-3">
            <Link
              href={`/client/events/${eventId}`}
              className={`${buttonClasses({ variant: 'outline', size: 'lg', className: 'sm:flex-1' })} no-underline`}
            >
              Cancel
            </Link>
            <AppButton
              type="submit"
              size="lg"
              loading={loading}
              loadingText="Adding…"
              icon={<UserCheck size={18} />}
              className="sm:flex-1"
            >
              Add Guest
            </AppButton>
          </div>
        </form>
      </AppCard>

      <p className="mt-4 px-2 text-center text-xs text-gray-400">
        Guest will receive their invitation card via their preferred channel (WhatsApp or SMS).
      </p>
    </div>
  );
}