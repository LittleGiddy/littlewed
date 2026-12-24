'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { AlertCircle, Download, Loader2, Printer, QrCode, RotateCw, X } from 'lucide-react';
import { confirmToast } from '@/lib/confirmToast';
import { buttonClasses } from '@/components/ui';

interface EventQrCodeModalProps {
  eventId: string;
  onClose: () => void;
}

export default function EventQrCodeModal({ eventId, onClose }: EventQrCodeModalProps) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [regenerating, setRegenerating] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const prepare = async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/qr-codes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || 'Could not prepare the QR code.');
        }
        if (!active) return;
        setQrUrl(`/api/events/${eventId}/qr-codes?v=${Date.now()}`);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not prepare the QR code.');
      } finally {
        if (active) setLoading(false);
      }
    };
    prepare();
    return () => {
      active = false;
    };
  }, [eventId, attempt]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const retry = () => {
    setLoading(true);
    setError('');
    setAttempt((a) => a + 1);
  };

  const regenerate = async () => {
    const ok = await confirmToast({
      title: 'Generate a new master QR code?',
      message:
        'The current code will stop working. Any tickets or cards already printed with the old code must be reprinted.',
      confirmText: 'Regenerate',
      danger: true,
    });
    if (!ok) return;

    setRegenerating(true);
    try {
      const res = await fetch(`/api/events/${eventId}/qr-codes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rotate: true }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not regenerate the QR code.');
      setQrUrl(`/api/events/${eventId}/qr-codes?v=${Date.now()}`);
      toast.success('New master QR code generated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not regenerate the QR code.');
    } finally {
      setRegenerating(false);
    }
  };

  const openForPrint = () => {
    if (!qrUrl) return;
    const w = window.open(qrUrl, '_blank');
    if (!w) {
      toast.error('Pop-up blocked. Use "Download" and print the image instead.');
      return;
    }
    w.addEventListener(
      'load',
      () => {
        try {
          w.focus();
          w.print();
        } catch {
          // Still printable from the opened tab.
        }
      },
      { once: true }
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Event Master QR code"
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-gray-900/45 backdrop-blur-[2px]" aria-hidden="true" />
      <div className="relative w-full sm:max-w-[520px] bg-white rounded-t-sheet sm:rounded-sheet shadow-elev-3 border border-gray-200/70 overflow-hidden max-h-[92vh] flex flex-col animate-sheet-in">
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-gray-100">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-brand mb-1">Event check-in</p>
            <h2 className="text-[20px] font-bold text-gray-900 leading-tight tracking-tight">
              Event Master <span className="text-coral">QR Code</span>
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

        <div className="px-5 sm:px-6 py-5 overflow-y-auto min-h-0">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-12 text-gray-400">
              <Loader2 size={28} className="animate-spin text-brand" aria-hidden="true" />
              <p className="text-sm font-medium">Preparing your QR code...</p>
            </div>
          ) : error ? (
            <div className="space-y-4">
              <div className="rounded-card p-4 bg-danger-soft border border-danger-border text-danger text-sm flex items-start gap-2.5">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span className="leading-relaxed">{error}</span>
              </div>
              <button type="button" onClick={retry} className={buttonClasses({ variant: 'secondary', fullWidth: true })}>
                <RotateCw size={15} aria-hidden="true" /> Try again
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-card p-4 mb-4 flex items-start gap-3 bg-brand-50 border border-brand/10">
                <div className="w-9 h-9 rounded-tap bg-brand/10 flex items-center justify-center text-brand shrink-0">
                  <QrCode size={17} aria-hidden="true" />
                </div>
                <p className="text-[13px] text-gray-600 leading-relaxed">
                  One universal QR for this event. Download it and use it anywhere - a ticket, a printed card, or a poster.
                  It is separate from guest card QRs, and guests who are <strong className="text-gray-800 font-semibold">not imported</strong> to your list scan it as valid, unlimited times. It never creates or counts a guest.
                </p>
              </div>

              {qrUrl && (
                <>
                  <div className="rounded-card border border-gray-200 p-4 mb-4 bg-white shadow-elev-1">
                    <Image
                      src={qrUrl}
                      alt="Event Master QR code"
                      width={1024}
                      height={1024}
                      unoptimized
                      className="w-full h-auto max-w-[280px] mx-auto block rounded-lg"
                      onError={() => toast.error('Could not render the QR code.')}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={qrUrl}
                      download="event-master-qr.png"
                      className={buttonClasses({ variant: 'primary', fullWidth: true, className: 'flex-1' })}
                    >
                      <Download size={16} aria-hidden="true" /> Download
                    </a>
                    <button
                      type="button"
                      onClick={openForPrint}
                      className={buttonClasses({ variant: 'outline', className: 'sm:min-w-[120px]' })}
                    >
                      <Printer size={16} aria-hidden="true" /> Print
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={regenerate}
                    disabled={regenerating}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 min-h-[44px] text-[13px] font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-50 rounded-tap transition disabled:opacity-50"
                  >
                    {regenerating ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCw size={14} aria-hidden="true" />
                    )}
                    {regenerating ? 'Regenerating...' : 'Regenerate code'}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
