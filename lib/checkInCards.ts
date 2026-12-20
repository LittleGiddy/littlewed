import {
  GUEST_TYPES,
  cardGroupIdCount,
  guestRecordMaxScans,
  guestTypeMaxScans,
  parseGuestType,
  type GuestTypeValue,
} from './guestTypes';

export interface CheckInCardGuest {
  id?: string;
  guestType?: string | null;
  guestCount?: number | null;
  groupTotal?: number | null;
  cardGroupId?: string | null;
  checkInGroupId?: string | null;
  checkInCount?: number | null;
  checkedIn?: boolean;
}

function positive(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : null;
}

export function cardIdentity(
  guest: Pick<CheckInCardGuest, 'checkInGroupId' | 'cardGroupId'>
): string | null {
  return guest.checkInGroupId || guest.cardGroupId || null;
}

export function isCountUpCard(guest: CheckInCardGuest): boolean {
  const type = guest.guestType?.toUpperCase();
  return (
    type === 'GROUP' ||
    type === 'FAMILIA' ||
    type === 'WAKWE' ||
    cardGroupIdCount(guest.cardGroupId) !== null
  );
}

export function cardTotal(guest: CheckInCardGuest, groupSize = 1): number {
  if (isCountUpCard(guest)) {
    return positive(guest.groupTotal) ?? positive(guest.guestCount) ?? cardGroupIdCount(guest.cardGroupId) ?? 1;
  }
  if (cardIdentity(guest) && groupSize > 1) return groupSize;
  return guestTypeMaxScans(guest.guestType, guest.groupTotal ?? guest.guestCount);
}

export function cardWhere(
  guest: CheckInCardGuest & { eventId?: string | null },
  eventId?: string | null
): Record<string, string> | null {
  const scopeEventId = eventId ?? guest.eventId;
  if (!scopeEventId) return null;
  if (guest.checkInGroupId) {
    return { eventId: scopeEventId, checkInGroupId: guest.checkInGroupId };
  }
  if (guest.cardGroupId) {
    return { eventId: scopeEventId, cardGroupId: guest.cardGroupId };
  }
  return null;
}

export function cardProgress(
  guest: CheckInCardGuest,
  members: CheckInCardGuest[],
  total = cardTotal(guest, members.length || 1)
): { count: number; total: number; remaining: number } {
  const count = members.length
    ? members.reduce((sum, member) => sum + (member.checkInCount || 0), 0)
    : guest.checkInCount || 0;
  return {
    count,
    total,
    remaining: Math.max(0, total - count),
  };
}

export function accumulatorFor<T extends CheckInCardGuest>(members: T[]): T | null {
  return members.length ? members[0] : null;
}

export function memberMaxScans(
  guest: CheckInCardGuest,
  members: CheckInCardGuest[],
  total = cardTotal(guest, members.length || 1)
): number {
  if (!isCountUpCard(guest)) {
    if (cardIdentity(guest) && members.length > 1) return 1;
    return guestTypeMaxScans(guest.guestType, guest.groupTotal ?? guest.guestCount);
  }
  const accumulator = accumulatorFor(members);
  if (!accumulator || accumulator.id === guest.id) return total;
  return 0;
}

export interface GuestHeadcountSummary {
  total: number;
  arrived: number;
  byType: Record<GuestTypeValue, number>;
}

export function summarizeGuestHeadcount(
  guests: CheckInCardGuest[]
): GuestHeadcountSummary {
  const byType = {} as Record<GuestTypeValue, number>;
  for (const type of GUEST_TYPES) byType[type] = 0;
  let total = 0;
  let arrived = 0;

  const add = (type: GuestTypeValue, people: number, arrivedPeople: number) => {
    byType[type] += people;
    total += people;
    arrived += arrivedPeople;
  };

  const cards = new Map<string, CheckInCardGuest[]>();
  const singles: CheckInCardGuest[] = [];

  for (const guest of guests) {
    const key = cardIdentity(guest);
    if (!key) {
      singles.push(guest);
      continue;
    }
    const members = cards.get(key);
    if (members) members.push(guest);
    else cards.set(key, [guest]);
  }

  for (const guest of singles) {
    const limit = guestTypeMaxScans(guest.guestType, guest.groupTotal ?? guest.guestCount);
    const counted = Math.max(0, guest.checkInCount || 0);
    const arrivedPeople = counted > 0 ? Math.min(counted, limit) : guest.checkedIn ? limit : 0;
    add(parseGuestType(guest.guestType).type, limit, arrivedPeople);
  }

  for (const members of cards.values()) {
    const lead = members[0];
    const limit = cardTotal(lead, members.length);
    const type = parseGuestType(lead.guestType).type;
    let arrivedPeople: number;

    if (isCountUpCard(lead)) {
      const counted = members.reduce(
        (sum, member) => sum + Math.max(0, member.checkInCount || 0),
        0
      );
      arrivedPeople =
        counted > 0
          ? Math.min(counted, limit)
          : members.some((member) => member.checkedIn)
            ? limit
            : 0;
    } else {
      arrivedPeople = Math.min(
        members.reduce((sum, member) => {
          const memberLimit = guestRecordMaxScans(member, members.length);
          const counted = Math.max(0, member.checkInCount || 0);
          return (
            sum +
            (counted > 0
              ? Math.min(counted, memberLimit)
              : member.checkedIn
                ? memberLimit
                : 0)
          );
        }, 0),
        limit
      );
    }

    add(type, limit, arrivedPeople);
  }

  return { total, arrived, byType };
}

export function isCardGroup(guest: CheckInCardGuest, groupSize = 1): boolean {
  return isCountUpCard(guest) || Boolean(cardIdentity(guest) && groupSize > 1);
}

export function cardDisplayName(guest: CheckInCardGuest, total?: number): string {
  if (guest.cardGroupId) return guest.cardGroupId;
  const count = total ?? cardTotal(guest, 1);
  return guest.guestType?.toUpperCase() === 'GROUP' ? `Group ${count}` : 'Card';
}
