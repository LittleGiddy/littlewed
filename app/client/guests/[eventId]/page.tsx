import { getServerSession } from '@/lib/authGuard';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Plus, Users } from 'lucide-react';
import AppPageHeader from '@/components/ui/AppPageHeader';
import AppEmptyState from '@/components/ui/AppEmptyState';
import AppChip from '@/components/ui/AppChip';
import { buttonClasses } from '@/components/ui/AppButton';

export default async function GuestsPage() {
  const session = await getServerSession();
  if (!session) redirect('/login');

  const tenantId = (session.user as any).tenantId;
  if (!tenantId) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="rounded-card border border-gray-200/80 bg-white shadow-elev-1">
          <AppEmptyState
            icon={<Users size={24} />}
            title="No organisation linked"
            description="Ask an administrator to link your account to an organisation before managing guests."
          />
        </div>
      </div>
    );
  }

  const events = await prisma.event.findMany({
    where: { tenantId },
    select: { id: true, name: true, date: true },
    orderBy: { date: 'desc' },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <AppPageHeader
        className="mb-6"
        eyebrow="Guest Management"
        title="Your Events"
        description="Select an event to view and manage its guest list."
        actions={
          <Link href="/client/events/new" className={`${buttonClasses()} no-underline`}>
            <Plus size={16} />
            <span className="hidden sm:inline">New event</span>
          </Link>
        }
      />

      <div className="overflow-hidden rounded-card border border-gray-200/80 bg-white shadow-elev-1 animate-enter">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5 sm:px-5">
          <h2 className="font-display text-base font-bold text-gray-800">Events</h2>
          <AppChip tone="brand">
            <span className="tabular-nums">{events.length}</span>
            <span className="ml-1">{events.length === 1 ? 'event' : 'events'}</span>
          </AppChip>
        </div>

        {events.length === 0 ? (
          <AppEmptyState
            icon={<CalendarDays size={24} />}
            title="No events yet"
            description="Create your first event to start managing guests, invitations and check-ins."
            action={
              <Link href="/client/events/new" className={`${buttonClasses()} no-underline`}>
                <Plus size={15} />
                Create your first event
              </Link>
            }
          />
        ) : (
          <ul>
            {events.map((event) => {
              const d = new Date(event.date);
              const day = d.getDate();
              const mon = d.toLocaleString('default', { month: 'short' });
              return (
                <li key={event.id} className="border-b border-gray-100 last:border-b-0">
                  <Link
                    href={`/client/guests/${event.id}`}
                    className="group flex items-center gap-3 px-3 py-3 no-underline transition-colors hover:bg-gray-50/70 sm:px-5"
                  >
                    <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-tap bg-brand text-white sm:h-14 sm:w-14">
                      <span className="font-display text-lg font-black leading-none tabular-nums sm:text-xl">
                        {day}
                      </span>
                      <span className="mt-0.5 text-[9px] font-bold uppercase opacity-75">{mon}</span>
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-gray-900">
                        {event.name}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-xs font-medium text-gray-400">
                        <CalendarDays size={12} className="shrink-0" />
                        {d.toLocaleDateString('en-US', {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </span>

                    <ArrowRight
                      size={16}
                      className="shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
