'use client';
import { useState, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { X, Coins, ChevronRight, Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { buttonClasses, fieldClasses } from '@/components/ui';

interface BuyCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCredits?: number;
  requiredCredits?: number;
  returnUrl?: string;
}

const CREDIT_COST = 500;

const PRESETS = [
  { credits: 10, label: '10 credits', badge: null, popular: false },
  { credits: 25, label: '25 credits', badge: 'Popular', popular: true },
  { credits: 50, label: '50 credits', badge: 'Best value', popular: false },
  { credits: 100, label: '100 credits', badge: null, popular: false },
];

const subscribeNoop = () => () => {};

export default function BuyCreditsModal({
  isOpen,
  onClose,
  currentCredits = 0,
  requiredCredits = 0,
}: BuyCreditsModalProps) {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [pickedCredits, setPickedCredits] = useState<number | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [customCredits, setCustomCredits] = useState('');
  const [loading, setLoading] = useState(false);

  const deficit = requiredCredits - currentCredits;
  const isDeficit = deficit > 0;
  const recommended = isDeficit
    ? (PRESETS.find((p) => p.credits >= deficit) ?? PRESETS[PRESETS.length - 1]).credits
    : 25;
  const selectedCredits = pickedCredits ?? recommended;

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const activeCredits = customMode
    ? Math.max(1, parseInt(customCredits || '0', 10) || 0)
    : selectedCredits;

  const totalTZS = activeCredits * CREDIT_COST;

  const handlePurchase = async () => {
    if (activeCredits < 1) { toast.error('Please select at least 1 credit'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/tenant/purchase-credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalTZS }),
        credentials: 'include',
      });
      const data = await res.json();

      if (res.ok && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        toast.error(data.error || 'Failed to initiate payment');
        setLoading(false);
      }
    } catch {
      toast.error('Network error');
      setLoading(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-5">
      <div
        className="absolute inset-0 bg-gray-900/45 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Purchase credits"
        className="relative w-full sm:max-w-[440px] bg-white rounded-t-sheet sm:rounded-sheet shadow-elev-3 border border-gray-200/70 overflow-hidden max-h-[92vh] flex flex-col animate-sheet-in"
      >
        <div className="h-1 bg-gradient-to-r from-brand to-coral shrink-0" />

        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-1">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] uppercase text-brand mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-coral" aria-hidden="true" />
              Credits
            </div>
            <h2 className="text-[22px] sm:text-2xl font-bold text-gray-900 leading-tight tracking-tight">
              Purchase <span className="text-coral">Credits</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 -mt-1 -mr-1 rounded-tap grid place-items-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 active:bg-gray-200/70 transition shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 sm:px-6 pb-5 overflow-y-auto min-h-0">
          <div className="mt-4 flex items-center gap-3 rounded-card border border-brand/10 bg-brand-50 px-4 py-3">
            <div className="w-9 h-9 rounded-tap bg-brand/10 text-brand grid place-items-center shrink-0">
              <Coins size={17} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] text-gray-500 font-medium">Current balance</div>
              <div className="text-[15px] font-bold text-gray-900">{currentCredits.toLocaleString()} credits</div>
            </div>
          </div>

          {isDeficit && (
            <div className="mt-3 flex items-start gap-2.5 rounded-card border border-warn-border bg-warn-soft px-4 py-3 text-[13px] font-medium text-warn">
              <span className="w-1.5 h-1.5 rounded-full bg-warn shrink-0 mt-1.5" aria-hidden="true" />
              <span>You need {deficit} more credit{deficit !== 1 ? 's' : ''} to proceed. Select a package below.</span>
            </div>
          )}

          <div className="mt-5">
            <div className="text-[11px] font-bold tracking-[0.12em] uppercase text-gray-400 mb-2.5">Choose a package</div>
            <div className="grid grid-cols-2 gap-2.5">
              {PRESETS.map((preset) => {
                const selected = selectedCredits === preset.credits && !customMode;
                return (
                  <button
                    key={preset.credits}
                    type="button"
                    onClick={() => { setPickedCredits(preset.credits); setCustomMode(false); }}
                    className={[
                      'relative rounded-card border p-4 text-left transition-all duration-150 ease-soft',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                      selected
                        ? 'border-brand bg-brand-50 shadow-[0_0_0_3px_rgba(13,75,75,0.08)]'
                        : 'border-gray-200 bg-white hover:border-brand/30 hover:bg-brand-50/40',
                    ].join(' ')}
                  >
                    {preset.badge && (
                      <span
                        className={[
                          'absolute -top-2 right-3 text-[9px] font-extrabold tracking-wide uppercase px-2 py-0.5 rounded-full text-white',
                          preset.badge === 'Popular' ? 'bg-coral' : 'bg-brand',
                        ].join(' ')}
                      >
                        {preset.badge}
                      </span>
                    )}
                    <span
                      className={[
                        'absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-brand text-white items-center justify-center',
                        selected ? 'flex' : 'hidden',
                      ].join(' ')}
                      aria-hidden="true"
                    >
                      <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M2.5 6.2 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div className="text-[26px] font-bold text-gray-900 leading-none tracking-tight">{preset.credits}</div>
                    <div className="text-[11px] font-semibold text-gray-400 mt-1 mb-2.5">credits</div>
                    <div className="inline-flex text-[12px] font-bold text-brand bg-brand/8 rounded-lg px-2 py-1">
                      {(preset.credits * CREDIT_COST).toLocaleString()} TZS
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className={[
              'mt-3.5 w-full flex items-center justify-between gap-3 rounded-card border px-4 py-3.5 text-left transition-all duration-150',
              customMode ? 'border-brand bg-brand-50/60' : 'border-gray-200 bg-white hover:border-brand/30 hover:bg-brand-50/30',
            ].join(' ')}
            onClick={() => setCustomMode((m) => !m)}
            aria-expanded={customMode}
          >
            <span className="text-[14px] font-semibold text-gray-700">Custom amount</span>
            <ChevronRight
              size={16}
              className={`text-gray-400 transition-transform duration-200 ${customMode ? 'rotate-90' : ''}`}
              aria-hidden="true"
            />
          </button>

          {customMode && (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-card border border-brand bg-brand-50/30 px-3 py-2.5 shadow-[0_0_0_3px_rgba(13,75,75,0.06)]">
              <button
                type="button"
                aria-label="Decrease credits"
                className="w-10 h-10 rounded-tap border border-gray-200 bg-white text-brand grid place-items-center hover:border-brand/40 hover:bg-brand-50 transition shrink-0"
                onClick={() => setCustomCredits((c) => String(Math.max(1, (parseInt(c || '0', 10) || 0) - 1)))}
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <input
                type="number"
                className={`${fieldClasses} text-center text-lg font-bold !px-2`}
                value={customCredits}
                onChange={(e) => setCustomCredits(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="0"
                min="1"
                inputMode="numeric"
                aria-label="Custom credit amount"
              />
              <span className="text-[12px] font-bold text-gray-400 shrink-0 pr-1">credits</span>
              <button
                type="button"
                aria-label="Increase credits"
                className="w-10 h-10 rounded-tap border border-gray-200 bg-white text-brand grid place-items-center hover:border-brand/40 hover:bg-brand-50 transition shrink-0"
                onClick={() => setCustomCredits((c) => String((parseInt(c || '0', 10) || 0) + 1))}
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="mt-4 rounded-card border border-brand/12 bg-gradient-to-br from-brand-50 to-white px-4 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[12px] text-gray-500 font-medium mb-0.5">You&apos;re getting</div>
              <div className="text-[22px] font-bold text-brand leading-none tracking-tight">
                {activeCredits > 0 ? activeCredits.toLocaleString() : '-'}
                <span className="text-[13px] font-semibold text-gray-400 ml-1.5">credits</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[12px] text-gray-500 font-medium mb-0.5">Total</div>
              <div className="text-[22px] font-bold text-gray-900 leading-none tracking-tight">
                {activeCredits > 0 ? totalTZS.toLocaleString() : '-'}
                <span className="text-[13px] font-semibold text-gray-400 ml-1">TZS</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-2.5">
            <button type="button" className={buttonClasses({ variant: 'outline', size: 'md' })} onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true, className: 'flex-1' })}
              onClick={handlePurchase}
              disabled={loading || activeCredits < 1}
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
                  Processing...
                </>
              ) : (
                <>
                  <Coins size={15} aria-hidden="true" />
                  {activeCredits > 0 ? `Pay ${totalTZS.toLocaleString()} TZS` : 'Pay now'}
                </>
              )}
            </button>
          </div>

          <p className="text-center text-[11px] text-gray-400 mt-3 leading-relaxed">
            1 credit = <strong className="text-gray-500 font-semibold">500 TZS</strong> · Secure payment via ClickPesa
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
