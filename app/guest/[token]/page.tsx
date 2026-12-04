import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { CalendarDays, MapPin, QrCode, Ticket, CircleCheck } from 'lucide-react';
import { generateGuestToken } from '@/lib/qr';

export default async function GuestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const guest = await prisma.guest.findFirst({
    where: { qrToken: token },
    include: { event: true },
  });

  if (!guest) return notFound();

  const qrToken = generateGuestToken(guest.id, guest.eventId);
  const displayName = `${guest.title ? `${guest.title} ` : ''}${guest.name}`;

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-blob shadow-elev-2 p-6 sm:p-7">
        <div className="text-center">
          <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1.5">Guest Pass</p>
          <h1 className="font-display text-2xl font-black text-gray-900 leading-tight">
            Welcome, {displayName}!
          </h1>
          <p className="text-gray-400 text-sm mt-1">{guest.event.name}</p>
        </div>

        <div className="mt-6 rounded-card border border-gray-200/80 divide-y divide-gray-100 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="inline-flex items-center gap-2 text-[13px] text-gray-500"><CalendarDays size={15} /> Date</span>
            <span className="font-semibold text-[13px] text-gray-900">{new Date(guest.event.date).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="inline-flex items-center gap-2 text-[13px] text-gray-500"><MapPin size={15} /> Venue</span>
            <span className="font-semibold text-[13px] text-gray-900 text-right">{guest.event.venue}</span>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="inline-flex items-center gap-2 text-[13px] text-gray-500"><Ticket size={15} /> Card Number</span>
            <span className="font-semibold text-[13px] text-gray-900 tabular-nums">{guest.cardNumber || 'N/A'}</span>
          </div>
        </div>

        <div className="mt-5 p-5 bg-brand-50 rounded-card border border-brand-100 text-center">
          <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand mb-3">
            <QrCode size={15} /> Your Check-in QR Code
          </p>
          <div className="bg-white rounded-tap p-3 inline-block shadow-elev-1">
            <img
              src={`/api/guest/qr/${qrToken}`}
              alt="QR Code"
              className="w-32 h-32 mx-auto"
            />
          </div>
          <p className="text-xs text-gray-400 mt-3">
            Card: {guest.cardNumber || 'N/A'}
          </p>
        </div>

        <Link
          href={`/guest/confirm/${guest.id}`}
          className="flex items-center justify-center gap-2 w-full mt-5 bg-brand text-white text-center py-3 rounded-tap font-bold hover:bg-brand-800 transition shadow-brand-sm"
        >
          <CircleCheck size={18} /> Confirm Attendance
        </Link>
      </div>
    </div>
  );
}
