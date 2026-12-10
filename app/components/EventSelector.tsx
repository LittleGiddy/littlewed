'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { AppCard, AppEmptyState, AppPageHeader, AppSkeleton, buttonClasses } from '@/components/ui';

interface Event {
  id: string;
  name: string;
  date: string;
  _count: { guests: number };
}

interface EventSelectorProps {
  title: string;
  description: string;
  backUrl: string;
  actionLabel: string;
  actionBase: string; // e.g., '/client/guests/import'
}

export default function EventSelector({
  title,
  description,
  backUrl,
  actionLabel,
  actionBase,
}: EventSelectorProps) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/events', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        setEvents(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Failed to load events');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <AppSkeleton className="h-9 w-28" />
        <div className="space-y-2">
          <AppSkeleton className="h-3 w-20" />
          <AppSkeleton className="h-8 w-64" />
          <AppSkeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <AppSkeleton key={i} className="h-20 w-full rounded-card" />
          ))}
        </div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link href={backUrl} className={buttonClasses({ variant: 'ghost', size: 'sm', className: '-ml-2' })}>
          <ArrowLeft size={15} aria-hidden="true" />
          Back
        </Link>
        <AppCard>
          <AppEmptyState
            icon={<Calendar size={24} />}
            title="No events yet"
            description={`Create an event first before ${actionLabel.toLowerCase()}.`}
            action={
              <Link href="/client/events/new" className={buttonClasses()}>
                Create event
              </Link>
            }
          />
        </AppCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={backUrl} className={buttonClasses({ variant: 'ghost', size: 'sm', className: '-ml-2' })}>
        <ArrowLeft size={15} aria-hidden="true" />
        Back
      </Link>

      <AppPageHeader eyebrow="Events" title={title} description={description} />

      <div className="space-y-3">
        {events.map((event) => {
          const d = new Date(event.date);
          const day = Number.isNaN(d.getTime()) ? '-' : d.getDate();
          const mon = Number.isNaN(d.getTime()) ? '' : d.toLocaleString('default', { month: 'short' });
          const dateLabel = Number.isNaN(d.getTime())
            ? 'Date not set'
            : d.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });

          return (
            <Link
              key={event.id}
              href={`${actionBase}/${event.id}`}
              className="group flex items-center gap-4 rounded-card border border-gray-200/80 bg-white p-4 shadow-elev-1 transition hover:border-brand/30 hover:shadow-elev-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
            >
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-brand text-white">
                <span className="text-lg font-bold leading-none">{day}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wide opacity-85">{mon}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900">{event.name}</p>
                <p className="mt-0.5 text-[13px] text-gray-500">
                  {dateLabel} · {event._count?.guests ?? 0} guests
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-brand">
                {actionLabel}
                <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}