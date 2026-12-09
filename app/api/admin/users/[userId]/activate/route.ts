import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendAccountApprovedEmail } from '@/lib/email';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { userId } = await params;

  // Update the user
  const user = await prisma.user.update({
    where: { id: userId },
    data: { isActive: true },
    select: { name: true, email: true },
  });

  // ✅ Create notification for the user
  await prisma.notification.create({
    data: {
      userId,
      title: 'Account Activated',
      message: `Your account has been activated by an administrator. You can now log in and create events.`,
      type: 'success',
    },
  });

  // Email the client that their account was approved (from noreply@littlewed.co.tz).
  // A mail failure must not roll back the activation.
  sendAccountApprovedEmail(user.email, user.name || '').catch((err) =>
    console.error('[Admin] Failed to send account approval email:', err)
  );

  return NextResponse.json(user);
}