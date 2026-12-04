import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import Link from 'next/link';
import {
  Calendar, MapPin, Users, MessageCircle, Phone, User, Hash,
  CheckCircle, Clock, ArrowLeft, UserCheck,
  Users as UsersIcon,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  AppChip,
  AppEmptyState,
  AppPageHeader,
  AppStat,
  AppTableHead,
  AppTableShell,
  AppTableTd,
  AppTableTh,
  buttonClasses,
} from '@/components/ui';

interface Guest {
  id: string;
  name: string;
  title: string | null;
  email: string | null;
  phone: string | null;
  cardNumber: string | null;
  checkedIn: boolean;
  checkInCount: number;
  attending: string;
  createdAt: Date;
  routingChannel: string;
  guestType: string | null;
  guestCount: number | null;
  groupTotal?: number | null;
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <p className="text-center text-gray-500">Please log in to view this event.</p>
      </div>
    );
  }

  const { id } = await params;
  const tenantId = (session.user as { tenantId?: string }).tenantId;

  const event = await prisma.event.findFirst({
    where: { id, tenantId },
    include: {
      guests: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!event) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-8 text-center">
          <h1 className="font-display text-2xl font-black text-gray-900 mb-2">Event Not Found</h1>
          <p className="text-gray-500">This event doesn&apos;t exist or you don&apos;t have access to it.</p>
          <Link href="/dashboard" className="inline-flex mt-4 text-brand font-semibold hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const guests = event.guests as Guest[];
  const totalGuests = guests.length;
  const checkedInCount = guests.filter(g => g.checkedIn).length;
  const guestsWithPhone = guests.filter(g => g.phone).length;
  const guestsWithCard = guests.filter(g => g.cardNumber).length;
  const whatsappCount = guests.filter(g => g.routingChannel === 'whatsapp').length;
  const doubleCount = guests.filter(g => g.guestType?.toUpperCase() === 'DOUBLE').length;
  const familiaCount = guests.filter(g => g.guestType?.toUpperCase() === 'FAMILIA').length;
  const wakweCount = guests.filter(g => g.guestType?.toUpperCase() === 'WAKWE').length;
  const groupCount = guests.filter(g => g.guestType?.toUpperCase() === 'GROUP').length;
  const singleCount = guests.filter(g => g.guestType?.toUpperCase() === 'SINGLE' || !g.guestType).length;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      <Link
        href="/dashboard"
        className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} mb-6`}
      >
        <ArrowLeft size={15} /> Back to Dashboard
      </Link>

      <AppPageHeader
        eyebrow="Event Overview"
        title={event.name}
        description={
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={14} className="text-brand" />
              {format(new Date(event.date), 'PPP')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-brand" />
              {event.venue}
            </span>
          </span>
        }
        className="mb-6"
      />
      {event.address && <p className="text-sm text-gray-400 -mt-3 mb-6">{event.address}</p>}

      {/* ─── Stats ─── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
        <AppStat label="Total Guests" value={totalGuests} icon={<Users size={18} />} tone="brand" />
        <AppStat label="Checked In" value={checkedInCount} icon={<UserCheck size={18} />} tone="success" />
        <AppStat label="With Phone" value={guestsWithPhone} icon={<Phone size={18} />} tone="brand" />
        <AppStat label="With Card" value={guestsWithCard} icon={<Hash size={18} />} tone="warn" />
      </div>

      {/* ─── Guest List ─── */}
      <AppTableShell
        header={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-gray-900 mr-1">Guest List</h2>
              <AppChip tone="neutral" icon={<User size={11} />}>{singleCount}</AppChip>
              <AppChip tone="brand" icon={<UsersIcon size={11} />}>{doubleCount}</AppChip>
              <AppChip tone="success" icon={<UsersIcon size={11} />}>{familiaCount}</AppChip>
              <AppChip tone="warn" icon={<UsersIcon size={11} />}>{wakweCount}</AppChip>
              <AppChip tone="success" icon={<UsersIcon size={11} />}>{groupCount}</AppChip>
              <AppChip tone="whatsapp" icon={<MessageCircle size={11} />}>{whatsappCount}</AppChip>
            </div>
            <span className="text-xs font-medium text-gray-400">{totalGuests} guests</span>
          </div>
        }
      >
        {guests.length === 0 ? (
          <AppEmptyState
            icon={<Users size={22} />}
            title="No guests added yet"
            description="Guests you add to this event will appear here."
          />
        ) : (
          <table className="w-full text-sm min-w-[640px]">
            <AppTableHead>
              <AppTableTh>Name</AppTableTh>
              <AppTableTh>Card</AppTableTh>
              <AppTableTh>Channel</AppTableTh>
              <AppTableTh>Type</AppTableTh>
              <AppTableTh>Status</AppTableTh>
            </AppTableHead>
            <tbody className="divide-y divide-gray-100">
              {guests.map((guest) => (
                <tr key={guest.id} className="hover:bg-gray-50/70 transition">
                  <AppTableTd>
                    <div className="font-medium text-gray-800">
                      {guest.title ? `${guest.title} ${guest.name}` : guest.name}
                    </div>
                    {guest.phone && (
                      <div className="text-xs text-gray-400 font-mono">{guest.phone}</div>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    {guest.cardNumber ? (
                      <AppChip tone="brand" icon={<Hash size={11} />}>{guest.cardNumber}</AppChip>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    <AppChip
                      tone={guest.routingChannel === 'whatsapp' ? 'whatsapp' : 'neutral'}
                      icon={guest.routingChannel === 'whatsapp' ? <MessageCircle size={11} /> : <Phone size={11} />}
                    >
                      {guest.routingChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                    </AppChip>
                  </AppTableTd>
                  <AppTableTd>
                    {guest.guestType ? (
                      <AppChip
                        tone={
                          guest.guestType.toUpperCase() === 'DOUBLE'
                            ? 'brand'
                            : ['FAMILIA', 'WAKWE', 'GROUP'].includes(guest.guestType.toUpperCase())
                              ? 'success'
                              : 'neutral'
                        }
                        icon={
                          ['FAMILIA', 'WAKWE', 'GROUP', 'DOUBLE'].includes(guest.guestType.toUpperCase())
                            ? <UsersIcon size={11} />
                            : <User size={11} />
                        }
                      >
                        {['FAMILIA', 'WAKWE', 'GROUP'].includes(guest.guestType.toUpperCase())
                          ? `${guest.guestType} ${guest.groupTotal ?? guest.guestCount ?? ''}`.trim()
                          : guest.guestType}
                      </AppChip>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    {guest.checkedIn ? (
                      <AppChip tone="success" icon={<CheckCircle size={11} />}>
                        {guest.checkInCount > 1 ? `Checked In (${guest.checkInCount}x)` : 'Checked In'}
                      </AppChip>
                    ) : (
                      <AppChip tone="neutral" icon={<Clock size={11} />}>Pending</AppChip>
                    )}
                  </AppTableTd>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </AppTableShell>
    </div>
  );
}
