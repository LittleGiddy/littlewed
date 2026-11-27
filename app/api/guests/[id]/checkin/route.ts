// app/api/check-in/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendPushToTenantRole } from '@/lib/push';
import { guestTypeMaxScans, guestRecordMaxScans } from '@/lib/guestTypes';
import {
  accumulatorFor,
  cardDisplayName,
  cardProgress,
  cardTotal,
  cardWhere,
  isCountUpCard,
  memberMaxScans,
} from '@/lib/checkInCards';
import { eventScopeWhere, canAccessEvent } from '@/lib/eventAccess';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { token, cardNumber } = await req.json();

    let guest = null;

    if (token) {
      const scannedCardNumber = token.trim();
      if (scannedCardNumber) {
        guest = await prisma.guest.findFirst({
          where: { cardNumber: scannedCardNumber, event: eventScopeWhere(session) },
        });
      }
    }

    if (!guest && cardNumber) {
      const cleanCardNumber = cardNumber.trim().padStart(5, '0');
      if (cleanCardNumber) {
        guest = await prisma.guest.findFirst({
          where: { cardNumber: cleanCardNumber, event: eventScopeWhere(session) },
        });
      }
    }

    if (!guest) {
      return NextResponse.json(
        { error: 'Guest not found. Please check the card number.' },
        { status: 404 }
      );
    }

    const event = await prisma.event.findFirst({
      where: { id: guest.eventId, ...eventScopeWhere(session) },
      select: { id: true, name: true },
    });
    if (!event) {
      return NextResponse.json(
        { error: 'Event not found for this account.' },
        { status: 404 }
      );
    }

    const where = cardWhere(guest, guest.eventId);
    const members = where
      ? await prisma.guest.findMany({ where, orderBy: { createdAt: 'asc' } })
      : [];
    const countUp = isCountUpCard(guest);
    const isCardGroup = countUp || members.length > 1;
    const groupTotal = cardTotal(guest, members.length || 1);
    const groupLabel = cardDisplayName(guest, groupTotal);
    const progress = cardProgress(guest, members, groupTotal);

    if (isCardGroup && progress.remaining <= 0) {
      return NextResponse.json(
        {
          error: `${groupLabel} has already checked in all ${groupTotal} guests.`,
          checkedIn: true,
          checkInCount: progress.count,
          maxCheckIns: groupTotal,
          remainingCheckIns: 0,
          groupCard: true,
        },
        { status: 400 }
      );
    }

    const maxCheckIns = isCardGroup
      ? countUp
        ? groupTotal
        : 1
      : guestTypeMaxScans(guest.guestType, guest.groupTotal ?? guest.guestCount);
    const target = isCardGroup
      ? countUp
        ? accumulatorFor(members) ?? guest
        : members.find((m) => (m.checkInCount || 0) < 1) ?? guest
      : guest;
    const currentCount = target.checkInCount || 0;

    if (currentCount >= maxCheckIns) {
      return NextResponse.json(
        {
          error: `Guest already checked in ${currentCount} time${currentCount > 1 ? 's' : ''}. Maximum: ${maxCheckIns}`,
          checkedIn: true,
          checkInCount: currentCount,
          maxCheckIns,
          remainingCheckIns: Math.max(0, maxCheckIns - currentCount),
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
    const fully = nextProgress.remaining <= 0;
    const claimed = await prisma.guest.updateMany({
      where: { id: target.id, checkInCount: currentCount },
      data: {
        checkInCount: newCount,
        checkedIn: isCardGroup ? fully : newCount >= maxCheckIns,
        checkedInAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      return NextResponse.json(
        { error: 'This card was just checked in by another device. Please scan again.' },
        { status: 409 }
      );
    }

    const updated = await prisma.guest.findUniqueOrThrow({ where: { id: target.id } });
    const tenantId = (session.user as any).tenantId;
    const fullName = updated.title ? `${updated.title} ${updated.name}` : updated.name;
    sendPushToTenantRole(tenantId, 'CLIENT', {
      title: `${fullName} checked in`,
      body: isCardGroup
        ? `${groupLabel}: ${nextProgress.count}/${nextProgress.total} checked in, ${nextProgress.remaining} remaining (${event.name}).`
        : `${fullName} checked in to ${event.name} (${newCount}/${maxCheckIns}).`,
      url: '/client/dashboard',
      type: 'success',
      sound: true,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      guest: {
        id: updated.id,
        name: updated.name,
        cardNumber: updated.cardNumber,
        guestType: updated.guestType || 'SINGLE',
        guestCount: updated.groupTotal ?? updated.guestCount ?? null,
        checkInCount: isCardGroup ? nextProgress.count : newCount,
        maxCheckIns: isCardGroup ? nextProgress.total : maxCheckIns,
        fullyCheckedIn: fully,
        checkedInAt: updated.checkedInAt,
        sharedGroup: isCardGroup && !countUp,
        groupCard: isCardGroup,
        groupLabel: isCardGroup ? groupLabel : undefined,
        groupTotal: isCardGroup ? groupTotal : undefined,
        remainingCheckIns: isCardGroup ? nextProgress.remaining : Math.max(0, maxCheckIns - newCount),
        cardGroupId: updated.cardGroupId,
        checkInGroupId: updated.checkInGroupId,
      },
      message: isCardGroup
        ? `${groupLabel}: ${nextProgress.count}/${nextProgress.total} guests checked in — ${nextProgress.remaining} remaining.`
        : fully
          ? `${guest.name} fully checked in (${newCount}/${maxCheckIns})`
          : `${guest.name} checked in (${newCount}/${maxCheckIns}) - ${maxCheckIns - newCount} more allowed`,
    });
  } catch (error: any) {
    console.error('Check‑in error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// ─── PATCH: Force check-in a specific guest ────────────────────────────
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const tenantId = (session.user as any).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'Missing tenant context' }, { status: 400 });
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const allGroup = body?.allGroup === true;
    const undo = body?.undo === true;

    const guest = await prisma.guest.findFirst({
      where: { id, event: eventScopeWhere(session) },
    });
    if (!guest) {
      return NextResponse.json({ error: 'Guest not found' }, { status: 404 });
    }

    const cardFilter = cardWhere(guest, guest.eventId);
    const groupMembers = cardFilter
      ? await prisma.guest.findMany({ where: cardFilter, orderBy: { createdAt: 'asc' } })
      : [];
    const groupSize = groupMembers.length;
    const countUp = isCountUpCard(guest);
    const isGroup = countUp || groupSize > 1;
    const groupTotal = cardTotal(guest, groupSize || 1);
    const groupLabel = cardDisplayName(guest, groupTotal);
    const guestMax = guestRecordMaxScans(guest, groupSize || 1);

    // ─── UNDO: step the last scan back ────────────────────────────────
    // Door staff scan fast and mis-scan. Undo only ever removes ONE scan from
    // ONE guest, so it can never silently clear a whole card or a WAKWE 30.
    if (undo) {
      const current = guest.checkInCount || 0;
      if (current <= 0) {
        return NextResponse.json(
          { error: `${guest.name} is not checked in - nothing to undo.` },
          { status: 400 }
        );
      }
      const reverted = await prisma.guest.update({
        where: { id: guest.id },
        data: {
          checkInCount: current - 1,
          // checkedIn is derived from the count, so it has to be recomputed
          // rather than simply cleared.
          checkedIn: current - 1 >= guestMax,
          checkedInAt: current - 1 > 0 ? guest.checkedInAt : null,
        },
      });
      const fullName = reverted.title ? `${reverted.title} ${reverted.name}` : reverted.name;
      sendPushToTenantRole(tenantId, 'CLIENT', {
        title: `Check-in undone: ${fullName}`,
        body: `${fullName} is back to ${reverted.checkInCount || 0}/${guestMax}.`,
        url: '/client/dashboard',
        type: 'info',
        sound: false,
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        undid: true,
        guest: {
          id: reverted.id,
          name: reverted.name,
          checkInCount: reverted.checkInCount || 0,
          maxCheckIns: guestMax,
          fullyCheckedIn: Boolean(reverted.checkedIn),
        },
        message: `Undid the last scan for ${fullName}`,
      });
    }

    // ─── FORCE: add exactly one scan per action ───────────────────────
    // A force is a correction for one person at the door, not a shortcut that
    // silently fills the whole card. DOUBLE and group cards therefore stay open
    // so the operator can confirm "Force Another?" for each remaining scan.
    if (body?.force === true) {
      const cardMembers = isGroup ? (groupMembers.length ? groupMembers : [guest]) : [guest];
      const cardTotal = isGroup ? groupTotal : guestMax;
      const memberMax = (member: typeof guest) => memberMaxScans(member, cardMembers, cardTotal);
      const cardCount = cardMembers.reduce((sum, member) => sum + (member.checkInCount || 0), 0);

      if (cardCount >= cardTotal) {
        return NextResponse.json(
          { error: `${guest.name} is already fully checked in - nothing to force.` },
          { status: 400 }
        );
      }

      // Prefer the selected guest while they still have a slot; otherwise move
      // to the next person on the card. This keeps a completed guest from being
      // force checked in again.
      const selectedMax = memberMax(guest);
      let target = (guest.checkInCount || 0) < selectedMax ? guest : null;
      if (!target) {
        target =
          cardMembers.find((member) => (member.checkInCount || 0) < memberMax(member)) ?? null;
      }
      if (!target) {
        return NextResponse.json(
          { error: `${guest.name} is already fully checked in - nothing to force.` },
          { status: 400 }
        );
      }

      const targetMax = memberMax(target);
      const newCount = (target.checkInCount || 0) + 1;
      const targetFully = newCount >= targetMax;
      const nextCardCount = cardCount + 1;
      const cardFully = nextCardCount >= cardTotal;
      const updated = await prisma.guest.update({
        where: { id: target.id },
        data: {
          checkInCount: newCount,
          checkedIn: isGroup ? cardFully : targetFully,
          checkedInAt: new Date(),
        },
      });

      const fullName = updated.title ? `${updated.title} ${updated.name}` : updated.name;
      sendPushToTenantRole(tenantId, 'CLIENT', {
        title: `${fullName} force checked in`,
        body: isGroup
          ? `${fullName} force checked in. ${nextCardCount}/${cardTotal} scans on the card are now in.`
          : `${fullName} force checked in (${newCount}/${targetMax}).`,
        url: '/client/dashboard',
        type: 'success',
        sound: true,
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        count: 1,
        force: true,
        message: isGroup
          ? `${fullName} force checked in. ${nextCardCount}/${cardTotal} on the card now checked in.`
          : `${fullName} force checked in (${newCount}/${targetMax})`,
        guest: {
          id: updated.id,
          name: updated.name,
          cardNumber: updated.cardNumber,
          guestType: updated.guestType || 'SINGLE',
          guestCount: updated.groupTotal ?? updated.guestCount ?? null,
          checkInCount: newCount,
          maxCheckIns: targetMax,
          fullyCheckedIn: isGroup ? cardFully : targetFully,
          checkedInAt: updated.checkedInAt,
          sharedGroup: isGroup && !countUp,
          groupCard: isGroup,
          groupLabel: isGroup ? groupLabel : undefined,
          groupTotal: isGroup ? groupTotal : undefined,
          remainingCheckIns: Math.max(0, cardTotal - nextCardCount),
          cardGroupId: updated.cardGroupId,
          checkInGroupId: updated.checkInGroupId,
        },
        updated: [
          {
            id: updated.id,
            name: updated.name,
            checkInCount: newCount,
            maxCheckIns: targetMax,
            fullyCheckedIn: isGroup ? cardFully : targetFully,
          },
        ],
        card: {
          fullyCheckedIn: cardFully,
          count: nextCardCount,
          total: cardTotal,
          remaining: Math.max(0, cardTotal - nextCardCount),
        },
      });
    }

    const selectedTargets = (allGroup || countUp) && isGroup
      ? groupMembers.length
        ? groupMembers
        : [guest]
      : [guest];
    const accumulatorId = accumulatorFor(groupMembers)?.id ?? guest.id;
    const targets = countUp
      ? [...selectedTargets].sort((a, b) =>
          a.id === accumulatorId ? -1 : b.id === accumulatorId ? 1 : 0
        )
      : selectedTargets;

    const updatedGuests = [];
    for (const target of targets) {
      const tMax = memberMaxScans(target, targets, groupTotal);
      const updated = await prisma.guest.update({
        where: { id: target.id },
        data: {
          checkedIn: true,
          checkInCount: tMax,
          checkedInAt: new Date(),
        },
      });
      updatedGuests.push(updated);
    }

    // ─── Notify the tenant owner(s) of the force check-in (fire & forget) ──
    const firstName = updatedGuests[0];
    const forceFullName = firstName.title ? `${firstName.title} ${firstName.name}` : firstName.name;
    const label =
      updatedGuests.length > 1
        ? `${updatedGuests.length} guests on the card`
        : forceFullName;
    // "Mark as Double" reuses this route, and a push that says "force checked in"
    // for a deliberate action reads like an error on the owner's phone.
    const viaDouble = body?.label === 'double';
    const viaGroup = body?.label === 'group';
    sendPushToTenantRole(tenantId, 'CLIENT', {
      title: viaDouble
        ? `${updatedGuests.length > 1 ? 'Card' : forceFullName} checked in together`
        : viaGroup
          ? `${updatedGuests.length > 1 ? 'Group card' : forceFullName} marked as arrived`
          : `${updatedGuests.length > 1 ? 'Card' : forceFullName} force checked in`,
      body: viaDouble
        ? `${label} marked as arrived in one go.`
        : viaGroup
          ? `${label} marked as arrived as a group in one go.`
          : `${label} has been force checked in.`,
      url: '/client/dashboard',
      type: 'success',
      sound: true,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      count: updatedGuests.length,
      message:
        updatedGuests.length > 1
          ? `${updatedGuests.length} guests force checked in`
          : `${firstName.name} force checked in`,
      guest: {
        id: firstName.id,
        name: firstName.name,
        cardNumber: firstName.cardNumber,
        guestType: firstName.guestType || 'SINGLE',
        guestCount: firstName.groupTotal ?? firstName.guestCount ?? null,
        checkInCount: firstName.checkInCount || 0,
        maxCheckIns: countUp
          ? groupTotal
          : firstName.checkInCount || guestRecordMaxScans(firstName, groupSize || 1),
        fullyCheckedIn: true,
        checkedInAt: firstName.checkedInAt,
        sharedGroup: isGroup && !countUp,
        groupCard: isGroup,
        groupLabel: isGroup ? groupLabel : undefined,
        groupTotal: isGroup ? groupTotal : undefined,
        remainingCheckIns: 0,
        cardGroupId: firstName.cardGroupId,
        checkInGroupId: firstName.checkInGroupId,
      },
      // Everyone the action touched, so the client can update the whole card in
      // one pass instead of refetching to discover the new state.
      updated: updatedGuests.map((g) => ({
        id: g.id,
        name: g.name,
        checkInCount: g.checkInCount || 0,
        maxCheckIns: g.checkInCount || guestRecordMaxScans(g, groupSize),
        fullyCheckedIn: Boolean(g.checkedIn),
      })),
    });
  } catch (error: any) {
    console.error('Force check-in error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// ─── GET: Get all guests for an event ──────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
        groupTotal: true,
        checkInGroupId: true,
        checkInCount: true,
        checkedIn: true,
        checkedInAt: true,
        phone: true,
        routingChannel: true,
        createdAt: true,
        cardGroupId: true,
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