import { getServerSession } from '@/lib/authGuard'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { ArrowRight, CalendarDays, CalendarPlus, MapPin } from 'lucide-react'
import { AppCard, AppEmptyState, AppPageHeader, buttonClasses } from '@/components/ui'

export default async function EventsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const role = (session.user as { role?: string }).role
  const tenantId = (session.user as { tenantId?: string }).tenantId

  if (!role || !['CLIENT', 'SUPER_ADMIN', 'STAFF'].includes(role)) {
    redirect('/login')
  }

  if (!tenantId) {
    redirect('/login')
  }

  const events = await prisma.event.findMany({
    where: { tenantId },
    orderBy: { date: 'asc' },
  })

  return (
    <div className="space-y-6">
      <AppPageHeader
        eyebrow="Events"
        title="Your Events"
        description="Manage the celebrations you have created and jump into any event workspace."
        actions={
          <Link href="/client/events/new" className={buttonClasses({ size: 'md' })}>
            <CalendarPlus size={16} /> New Event
          </Link>
        }
      />

      {events.length === 0 ? (
        <AppCard tone="plain" padded={false}>
          <AppEmptyState
            icon={<CalendarDays size={22} />}
            title="No events yet"
            description="Create your first event to start adding guests and designing invitations."
            action={
              <Link href="/client/events/new" className={buttonClasses({ size: 'md' })}>
                Create your first event
              </Link>
            }
          />
        </AppCard>
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {events.map((event) => (
            <Link key={event.id} href={`/client/events/${event.id}`} className="block">
              <AppCard
                interactive
                className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
              >
              <div className="flex items-start gap-4 min-w-0">
                <span className="grid place-items-center w-11 h-11 rounded-tap bg-brand-soft text-brand shrink-0">
                  <CalendarDays size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-gray-900 leading-tight break-words">{event.name}</h3>
                  <p className="flex items-center gap-1.5 text-[13px] text-gray-500 mt-1">
                    <CalendarDays size={13} className="shrink-0" />
                    {new Date(event.date).toLocaleDateString()}
                  </p>
                  <p className="flex items-center gap-1.5 text-[13px] text-gray-400 mt-0.5">
                    <MapPin size={13} className="shrink-0" />
                    <span className="truncate">{event.venue}</span>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand shrink-0">
                View event <ArrowRight size={15} />
              </span>
              </AppCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
