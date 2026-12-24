'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Loader2, Lock, PartyPopper } from 'lucide-react';
import toast from 'react-hot-toast';
import CheckInView from '@/app/client/check-in/CheckInView';
import { AppCard, AppEmptyState } from '@/components/ui';

interface Event {
  id: string;
  name: string;
  date: string;
  venue?: string | null;
}

/**
 * The staff check-in station uses the exact same CheckInView as the tenant
 * station, so the two can never drift apart again. The only staff-specific
 * surface is the event picker, because staff only see the events the tenant
 * granted them.
 */
export default function StaffDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
    if (status === 'authenticated' && session?.user?.role !== 'STAFF') router.push('/login');
    if (!session) return;

    fetch('/api/events', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setEvents(data);
      })
      .catch(() => toast.error('Failed to load events'))
      .finally(() => setLoading(false));
  }, [session, status, router]);

  const selectedEvent = events.find((event) => event.id === selectedEventId);

  const eventInfo = useMemo(() => {
    if (!selectedEvent) return undefined;
    return {
      name: selectedEvent.name,
      venue: selectedEvent.venue || '',
      date: new Date(selectedEvent.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
  }, [selectedEvent]);

  if (loading || status === 'loading') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-brand" />
      </div>
    );
  }
  if (!session || session.user?.role !== 'STAFF') return null;

  if (events.length === 0) {
    return (
      <div className="mx-auto w-full max-w-lg px-1 py-10">
        <AppCard>
          <AppEmptyState
            icon={<Lock size={28} />}
            title="No events assigned yet"
            description="Your event organiser hasn't granted you access to an event. Check back once check-in opens."
            action={(
              <Link
                href="/client/staff/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand bg-brand-soft border border-brand/20 rounded-tap px-3.5 py-2 transition hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ArrowLeft size={14} /> Refresh
              </Link>
            )}
          />
        </AppCard>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-3 pb-2">
      <AppCard padded={false} className="p-4">
        <label htmlFor="staff-event-select" className="flex items-center gap-1.5 text-[11px] font-bold tracking-[1.2px] uppercase text-brand mb-2">
          <Calendar size={13} /> Select Event
        </label>
        <select
          id="staff-event-select"
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-tap text-sm text-gray-900 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 bg-white transition-all duration-150 ease-soft"
        >
          <option value="">- Choose an event -</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.name} -{' '}
              {new Date(event.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </option>
          ))}
        </select>
      </AppCard>

      {selectedEventId ? (
        <CheckInView
          key={selectedEventId}
          eventId={selectedEventId}
          backHref={null}
          eventInfo={eventInfo}
        />
      ) : (
        <AppCard>
          <AppEmptyState
            icon={<PartyPopper size={28} />}
            title="Ready to check in guests"
            description="Select an event above to start checking in guests."
            size="sm"
          />
        </AppCard>
      )}
    </div>
  );
}
