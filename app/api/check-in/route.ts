import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendPushToTenantRole } from '@/lib/push';
import { guestTypeMaxScans } from '@/lib/guestTypes';
import {
  accumulatorFor,
  cardDisplayName,
  cardProgress,
  cardTotal,
  cardWhere,
  isCountUpCard,
} from '@/lib/checkInCards';
import { eventScopeWhere, canAccessEvent } from '@/lib/eventAccess';

// ─── Helper Functions ────────────────────────────────────────────────

function formatCheckInTime(date: Date): string {
  return date.toLocaleString('en-TZ', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Dar_es_Salaam',
  });
}

function getTimeUntil(date: Date): string {
  const diff = date.getTime() - new Date().getTime();
  if (diff <= 0) return 'now';

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''}`;
  }
  if (hours > 0) {
    return `${hours} hour${hours > 1 ? 's' : ''}${
      minutes > 0 ? ` and ${minutes} minute${minutes > 1 ? 's' : ''}` : ''
    }`;
  }
  return `${minutes} minute${minutes > 1 ? 's' : ''}`;
}

function getCheckInStartTime(
  eventDate: Date,
  customStartTime: Date | null
): Date {
  if (customStartTime) {
    return new Date(customStartTime);
  }

  const startTime = new Date(eventDate);
  startTime.setHours(0, 0, 0, 0);
  return startTime;
}

// ─── GET Handler ─────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const tenantId = (session.user as any).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Missing tenant context' }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get('eventId');

    if (!eventId) {
      return NextResponse.json({ error: 'Event ID required' }, { status: 400 });
    }

    // Verify the caller may access this event (tenant owner, or staff with a
    // grant row for this specific event).
    const canAccess = await canAccessEvent(session, eventId);
    if (!canAccess) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const guests = await prisma.guest.findMany({
      where: { eventId },
      select: {
        id: true,
        name: true,
        title: true,
        cardNumber: true,
        guestType: true,
        guestCount: true,
        checkInCount: true,
        checkedIn: true,
        checkedInAt: true,
        phone: true,
        routingChannel: true,
        createdAt: true,
        cardGroupId: true,
        checkInGroupId: true,
        groupTotal: true,
      },
      orderBy: { cardNumber: 'asc' },
    });

    return NextResponse.json(guests);
  } catch (error: any) {
    console.error('Error fetching guests:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch guests' },
      { status: 500 }
    );
  }
}

// ─── POST Handler ────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const tenantId = (session.user as { tenantId?: string }).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Missing tenant context' }, { status: 400 });
    }

    const guestIdFromQuery = req.nextUrl.searchParams.get('guestId');
    let guest = null;

    // ─── If guestId is provided directly ──────────────────────────────
    if (guestIdFromQuery) {
      // Scoped to the caller's events (staff: only explicitly granted events).
      guest = await prisma.guest.findFirst({
        where: { id: guestIdFromQuery, event: eventScopeWhere(session) },
      });
    } else {
      // ─── Parse request body ──────────────────────────────────────────
      let body;
      try {
        body = await req.json();
      } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
      }

      const { token, cardNumber } = body;

      // ─── Find by QR token (contains card number) ────────────────────
      if (token) {
        const scannedCardNumber = token.trim();
        if (scannedCardNumber) {
          guest = await prisma.guest.findFirst({
            where: { cardNumber: scannedCardNumber, event: eventScopeWhere(session) },
          });
        }
      }

      // ─── Find by manual card number entry ────────────────────────────
      if (!guest && cardNumber) {
        const cleanCardNumber = cardNumber.trim().padStart(5, '0');
        if (cleanCardNumber) {
          guest = await prisma.guest.findFirst({
            where: { cardNumber: cleanCardNumber, event: eventScopeWhere(session) },
          });
        }
      }

      // ─── Single event-level external QR (guests not imported) ─────────
      // A per-event code printed on physical cards for guests who have no
      // Guest row. It is never persisted or counted and is VALID on every
      // scan. Matched against Event.externalQrCode within the caller's scope.
      if (!guest) {
        const externalCode = (token?.trim() || cardNumber?.trim() || '');
        if (externalCode) {
          const externalEvent = await prisma.event.findFirst({
            where: { externalQrCode: externalCode, ...eventScopeWhere(session) },
            select: { id: true, name: true, date: true, checkInStartTime: true },
          });

          if (externalEvent) {
            const availableAt = getCheckInStartTime(
              externalEvent.date,
              externalEvent.checkInStartTime
            );

            if (new Date() < availableAt) {
              return NextResponse.json(
                {
                  error: `Check-in will be available at ${formatCheckInTime(availableAt)} (${getTimeUntil(availableAt)} from now)`,
                  availableAt: availableAt.toISOString(),
                },
                { status: 403 }
              );
            }

            sendPushToTenantRole(tenantId, 'CLIENT', {
              title: 'External QR scanned',
              body: `An external card was scanned for ${externalEvent.name}.`,
              url: '/client/staff',
            }).catch(() => {});

            return NextResponse.json({
              success: true,
              message: `Valid — external card for ${externalEvent.name}. Unlimited scans.`,
              guest: {
                id: `external-${externalEvent.id}`,
                name: externalEvent.name,
                title: null,
                cardNumber: externalCode,
                guestType: 'SINGLE',
                guestCount: null,
                checkInCount: 1,
                maxCheckIns: 1,
                fullyCheckedIn: true,
                checkedIn: true,
                sharedGroup: false,
                groupCard: false,
                remainingCheckIns: 0,
                groupMembers: [],
                external: true,
              },
            });
          }
        }
      }

      if (!guest) {
        return NextResponse.json(
          { error: 'Guest not found. Please check the card number.' },
          { status: 404 }
        );
      }
    }

    if (!guest) {
      return NextResponse.json({ error: 'Guest not found' }, { status: 404 });
    }

    let checkInGuest = guest;
    let groupMembers: any[] = [];
    const where = cardWhere(guest, guest.eventId);
    if (where) {
      groupMembers = await prisma.guest.findMany({
        where,
        orderBy: { createdAt: 'asc' },
      });
    }

    const countUp = isCountUpCard(guest);
    const isCardGroup = countUp || groupMembers.length > 1;
    const groupTotal = cardTotal(guest, groupMembers.length || 1);
    const groupLabel = cardDisplayName(guest, groupTotal);
    let progress = cardProgress(guest, groupMembers, groupTotal);

    if (isCardGroup) {
      if (progress.remaining <= 0) {
        return NextResponse.json(
          {
            error: `${groupLabel} has already checked in all ${groupTotal} guests.`,
            checkedIn: true,
            checkInCount: progress.count,
            maxCheckIns: groupTotal,
            remainingCheckIns: 0,
            groupCard: true,
            groupTotal,
          },
          { status: 400 }
        );
      }
      checkInGuest = countUp
        ? accumulatorFor(groupMembers) ?? guest
        : groupMembers.find((m) => (m.checkInCount || 0) < 1) ?? guest;
    }

    // ─── TIME VALIDATION: Check if event has started ──────────────────
    const event = await prisma.event.findFirst({
      where: { id: checkInGuest.eventId, ...eventScopeWhere(session) },
      select: {
        id: true,
        name: true,
        date: true,
        checkInStartTime: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found for this account.' },
        { status: 404 }
      );
    }

    const checkInAvailableAt = getCheckInStartTime(
      event.date,
      event.checkInStartTime
    );

    const now = new Date();

    if (now < checkInAvailableAt) {
      const timeUntil = getTimeUntil(checkInAvailableAt);
      const formattedTime = formatCheckInTime(checkInAvailableAt);
      return NextResponse.json(
        {
          error: `Check-in will be available at ${formattedTime} (${timeUntil} from now)`,
          availableAt: checkInAvailableAt.toISOString(),
        },
        { status: 403 }
      );
    }

    const maxCheckIns = isCardGroup
      ? countUp
        ? groupTotal
        : 1
      : guestTypeMaxScans(checkInGuest.guestType, checkInGuest.groupTotal ?? checkInGuest.guestCount);
    const currentCount = checkInGuest.checkInCount || 0;

    if (currentCount >= maxCheckIns || progress.remaining <= 0) {
      return NextResponse.json(
        {
          error: isCardGroup
            ? `${groupLabel} has already checked in all ${groupTotal} guests.`
            : `Guest already checked in ${currentCount} time${currentCount > 1 ? 's' : ''}. Maximum: ${maxCheckIns}`,
          checkedIn: true,
          checkInCount: progress.count,
          maxCheckIns,
          remainingCheckIns: progress.remaining,
          groupCard: isCardGroup,
          groupTotal: isCardGroup ? groupTotal : undefined,
        },
        { status: 400 }
      );
    }

    const newCount = currentCount + 1;
    const nextProgress = {
      count: progress.count + 1,
      total: progress.total,
      remaining: Math.max(0, progress.remaining - 1),
    };
    const isFullyCheckedIn = nextProgress.remaining <= 0;

    const claimed = await prisma.guest.updateMany({
      where: { id: checkInGuest.id, checkInCount: currentCount },
      data: {
        checkInCount: newCount,
        checkedIn: isCardGroup ? isFullyCheckedIn : newCount >= maxCheckIns,
        checkedInAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      return NextResponse.json(
        { error: 'This card was just checked in by another device. Please scan again.' },
        { status: 409 }
      );
    }

    const updated = await prisma.guest.findUniqueOrThrow({ where: { id: checkInGuest.id } });
    const nextMembers = groupMembers.map((m) =>
      m.id === updated.id ? { ...m, checkInCount: updated.checkInCount } : m
    );
    progress = isCardGroup
      ? cardProgress(updated, nextMembers, groupTotal)
      : {
          count: updated.checkInCount || 0,
          total: maxCheckIns,
          remaining: Math.max(0, maxCheckIns - (updated.checkInCount || 0)),
        };
    const reportTotal = progress.total;
    const reportCompleted = progress.count;

    // ─── Notify the tenant owner(s) of the check-in (fire & forget) ──
    const fullName = updated.title ? `${updated.title} ${updated.name}` : updated.name;
    sendPushToTenantRole((session.user as any).tenantId, 'CLIENT', {
      title: `${fullName} checked in`,
      body: isCardGroup
        ? `${groupLabel}: ${reportCompleted}/${reportTotal} checked in, ${progress.remaining} remaining (${event.name}).`
        : isFullyCheckedIn
          ? `${fullName} has fully checked in to ${event.name} (${newCount}/${maxCheckIns}).`
          : `${fullName} checked in to ${event.name} (${newCount}/${maxCheckIns}).`,
      url: '/client/dashboard',
      type: 'success',
      sound: true,
    }).catch(() => {});

    // ─── If called with guestId, redirect to success page ─────────────
    if (guestIdFromQuery) {
      return NextResponse.redirect(
        new URL(`/check-in/success?name=${encodeURIComponent(guest.name)}`, req.url)
      );
    }

    // ─── Success Response ──────────────────────────────────────────────
    return NextResponse.json(
      {
        success: true,
        guest: {
          id: updated.id,
          name: updated.name,
          cardNumber: updated.cardNumber,
          guestType: updated.guestType || 'SINGLE',
          guestCount: updated.groupTotal ?? updated.guestCount ?? null,
          checkInCount: reportCompleted,
          maxCheckIns: reportTotal,
          fullyCheckedIn: isFullyCheckedIn,
          checkedInAt: updated.checkedInAt,
          sharedGroup: isCardGroup && !countUp,
          groupCard: isCardGroup,
          groupLabel: isCardGroup ? groupLabel : undefined,
          groupTotal: isCardGroup ? groupTotal : undefined,
          remainingCheckIns: progress.remaining,
          cardGroupId: updated.cardGroupId,
          checkInGroupId: updated.checkInGroupId,
          groupMembers: isCardGroup && !countUp
            ? nextMembers.map((m: any) => ({
                id: m.id,
                name: m.title ? `${m.title} ${m.name}` : m.name,
                checkedIn: (m.checkInCount || 0) >= 1,
              }))
            : [],
        },
        message: isCardGroup
          ? `${groupLabel}: ${reportCompleted}/${reportTotal} guests checked in — ${progress.remaining} remaining.`
          : isFullyCheckedIn
            ? `${updated.name} fully checked in (${newCount}/${maxCheckIns})`
            : `${updated.name} checked in (${newCount}/${maxCheckIns}) - ${maxCheckIns - newCount} more allowed`,
      },
      {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    );
  } catch (error: any) {
    console.error('Check‑in error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}