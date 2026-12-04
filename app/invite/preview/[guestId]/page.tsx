import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import QRCode from 'qrcode';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import { CheckCircle, FlaskConical, ImageOff, Target } from 'lucide-react';
import { AppButton, AppEmptyState } from '@/components/ui';

export default async function PreviewPage({ params }: { params: Promise<{ guestId: string }> }) {
  const { guestId } = await params;
  const session = await getServerSession(authOptions);

  const guest = await prisma.guest.findUnique({
    where: { id: guestId },
    include: {
      event: {
        include: {
          tenant: true,
        },
      },
    },
  });

  if (!guest) notFound();

  const isTestMode = guest.event.tenant.testMode;
  const checkInUrl = `${process.env.NEXTAUTH_URL}/api/check-in?guestId=${guest.id}`;
  const qrCodeDataUrl = await QRCode.toDataURL(checkInUrl);

  const templateUrl = guest.event.templateCardUrl || guest.event.tenant.templateCardUrl;
  const qrX = guest.event.qrPlacementX ?? guest.event.tenant.qrPlacementX ?? 50;
  const qrY = guest.event.qrPlacementY ?? guest.event.tenant.qrPlacementY ?? 50;
  const qrSize = guest.event.qrSize ?? guest.event.tenant.qrSize ?? 150;
  const includeName = guest.event.includeName ?? false;
  const nameX = guest.event.namePlacementX ?? 50;
  const nameY = guest.event.namePlacementY ?? 50;
  const nameFontSize = guest.event.nameFontSize ?? 24;
  const nameFontColor = guest.event.nameFontColor ?? '#000000';

  const checkedIn = guest.checkedIn;

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4 py-8 sm:py-12">
      <div className="relative max-w-md w-full">
        <div className="text-center mb-4">
          <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1">Invitation Preview</p>
          <p className="text-sm text-gray-400">{guest.name}</p>
        </div>

        {/* Card */}
        <div className="relative rounded-blob overflow-hidden shadow-elev-2 bg-white border border-gray-200/80">
          {templateUrl ? (
            <div className="relative">
              <img src={templateUrl} alt="Invitation" className="w-full h-auto" />
              {/* QR Code overlay */}
              <div
                className="absolute"
                style={{
                  left: `${qrX}%`,
                  top: `${qrY}%`,
                  width: qrSize,
                  height: qrSize,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <img src={qrCodeDataUrl} alt="QR Code" className="w-full h-full object-contain" />
              </div>
              {/* Name overlay */}
              {includeName && (
                <div
                  className="absolute font-bold text-center"
                  style={{
                    left: `${nameX}%`,
                    top: `${nameY}%`,
                    transform: 'translate(-50%, -50%)',
                    fontSize: nameFontSize,
                    color: nameFontColor,
                    textShadow: '0 1px 4px rgba(0,0,0,0.2)',
                  }}
                >
                  {guest.name}
                </div>
              )}
            </div>
          ) : (
            <AppEmptyState
              icon={<ImageOff size={22} />}
              title="No card template yet"
              description="Design your invitation card first, then come back to preview it here."
            />
          )}

          {/* Status badge */}
          {checkedIn && (
            <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-success px-3 py-1 text-[11px] font-bold text-white shadow-elev-2">
              <CheckCircle size={13} /> Checked In
            </div>
          )}
        </div>

        {/* Footer with test controls */}
        <div className="mt-4">
          {isTestMode ? (
            <div className="bg-warn-soft border border-warn-border rounded-card p-4 text-center">
              <p className="inline-flex items-center gap-1.5 text-xs text-warn font-semibold mb-3">
                <FlaskConical size={14} /> Test Mode - Preview Only
              </p>
              {checkedIn ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-success font-semibold">
                  <CheckCircle size={16} /> Guest is checked in
                </span>
              ) : (
                <form action={`/api/check-in?guestId=${guest.id}`} method="POST">
                  <AppButton type="submit" icon={<Target size={15} />}>
                    Test Check-In
                  </AppButton>
                </form>
              )}
              <p className="text-[10px] text-warn mt-3">This guest will be marked as checked in (simulated)</p>
            </div>
          ) : (
            <p className="text-xs text-gray-400 text-center">Scan this QR code at the venue to check in.</p>
          )}
        </div>
      </div>
    </div>
  );
}