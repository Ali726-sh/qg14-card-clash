import type {
  AbilityDisplayStatus,
  AbilityRequest,
  CardDef,
  CardNumberSlot,
  MatchStatus,
  MatchView,
  PlayerSlot,
  UserRole,
} from './types';

export function makeAbilityKey(playerSlot: PlayerSlot, cardId: string, abilityId: string): string {
  return `${playerSlot}:${cardId}:${abilityId}`;
}

export function shuffleWithSeed<T>(items: T[], randomFn: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface NumberedPoolEntry {
  number: number;
  cardId: string;
}

/**
 * Shuffles all enabled cards into a secret numbered pool (#1..#N) for judge number selection.
 */
export function buildNumberedCardPool(
  enabledCards: CardDef[],
  totalRounds: number,
  randomFn: () => number = Math.random
): NumberedPoolEntry[] {
  const uniqueIds = Array.from(new Set(enabledCards.filter((c) => c.enabled).map((c) => c.id)));
  const needed = totalRounds * 2;
  if (uniqueIds.length < needed) {
    throw new Error(
      `Need at least ${needed} enabled unique cards for ${totalRounds} rounds, found ${uniqueIds.length}.`
    );
  }
  const shuffled = shuffleWithSeed(uniqueIds, randomFn);
  return shuffled.map((cardId, idx) => ({
    number: idx + 1,
    cardId,
  }));
}

/**
 * Validates judge-assigned card numbers for Player 1 and Player 2:
 * - all numbers must be integers in 1..poolSize
 * - no duplicates within or across players
 * - at most `totalRounds` per player (or exactly `totalRounds` when revealing)
 */
export function validateNumberAssignments(params: {
  poolSize: number;
  totalRounds: number;
  p1Numbers: number[];
  p2Numbers: number[];
  requireExact?: boolean;
}): { valid: boolean; reason?: string } {
  const { poolSize, totalRounds, p1Numbers, p2Numbers, requireExact = false } = params;

  const checkOne = (nums: number[], label: string): string | null => {
    if (requireExact && nums.length !== totalRounds) {
      return `${label} must have exactly ${totalRounds} numbers selected (currently ${nums.length}).`;
    }
    if (nums.length > totalRounds) {
      return `${label} cannot have more than ${totalRounds} numbers.`;
    }
    const seen = new Set<number>();
    for (const n of nums) {
      if (!Number.isInteger(n) || n < 1 || n > poolSize) {
        return `Invalid card number ${n} for ${label}. Must be between 1 and ${poolSize}.`;
      }
      if (seen.has(n)) {
        return `Duplicate card number #${n} for ${label}.`;
      }
      seen.add(n);
    }
    return null;
  };

  const err1 = checkOne(p1Numbers, 'Player 1');
  if (err1) return { valid: false, reason: err1 };
  const err2 = checkOne(p2Numbers, 'Player 2');
  if (err2) return { valid: false, reason: err2 };

  const p1Set = new Set(p1Numbers);
  for (const n of p2Numbers) {
    if (p1Set.has(n)) {
      return { valid: false, reason: `Card number #${n} cannot be assigned to both players.` };
    }
  }
  return { valid: true };
}

/**
 * Deals `perPlayer` unique cards to Player 1 and Player 2 with zero overlap.
 */
export function dealUniqueCardSets(
  enabledCards: CardDef[],
  perPlayer: number = 30,
  randomFn: () => number = Math.random
): { p1CardIds: string[]; p2CardIds: string[] } {
  const uniqueIds = Array.from(new Set(enabledCards.filter((c) => c.enabled).map((c) => c.id)));
  const needed = perPlayer * 2;
  if (uniqueIds.length < needed) {
    throw new Error(`Need at least ${needed} enabled unique cards, found ${uniqueIds.length}.`);
  }
  const shuffled = shuffleWithSeed(uniqueIds, randomFn);
  const p1CardIds = shuffled.slice(0, perPlayer);
  const p2CardIds = shuffled.slice(perPlayer, needed);
  return { p1CardIds, p2CardIds };
}

/**
 * Verifies that two player card sets contain no duplicates within or between them.
 */
export function verifyDisjointCardSets(p1Ids: string[], p2Ids: string[]): boolean {
  const s1 = new Set(p1Ids);
  const s2 = new Set(p2Ids);
  if (s1.size !== p1Ids.length || s2.size !== p2Ids.length) return false;
  for (const id of s1) {
    if (s2.has(id)) return false;
  }
  return true;
}

/**
 * Validates that a submitted card order is a permutation of the assigned cards.
 */
export function isValidCardOrder(assignedIds: string[], orderedIds: string[]): boolean {
  if (assignedIds.length !== orderedIds.length) return false;
  const expected = new Set(assignedIds);
  const seen = new Set<string>();
  for (const id of orderedIds) {
    if (!expected.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return seen.size === expected.size;
}

/**
 * Moves a card from `fromIndex` to `toIndex` cleanly without mutating input.
 */
export function reorderList<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Computes manual HP change. Never auto-ends the match even when HP reaches 0.
 */
export function computeManualHp(
  currentHp: number,
  delta: number,
  minHp: number = 0,
  maxHp: number = 99
): number {
  const candidate = Math.round(currentHp + delta);
  if (candidate < minHp) return minHp;
  if (candidate > maxHp) return maxHp;
  return candidate;
}

/**
 * Checks whether a card/ability can be requested by a player in the given round.
 */
export function canRequestAbility(params: {
  matchStatus: MatchStatus;
  playerSlot: PlayerSlot;
  cardId: string;
  abilityId: string;
  ownedCardIds: string[];
  usedAbilityKeys: string[];
  existingRequests: AbilityRequest[];
}): { allowed: boolean; reason?: string } {
  const {
    matchStatus,
    playerSlot,
    cardId,
    abilityId,
    ownedCardIds,
    usedAbilityKeys,
    existingRequests,
  } = params;

  if (matchStatus !== 'active') {
    return { allowed: false, reason: 'Abilities can only be requested during an active match.' };
  }
  if (!ownedCardIds.includes(cardId)) {
    return { allowed: false, reason: 'Card does not belong to this player.' };
  }
  const key = makeAbilityKey(playerSlot, cardId, abilityId);
  if (usedAbilityKeys.includes(key)) {
    return { allowed: false, reason: 'This ability has already been approved and used.' };
  }
  const hasPending = existingRequests.some(
    (r) =>
      r.playerSlot === playerSlot &&
      r.cardId === cardId &&
      r.abilityId === abilityId &&
      r.status === 'pending'
  );
  if (hasPending) {
    return { allowed: false, reason: 'A request for this ability is already pending judge approval.' };
  }
  return { allowed: true };
}

/**
 * Resolves the display status for a card's ability without implying activation before approval.
 */
export function getAbilityDisplayStatus(params: {
  playerSlot: PlayerSlot;
  cardId: string;
  abilityId: string;
  usedAbilityKeys: string[];
  requests: AbilityRequest[];
}): AbilityDisplayStatus {
  const key = makeAbilityKey(params.playerSlot, params.cardId, params.abilityId);
  if (params.usedAbilityKeys.includes(key)) {
    return 'used';
  }
  const related = params.requests
    .filter(
      (r) =>
        r.playerSlot === params.playerSlot &&
        r.cardId === params.cardId &&
        r.abilityId === params.abilityId
    )
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  if (related.length === 0) return 'available';
  if (related[0].status === 'pending') return 'pending';
  if (related[0].status === 'approved') return 'approved';
  return 'rejected';
}

/**
 * Builds the numbers-only slot array visible to the Judge during pre-match preparation.
 */
export function buildJudgeCardSlots(
  count: number,
  confirmed: boolean,
  selectedNumbers?: number[]
): CardNumberSlot[] {
  if (selectedNumbers && selectedNumbers.length > 0) {
    return selectedNumbers.map((num) => ({
      slotNumber: num,
      assigned: true,
      status: confirmed ? 'locked' : 'assigned',
    }));
  }
  return Array.from({ length: count }, (_, idx) => ({
    slotNumber: idx + 1,
    assigned: true,
    status: confirmed ? 'locked' : 'assigned',
  }));
}

/**
 * Enforces strict server-side privacy projection before sending match data to any role:
 * - Before `cardsRevealed`: NO role (not even P1/P2/Judge) sees card names, artwork, IDs, or stats.
 *   Everyone only sees the safe `numberPoolStatus` showing which numbers are assigned to P1/P2.
 * - After `cardsRevealed` (during `preparation`):
 *   - Player 1 ONLY sees Player 1's revealed `totalRounds` cards & private ordering.
 *   - Player 2 ONLY sees Player 2's revealed `totalRounds` cards & private ordering.
 *   - Judge/Admin sees card NUMBERS ONLY (never artwork, names, stats, or ordering).
 * - Once match starts (`active`/`paused`/`completed`): opened rounds expose round cards.
 */
export function projectMatchForRole(
  rawMatch: MatchView,
  viewerRole: UserRole
): Omit<MatchView, 'accessLinks'> & { accessLinks?: MatchView['accessLinks'] } {
  const isStaff = viewerRole === 'judge' || viewerRole === 'admin';
  const matchStarted = rawMatch.status !== 'preparation';
  const cardsRevealed = rawMatch.cardsRevealed;

  const projectPlayer = (slot: PlayerSlot) => {
    const p = rawMatch.players[slot];
    const isSelf = viewerRole === slot;

    const base = {
      slot: p.slot,
      name: p.name,
      hp: p.hp,
      maxHp: p.maxHp,
      orderSaved: p.orderSaved,
      orderConfirmed: p.orderConfirmed,
      ready: p.ready,
      connected: p.connected,
      assignedCount: p.assignedCount,
      selectedNumbers: isSelf || isStaff ? [...(p.selectedNumbers ?? [])] : undefined,
    };

    if (isSelf) {
      if (!cardsRevealed) {
        // Strictly hide all card identities until the judge finishes assigning and reveals them
        return base;
      }
      return {
        ...base,
        assignedCardIds: p.assignedCardIds ? [...p.assignedCardIds] : undefined,
        orderedCardIds: p.orderedCardIds ? [...p.orderedCardIds] : undefined,
        cards: p.cards ? [...p.cards] : undefined,
      };
    }

    if (isStaff && !matchStarted) {
      return {
        ...base,
        cardSlots: buildJudgeCardSlots(
          cardsRevealed ? p.assignedCount : (p.selectedNumbers?.length ?? 0),
          p.orderConfirmed || cardsRevealed,
          p.selectedNumbers
        ),
      };
    }

    return base;
  };

  // Only expose round card details for rounds the Judge has actually opened when match has started
  const projectedRounds = matchStarted
    ? rawMatch.rounds.map((r) => ({ ...r }))
    : [];

  // Filter ability requests: players only see their own pending/rejected + approved (used) across match
  const projectedRequests = isStaff
    ? [...rawMatch.abilityRequests]
    : rawMatch.abilityRequests.filter(
        (req) => req.playerSlot === viewerRole || req.status === 'approved'
      );

  // Filter audit events so players never see private opponent ordering events
  const projectedEvents = isStaff
    ? [...rawMatch.events]
    : rawMatch.events.filter((ev) => {
        if (ev.type === 'order_saved' && ev.actorRole !== viewerRole) return false;
        return true;
      });

  return {
    id: rawMatch.id,
    code: rawMatch.code,
    title: rawMatch.title,
    description: rawMatch.description,
    modeId: rawMatch.modeId,
    totalRounds: rawMatch.totalRounds,
    currentRound: rawMatch.currentRound,
    startingHp: rawMatch.startingHp,
    status: rawMatch.status,
    poolSize: rawMatch.poolSize,
    cardsRevealed: rawMatch.cardsRevealed,
    numberPoolStatus: rawMatch.numberPoolStatus ? rawMatch.numberPoolStatus.map((e) => ({ ...e })) : undefined,
    createdAt: rawMatch.createdAt,
    startedAt: rawMatch.startedAt,
    completedAt: rawMatch.completedAt,
    winnerNote: rawMatch.winnerNote,
    viewerRole,
    players: {
      p1: projectPlayer('p1'),
      p2: projectPlayer('p2'),
    },
    rounds: projectedRounds,
    abilityRequests: projectedRequests,
    usedAbilityKeys: [...rawMatch.usedAbilityKeys],
    events: projectedEvents,
    accessLinks: isStaff ? rawMatch.accessLinks : undefined,
  };
}

export function canStartMatch(match: Pick<MatchView, 'status' | 'players' | 'cardsRevealed'>): {
  allowed: boolean;
  reason?: string;
} {
  if (match.status !== 'preparation') {
    return { allowed: false, reason: 'Match has already started.' };
  }
  if (!match.cardsRevealed) {
    return {
      allowed: false,
      reason: 'Judge must assign card numbers and reveal cards for ordering first.',
    };
  }
  if (!match.players.p1.ready || !match.players.p2.ready) {
    return { allowed: false, reason: 'Both players must confirm their order and declare readiness first.' };
  }
  return { allowed: true };
}
