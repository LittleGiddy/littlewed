'use client';
import { useEffect, useState } from 'react';
import { X, Download, Share2, Maximize, Minimize, QrCode, Info, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { buttonClasses } from '@/components/ui';

interface CardViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  cardUrl: string;
  guestName: string;
  cardNumber?: string;
}

export function CardViewerModal({ isOpen, onClose, cardUrl, guestName, cardNumber }: CardViewerModalProps) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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

  if (!isOpen) return null;

  const handleDownload = async () => {
    try {
      const response = await fetch(cardUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invitation-${guestName.replace(/\s+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Card downloaded!');
    } catch {
      toast.error('Failed to download card');
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Invitation for ${guestName}`,
          text: `Check out this invitation card for ${guestName}`,
          url: cardUrl,
        });
      } else {
        await navigator.clipboard.writeText(cardUrl);
        toast.success('Card URL copied to clipboard!');
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        toast.error('Failed to share');
      }
    }
  };

  const iconButton = 'w-10 h-10 rounded-tap grid place-items-center text-gray-500 hover:text-brand hover:bg-brand-50 active:bg-brand-100 transition';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Invitation card for ${guestName}`}
    >
      <div className="absolute inset-0 bg-gray-900/55 backdrop-blur-[2px]" aria-hidden="true" onClick={onClose} />
      <div className="relative bg-white rounded-t-sheet sm:rounded-sheet max-w-3xl w-full max-h-[92vh] overflow-hidden shadow-elev-3 border border-gray-200/70 flex flex-col animate-sheet-in">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 shrink-0">
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 text-[15px] sm:text-base truncate">{guestName}</h3>
            {cardNumber && (
              <p className="text-[12px] text-gray-400 font-mono mt-0.5">Card #{cardNumber}</p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={handleDownload} className={iconButton} aria-label="Download card" title="Download card">
              <Download size={18} aria-hidden="true" />
            </button>
            <button type="button" onClick={handleShare} className={iconButton} aria-label="Share card" title="Share card">
              <Share2 size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              className={iconButton}
              aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
              title={isZoomed ? 'Zoom out' : 'Zoom in'}
            >
              {isZoomed ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}
            </button>
            <button type="button" onClick={onClose} className={`${iconButton} text-gray-400 hover:text-gray-700`} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className={`p-4 sm:p-6 overflow-auto flex items-center justify-center bg-canvas min-h-0 ${isZoomed ? 'max-h-[72vh]' : 'max-h-[60vh]'}`}>
          <div className="relative w-full flex items-center justify-center">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-white shadow-elev-1 grid place-items-center">
                  <Loader2 size={20} className="text-brand animate-spin" aria-hidden="true" />
                </div>
              </div>
            )}
            <img
              src={cardUrl}
              alt={`Invitation for ${guestName}`}
              className={`rounded-card shadow-elev-2 border border-gray-100 object-contain transition-all duration-200 ease-soft ${isZoomed ? 'max-h-[68vh] max-w-full' : 'max-h-[54vh] max-w-full'}`}
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                toast.error('Could not load the card image.');
              }}
            />
          </div>
        </div>

        <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-[12px] text-gray-500 bg-white shrink-0">
          <div className="flex items-center gap-2">
            <QrCode size={13} className="text-brand shrink-0" aria-hidden="true" />
            <span>Scan QR code for check-in</span>
          </div>
          <div className="flex items-center gap-2">
            <Info size={13} className="shrink-0" aria-hidden="true" />
            <span>Show this card at the entrance</span>
          </div>
          <button type="button" onClick={handleDownload} className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'sm:hidden' })}>
            <Download size={14} aria-hidden="true" /> Download
          </button>
        </div>
      </div>
    </div>
  );
}
