// app/api/guests/import/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authGuard';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { randomBytes } from 'crypto';
import { normalizePhone } from '@/lib/phone';
import { parseGuestType, cardGroupIdCount, normalizeGuestTitle } from '@/lib/guestTypes';

// ─── Helper: Generate a unique random card number ──────────────────────
async function generateUniqueCardNumber(eventId: string, reservedNumbers?: Set<string>): Promise<string> {
  const existingGuests = await prisma.guest.findMany({
    where: { eventId },
    select: { cardNumber: true },
  });

  const existingNumbers = new Set([
    ...existingGuests
      .map(g => g.cardNumber)
      .filter((num): num is string => num !== null),
    ...(reservedNumbers ?? []),
  ]);
  const reserve = (num: string) => {
    existingNumbers.add(num);
    reservedNumbers?.add(num);
    return num;
  };

  // Try up to 100 times to find a unique random number
  for (let attempt = 0; attempt < 100; attempt++) {
    // Generate random 5-digit number (10000 - 99999)
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    const cardNumber = randomNum.toString().padStart(5, '0');
    
    if (!existingNumbers.has(cardNumber)) {
      return reserve(cardNumber);
    }
  }

  // Fallback: use timestamp-based unique number
  const timestamp = Date.now().toString().slice(-5);
  const fallbackNumber = timestamp.padStart(5, '0');
  
  // If even the fallback exists (unlikely), add a random suffix
  if (existingNumbers.has(fallbackNumber)) {
    const suffix = Math.floor(100 + Math.random() * 900).toString();
    return reserve((parseInt(fallbackNumber) + parseInt(suffix)).toString().padStart(5, '0').slice(-5));
  }
  
  return reserve(fallbackNumber);
}

// ─── Helper: Check WhatsApp with rate limiting ──────────────────────────
// WhatsApp presence cannot be reliably detected ahead of time, so guests are
// defaulted to SMS. Keep this return value false to avoid auto-routing guests
// to WhatsApp; users can manually switch a guest (or all) to WhatsApp.
async function checkWhatsAppWithRetry(phone: string, retries = 2): Promise<{ hasWhatsApp: boolean; waId?: string; error?: string }> {
  return { hasWhatsApp: false };
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !['CLIENT', 'SUPER_ADMIN'].includes((session.user as any).role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { guests, eventId, detectWhatsApp = false, allowDuplicates = false } = await req.json();

    if (!guests || !Array.isArray(guests) || guests.length === 0 || !eventId) {
      return NextResponse.json({ error: 'Missing guests or eventId' }, { status: 400 });
    }

    const tenantId = (session.user as any).tenantId;

    const event = await prisma.event.findFirst({
      where: { id: eventId, tenantId },
      include: { tenant: { select: { bypassPayment: true, credits: true, creditsEnabled: true } } },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // ─── Validate phone numbers and normalize ──────────────────────────
    const validGuests: any[] = [];
    let invalidCount = 0;

    for (const g of guests) {
      if (g.phone) {
        const { normalized, isValid } = normalizePhone(g.phone);
        if (isValid) {
          validGuests.push({
            ...g,
            phone: normalized,
          });
        } else {
          invalidCount++;
          console.log(`Invalid phone: ${g.phone} (${g.name})`);
        }
      } else {
        invalidCount++;
      }
    }

    if (validGuests.length === 0) {
      return NextResponse.json({
        error: `No valid guest numbers found. ${invalidCount} entries had invalid phone numbers. Numbers must start with '+' and include the country code (e.g., +255712345678).`,
        invalidCount,
      }, { status: 400 });
    }

    // ─── Duplicate detection using phone ──────────────────────────────
    const phoneNumbers = validGuests.map((g: any) => g.phone);
    const existingGuests = await prisma.guest.findMany({
      where: {
        eventId,
        phone: { in: phoneNumbers },
      },
      select: { phone: true, name: true, routingChannel: true },
    });

    const existingPhones = new Set(existingGuests.map(g => g.phone));
    const duplicateGuests = validGuests.filter((g: any) => existingPhones.has(g.phone));
    const duplicateNames: string[] = duplicateGuests.map((g: any) => g.name);
    const duplicateList = duplicateGuests.map((g: any) => ({ name: g.name, phone: g.phone }));
    // The door only sees phones, so a repeated number is the signal we warn on.
    // When the user confirms "import anyway" we keep every valid row.
    const uniqueGuests = allowDuplicates
      ? validGuests
      : validGuests.filter((g: any) => !existingPhones.has(g.phone));

    if (uniqueGuests.length === 0) {
      return NextResponse.json({
        count: 0,
        skipped: validGuests.length,
        duplicateNames: duplicateNames.length ? duplicateNames : existingGuests.map(g => g.name),
        duplicates: duplicateList,
        allowDuplicates,
        invalidCount,
        message: `All valid guests are duplicates. No new guests added. (${invalidCount} invalid numbers skipped)`,
      });
    }

    // ─── Credit check (1 credit per guest; credits are now the only limit) ─
    const creditsDisabled = event.tenant?.creditsEnabled === false;
    if (!event.tenant?.bypassPayment || creditsDisabled) {
      const tenantCredits = creditsDisabled ? 0 : (event.tenant.credits ?? 0);
      if (tenantCredits < uniqueGuests.length) {
        const remaining = tenantCredits;
        return NextResponse.json({
          error: creditsDisabled
            ? "Your account's credits have been disabled by the admin. Please contact support to re-enable them."
            : `You don't have enough credits to import ${uniqueGuests.length} guests. You have ${remaining} credit${remaining === 1 ? '' : 's'} remaining. Request more credits from the admin to continue importing.`,
          needsCredits: !creditsDisabled,
          creditsDisabled,
          credits: remaining,
          needed: uniqueGuests.length,
          alreadyProcessed: 0,
        }, { status: 400 });
      }
    }

    // ─── Detect WhatsApp for each guest (if enabled) ──────────────────
    let whatsappCount = 0;
    let smsCount = 0;

    const guestsToInsert = [];
    const reservedNumbers = new Set<string>();
    const sharedGroupCardNumbers = new Map<string, string>();
    const sharedGroupIds = new Map<string, string>();

    const sortedGuests = [...uniqueGuests].sort((a, b) => {
      const aCard = a.cardNumber ? parseInt(a.cardNumber, 10) : 999999;
      const bCard = b.cardNumber ? parseInt(b.cardNumber, 10) : 999999;
      if (aCard !== 999999 && bCard !== 999999 && aCard !== bCard) {
        return aCard - bCard;
      }
      return a.name.localeCompare(b.name);
    });

    const sharedGroupSizes = new Map<string, number>();
    for (const g of sortedGuests) {
      const rawGroupId = typeof g.cardGroupId === 'string' ? g.cardGroupId.trim() : '';
      const parsed = parseGuestType(g.guestType);
      const isCountUp =
        parsed.type === 'GROUP' ||
        parsed.type === 'FAMILIA' ||
        parsed.type === 'WAKWE' ||
        cardGroupIdCount(rawGroupId) !== null;
      if (rawGroupId && !isCountUp) {
        sharedGroupSizes.set(rawGroupId, (sharedGroupSizes.get(rawGroupId) || 0) + 1);
      }
    }

    for (const g of sortedGuests) {
      let routingChannel = 'sms';

      if (detectWhatsApp && g.phone) {
        try {
          const result = await checkWhatsAppWithRetry(g.phone);
          if (result.hasWhatsApp) {
            routingChannel = 'whatsapp';
            whatsappCount++;
          } else {
            smsCount++;
          }
        } catch (error) {
          smsCount++;
          console.log(`WhatsApp check failed for ${g.name}:`, error);
        }
      } else {
        smsCount++;
      }

      const rawGroupId = typeof g.cardGroupId === 'string' ? g.cardGroupId.trim() : '';
      const parsed = parseGuestType(g.guestType);
      const labelCount = cardGroupIdCount(rawGroupId);
      const isCountUp =
        parsed.type === 'GROUP' ||
        parsed.type === 'FAMILIA' ||
        parsed.type === 'WAKWE' ||
        labelCount !== null;
      const count = parsed.count ?? labelCount;
      const isSharedGroup = rawGroupId.length > 0 && !isCountUp;

      let cardNumber: string;
      let checkInGroupId: string | null = null;
      let guestType = parsed.type;
      let guestCount: number | null = null;
      let groupTotal: number | null = null;
      let cardGroupId: string | null = null;

      if (isCountUp) {
        guestType =
          parsed.type === 'GROUP' || parsed.type === 'FAMILIA' || parsed.type === 'WAKWE'
            ? parsed.type
            : 'GROUP';
        guestCount = count;
        groupTotal = count;
        checkInGroupId = randomBytes(12).toString('hex');
        cardNumber = await generateUniqueCardNumber(eventId, reservedNumbers);
        cardGroupId = rawGroupId || null;
      } else if (isSharedGroup) {
        guestType = parsed.type === 'SINGLE' ? 'DOUBLE' : parsed.type;
        const size = Math.max(1, sharedGroupSizes.get(rawGroupId) || 1);
        guestCount = size;
        groupTotal = size;
        cardGroupId = rawGroupId;
        if (!sharedGroupIds.has(rawGroupId)) {
          sharedGroupIds.set(rawGroupId, randomBytes(12).toString('hex'));
          sharedGroupCardNumbers.set(
            rawGroupId,
            await generateUniqueCardNumber(eventId, reservedNumbers)
          );
        }
        checkInGroupId = sharedGroupIds.get(rawGroupId) ?? null;
        cardNumber = sharedGroupCardNumbers.get(rawGroupId)!;
      } else {
        cardNumber = await generateUniqueCardNumber(eventId, reservedNumbers);
      }

      guestsToInsert.push({
        name: g.name.trim(),
        phone: g.phone,
        title: normalizeGuestTitle(g.title),
        cardNumber,
        guestType,
        guestCount,
        groupTotal,
        checkInGroupId,
        cardGroupId,
        email: null,
        eventId,
        routingChannel,
        qrToken: randomBytes(16).toString('hex'),
      });
    }

    // ─── Insert guests in batches ──────────────────────────────────────
    const result = await prisma.guest.createMany({
      data: guestsToInsert,
      skipDuplicates: true,
    });

    // ─── Deduct 1 credit per guest successfully imported (skip if bypass) ─
    if (!event.tenant?.bypassPayment && event.tenant?.creditsEnabled !== false && result.count > 0) {
      await prisma.tenant.update({
        where: { id: event.tenantId },
        data: { credits: { decrement: result.count } },
      });
      await prisma.usageRecord.createMany({
        data: Array.from({ length: result.count }, () => ({
          tenantId: event.tenantId,
          eventId,
          channel: 'guest_add',
          cost: 1,
        })),
      });
    }

    // ─── Return response ──────────────────────────────────────────────
    const responseData: any = {
      count: result.count,
      skipped: validGuests.length - result.count,
      invalidCount,
      whatsappCount,
      smsCount,
      message: '',
    };

    if (duplicateNames.length > 0) {
      responseData.duplicateNames = duplicateNames;
      responseData.duplicates = duplicateList;
      responseData.allowDuplicates = allowDuplicates;
    }

    if (result.count > 0) {
      responseData.message = `✅ Imported ${result.count} guest${result.count > 1 ? 's' : ''}`;
      if (validGuests.length - result.count > 0) {
        responseData.message += `, skipped ${validGuests.length - result.count} duplicate${(validGuests.length - result.count) > 1 ? 's' : ''}`;
      }
      if (invalidCount > 0) {
        responseData.message += `, ${invalidCount} invalid number${invalidCount > 1 ? 's' : ''} skipped`;
      }
      if (detectWhatsApp) {
        responseData.message += `. ${whatsappCount} on WhatsApp, ${smsCount} on SMS.`;
      }
    } else {
      responseData.message = `No new guests imported (all ${validGuests.length} were duplicates${invalidCount > 0 ? `, ${invalidCount} invalid numbers` : ''})`;
    }

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error('Import error:', error);
    return NextResponse.json(
      { error: 'Server error: ' + (error.message || 'unknown') },
      { status: 500 }
    );
  }
}