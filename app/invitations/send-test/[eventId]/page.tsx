'use client';

import { useEffect, useState } from 'react';
import { Smartphone, RefreshCw, CircleCheck, CircleAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { AppButton, AppChip, AppEmptyState, AppPageHeader } from '@/components/ui';

interface Guest {
  id: string;
  name: string;
  phone: string;
  invitationCard: string | null;
}

export default function SendTestPage({ params }: { params: Promise<{ eventId: string }> }) {
  const [eventId, setEventId] = useState('');
  const [guests, setGuests] = useState<Guest[]>([]);
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    params.then(async ({ eventId }) => {
      console.log('Event ID resolved:', eventId);
      setEventId(eventId);
      console.log('Fetching guests from /api/events/' + eventId + '/guests');
      const res = await fetch(`/api/events/${eventId}/guests`);
      console.log('Response status:', res.status);
      const data = await res.json();
      console.log('Guests data:', data);
      setGuests(data);
    });
  }, [params]);

  const sendToGuest = async (guest: Guest) => {
    setResults(prev => ({ ...prev, [guest.id]: 'sending...' }));
    try {
      const res = await fetch('/api/invitations/send-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId: guest.id, eventId }),
      });
      const data = await res.json();
      if (res.ok) {
        setResults(prev => ({ ...prev, [guest.id]: 'Sent' }));
      } else {
        setResults(prev => ({ ...prev, [guest.id]: data.error || 'Unknown error' }));
      }
    } catch {
      setResults(prev => ({ ...prev, [guest.id]: 'Network error' }));
    }
  };

  const sendBulkWhatsApp = async () => {
    const eligible = guests.filter(g => g.phone && g.invitationCard);
    if (eligible.length === 0) {
      toast.error('No guests with both phone number and invitation card.');
      return;
    }
    setSending(true);
    for (const guest of eligible) {
      await sendToGuest(guest);
      await new Promise(r => setTimeout(r, 500));
    }
    setSending(false);
  };

  return (
    <div className="min-h-screen bg-canvas py-8 sm:py-12 px-3 sm:px-4">
      <div className="max-w-4xl mx-auto">
        <AppPageHeader
          eyebrow="Invitations"
          title="Send Invitations"
          description="(Test Mode - No Login Required)"
          className="mb-6"
        />

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-8">
          <AppButton
            onClick={sendBulkWhatsApp}
            disabled={sending}
            loading={sending}
            loadingText="Sending..."
            variant="whatsapp"
            size="lg"
            className="flex-1"
            icon={<Smartphone size={18} />}
          >
            Send All via WhatsApp
          </AppButton>
          <AppButton
            onClick={() => window.location.reload()}
            variant="outline"
            size="lg"
            icon={<RefreshCw size={16} />}
          >
            Refresh
          </AppButton>
        </div>

        <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 bg-gray-50/60">
            <h2 className="text-[15px] font-semibold text-gray-800">Guests</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {guests.length === 0 && (
              <AppEmptyState
                icon={<Smartphone size={22} />}
                title="No guests found"
                description="Create guests and generate QR cards first."
              />
            )}
            {guests.map(guest => (
              <div key={guest.id} className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-gray-50/70">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 break-words">{guest.name}</p>
                  <p className="text-sm text-gray-500">{guest.phone || 'No phone'}</p>
                  <div className="mt-1">
                    {guest.invitationCard ? (
                      <AppChip tone="success" icon={<CircleCheck size={11} />}>QR ready</AppChip>
                    ) : (
                      <AppChip tone="warn" icon={<CircleAlert size={11} />}>No QR</AppChip>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {results[guest.id] && (
                    <span className="text-sm text-gray-500">{results[guest.id]}</span>
                  )}
                  <AppButton
                    onClick={() => sendToGuest(guest)}
                    disabled={!guest.phone || !guest.invitationCard}
                    size="sm"
                  >
                    Send
                  </AppButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}