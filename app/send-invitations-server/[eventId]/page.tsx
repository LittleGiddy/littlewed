// app/send-invitations-server/[eventId]/page.tsx
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { CircleCheck, CircleAlert, Users } from 'lucide-react';
import SendButton from '@/components/SendButtonClient';
import { AppChip, AppEmptyState, AppPageHeader } from '@/components/ui';

export default async function SendInvitationsServerPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  const session = await getServerSession(authOptions);
  if (!session) {
    notFound();
  }
  const tenantId = (session.user as { tenantId?: string }).tenantId;

  const event = await prisma.event.findFirst({
    where: { id: eventId, tenantId },
    select: { id: true },
  });
  if (!event) {
    notFound();
  }

  const guests = await prisma.guest.findMany({
    where: { eventId },
    select: {
      id: true,
      name: true,
      phone: true,
      invitationCard: true,
    },
  });

  return (
    <div className="min-h-screen bg-canvas py-8 sm:py-12 px-3 sm:px-4">
      <div className="max-w-4xl mx-auto">
        <AppPageHeader
          eyebrow="Invitations"
          title="Send Invitations"
          description="Send each guest their personal invitation card."
          className="mb-6"
        />
        <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 bg-gray-50/60">
            <h2 className="text-[15px] font-semibold text-gray-800">Guests</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {guests.length === 0 && (
              <AppEmptyState
                icon={<Users size={22} />}
                title="No guests found"
                description="Add guests first, then generate QR codes."
              />
            )}
            {guests.map((guest) => (
              <div
                key={guest.id}
                className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-gray-50/70"
              >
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
                <div className="shrink-0">
                  <SendButton guestId={guest.id} eventId={eventId} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}