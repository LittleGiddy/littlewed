'use client';

import { useState } from 'react';
import { buttonClasses } from '@/components/ui';

export default function SendButton({
  guestId,
  eventId,
}: {
  guestId: string;
  eventId: string;
}) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const handleSend = async () => {
    console.log('Send button clicked');
    setLoading(true);
    setStatus('Sending...');
    try {
      const res = await fetch('/api/invitations/send-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId, eventId }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus('Sent');
      } else {
        setStatus(`${data.error || 'Failed'}`);
      }
    } catch {
      setStatus('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleSend}
        disabled={loading}
        className={buttonClasses({ variant: 'primary', size: 'sm' })}
      >
        {loading ? 'Sending...' : 'Send WhatsApp'}
      </button>
      {status && <p className="text-[12px] text-gray-500 font-medium">{status}</p>}
    </div>
  );
}
