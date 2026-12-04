import { getServerSession } from '@/lib/authGuard';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import { authOptions } from '@/lib/auth';
import { ArrowRight, CalendarDays, Users } from 'lucide-react';
import { AppCard, AppEmptyState, AppPageHeader, buttonClasses } from '@/components/ui';

export default async function GuestsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect('/login');

  const tenantId = (session.user as { tenantId?: string }).tenantId;
  if (!tenantId) {
    return <div className="p-4 text-gray-500">No organisation linked to your account.</div>;
  }

  const events = await prisma.event.findMany({
    where: { tenantId },
    select: { id: true, name: true },
  });

  return (
    <div className="space-y-6">
      <AppPageHeader
        eyebrow="Guests"
        title="Guest Management"
        description="Select an event to manage its guest list."
      />

      {events.length === 0 ? (
        <AppCard padded={false}>
          <AppEmptyState
            icon={<Users size={22} />}
            title="No events yet"
            description="Create an event first, then you can start adding guests."
            action={
              <Link href="/events/new" className={buttonClasses({ size: 'md' })}>
                Create an event
              </Link>
            }
          />
        </AppCard>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {events.map((event) => (
            <Link key={event.id} href={`/guests/${event.id}`} className="block">
              <AppCard interactive className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="grid place-items-center w-10 h-10 rounded-tap bg-brand-soft text-brand shrink-0">
                    <CalendarDays size={18} />
                  </span>
                  <span className="font-semibold text-gray-800 truncate">{event.name}</span>
                </div>
                <ArrowRight size={16} className="text-brand shrink-0" />
              </AppCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
