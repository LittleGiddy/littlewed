'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertCircle, UserPlus } from 'lucide-react';
import { AppButton, AppInput, AppPageHeader } from '@/components/ui';

export default function AddGuestPage() {
  const { eventId } = useParams();
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, eventId }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(`/client/events/${eventId}`);
      } else {
        setError(data.error || 'Failed to add guest');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
        <AppPageHeader
          eyebrow="Guests"
          title="Add Guest"
          description="Add a new guest to this event."
          className="mb-6"
        />
        <form onSubmit={handleSubmit} className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-5 sm:p-6 space-y-4">
          <AppInput
            label="Full Name"
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
          <AppInput
            label="Phone Number"
            type="tel"
            placeholder="e.g., +255712345678"
            hint="Include country code with + (e.g., +255...)"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            required
          />
          {error && (
            <div className="flex items-center gap-2 rounded-tap border border-danger-border bg-danger-soft px-3 py-2.5 text-sm text-danger">
              <AlertCircle size={16} className="shrink-0" />
              <span className="break-words">{error}</span>
            </div>
          )}
          <AppButton type="submit" fullWidth loading={loading} loadingText="Adding..." icon={<UserPlus size={16} />}>
            Add Guest
          </AppButton>
        </form>
      </div>
    </div>
  );
}
