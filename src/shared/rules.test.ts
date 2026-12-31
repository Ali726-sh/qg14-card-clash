import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNumberedCardPool,
  canRequestAbility,
  canStartMatch,
  computeManualHp,
  dealUniqueCardSets,
  getAbilityDisplayStatus,
  isValidCardOrder,
  makeAbilityKey,
  projectMatchForRole,
  reorderList,
  validateNumberAssignments,
  verifyDisjointCardSets,
} from './rules';
import type { AbilityRequest, CardDef, MatchView } from './types';

function makeCards(count: number): CardDef[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `card-${idx + 1}`,
    cardNumber: idx + 1,
    nameEn: `Hero ${idx + 1}`,
    nameAr: `بطل ${idx + 1}`,
    animeId: 'anime-1',
    rarity: 'rare',
    attack: 500 + idx * 10,
    defense: 400 + idx * 10,
    element: 'flame',
    traitId: 'trait-1',
    abilityId: 'ab-1',
    artworkUrl: null,
    artStyleSeed: idx,
    enabled: true,
  }));
}

function makeBaseMatch(): MatchView {
  const cards = makeCards(60);
  return {
    id: 'm1',
    code: 'QG14-ABC',
    title: 'Finals',
    description: 'Test match',
    modeId: 'standard',
    totalRounds: 5,
    currentRound: 0,
    startingHp: 10,
    status: 'preparation',
    poolSize: 60,
    cardsRevealed: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    viewerRole: 'judge',
    players: {
      p1: {
        slot: 'p1',
        name: 'Akira',
        hp: 10,
        maxHp: 10,
        orderSaved: true,
        orderConfirmed: false,
        ready: false,
        connected: true,
        assignedCount: 30,
        selectedNumbers: Array.from({ length: 30 }, (_, i) => i + 1),
        assignedCardIds: cards.slice(0, 30).map((c) => c.id),
        orderedCardIds: cards.slice(0, 30).map((c) => c.id),
        cards: cards.slice(0, 30),
      },
      p2: {
        slot: 'p2',
        name: 'Ren',
        hp: 10,
        maxHp: 10,
        orderSaved: true,
        orderConfirmed: false,
        ready: false,
        connected: true,
        assignedCount: 30,
        assignedCardIds: cards.slice(30, 60).map((c) => c.id),
        orderedCardIds: cards.slice(30, 60).map((c) => c.id),
        cards: cards.slice(30, 60),
      },
    },
    rounds: [],
    abilityRequests: [],
    usedAbilityKeys: [],
    events: [
      {
        id: 'e1',
        matchId: 'm1',
        type: 'order_saved',
        actorRole: 'p1',
        actorName: 'Akira',
        timestamp: '2026-01-01T00:01:00.000Z',
        summaryEn: 'P1 saved order',
        summaryAr: 'حفظ اللاعب 1 الترتيب',
      },
    ],
    accessLinks: {
      judgePath: '/#role=judge&token=secret-j',
      p1Path: '/#role=p1&token=secret-p1',
      p2Path: '/#role=p2&token=secret-p2',
    },
  };
}

test('deals 30 unique non-overlapping cards to each player', () => {
  const cards = makeCards(64);
  const { p1CardIds, p2CardIds } = dealUniqueCardSets(cards, 30);
  assert.equal(p1CardIds.length, 30);
  assert.equal(p2CardIds.length, 30);
  assert.equal(verifyDisjointCardSets(p1CardIds, p2CardIds), true);
  assert.throws(() => dealUniqueCardSets(cards.slice(0, 40), 30));
});

test('validates card order permutations and drag-and-drop reordering', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.equal(isValidCardOrder(ids, ['d', 'a', 'c', 'b']), true);
  assert.equal(isValidCardOrder(ids, ['a', 'a', 'c', 'd']), false);
  assert.equal(isValidCardOrder(ids, ['a', 'b', 'c']), false);
  assert.deepEqual(reorderList(ids, 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(reorderList(ids, 3, 1), ['a', 'd', 'b', 'c']);
});

test('judge sees card numbers only before match starts, never cards or names', () => {
  const m = makeBaseMatch();
  const judgeView = projectMatchForRole(m, 'judge');
  assert.equal(judgeView.players.p1.cards, undefined);
  assert.equal(judgeView.players.p1.orderedCardIds, undefined);
  assert.equal(judgeView.players.p1.cardSlots?.length, 30);
  assert.equal(judgeView.players.p1.cardSlots?.[0].slotNumber, 1);
  assert.equal(judgeView.players.p2.cardSlots?.length, 30);
  assert.ok(judgeView.accessLinks?.p1Path);
});

test('players cannot view opponent cards, private order, or access links', () => {
  const m = makeBaseMatch();
  const p1View = projectMatchForRole(m, 'p1');
  assert.equal(p1View.players.p1.cards?.length, 30);
  assert.equal(p1View.players.p2.cards, undefined);
  assert.equal(p1View.players.p2.orderedCardIds, undefined);
  assert.equal(p1View.accessLinks, undefined);

  const p2View = projectMatchForRole(m, 'p2');
  assert.equal(p2View.players.p2.cards?.length, 30);
  assert.equal(p2View.players.p1.cards, undefined);
  assert.equal(p2View.events.length, 0);
});

test('manual HP adjustment clamps safely without auto-ending match', () => {
  assert.equal(computeManualHp(10, -2), 8);
  assert.equal(computeManualHp(1, -5), 0);
  assert.equal(computeManualHp(10, 3), 13);
});

test('ability request validation supports reject-and-retry and single-use after approval', () => {
  const rejectedReq: AbilityRequest = {
    id: 'r1',
    matchId: 'm1',
    playerSlot: 'p1',
    playerName: 'Akira',
    cardId: 'card-1',
    cardNameEn: 'Hero 1',
    cardNameAr: 'بطل 1',
    abilityId: 'ab-1',
    abilityNameEn: 'Burst',
    abilityNameAr: 'انفجار',
    abilityDescriptionEn: 'Power surge',
    abilityDescriptionAr: 'زيادة القوة',
    roundNumber: 1,
    status: 'rejected',
    requestedAt: '2026-01-01T00:10:00.000Z',
  };

  // Rejected ability stays usable so player can request again
  assert.equal(
    canRequestAbility({
      matchStatus: 'active',
      playerSlot: 'p1',
      cardId: 'card-1',
      abilityId: 'ab-1',
      ownedCardIds: ['card-1'],
      usedAbilityKeys: [],
      existingRequests: [rejectedReq],
    }).allowed,
    true
  );

  // Pending request blocks duplicate request
  const pendingReq: AbilityRequest = { ...rejectedReq, id: 'r2', status: 'pending' };
  assert.equal(
    canRequestAbility({
      matchStatus: 'active',
      playerSlot: 'p1',
      cardId: 'card-1',
      abilityId: 'ab-1',
      ownedCardIds: ['card-1'],
      usedAbilityKeys: [],
      existingRequests: [pendingReq],
    }).allowed,
    false
  );

  // Approved ability marks key used and blocks second activation
  const usedKey = makeAbilityKey('p1', 'card-1', 'ab-1');
  assert.equal(
    canRequestAbility({
      matchStatus: 'active',
      playerSlot: 'p1',
      cardId: 'card-1',
      abilityId: 'ab-1',
      ownedCardIds: ['card-1'],
      usedAbilityKeys: [usedKey],
      existingRequests: [pendingReq],
    }).allowed,
    false
  );
  assert.equal(
    getAbilityDisplayStatus({
      playerSlot: 'p1',
      cardId: 'card-1',
      abilityId: 'ab-1',
      usedAbilityKeys: [usedKey],
      requests: [pendingReq],
    }),
    'used'
  );
});

test('match cannot start until cards are revealed and both players declare ready', () => {
  const m = makeBaseMatch();
  m.cardsRevealed = false;
  m.players.p1.ready = true;
  m.players.p2.ready = true;
  assert.equal(canStartMatch(m).allowed, false);

  m.cardsRevealed = true;
  m.players.p1.ready = false;
  m.players.p2.ready = false;
  assert.equal(canStartMatch(m).allowed, false);
  m.players.p1.ready = true;
  assert.equal(canStartMatch(m).allowed, false);
  m.players.p2.ready = true;
  assert.equal(canStartMatch(m).allowed, true);
});

test('numbered card pool shuffles uniquely and validates non-overlapping round selections', () => {
  const pool = buildNumberedCardPool(makeCards(20), 5);
  assert.equal(pool.length, 20);
  assert.equal(new Set(pool.map((e) => e.cardId)).size, 20);
  assert.equal(pool[0].number, 1);
  assert.equal(pool[19].number, 20);
  assert.throws(() => buildNumberedCardPool(makeCards(8), 5));

  assert.equal(
    validateNumberAssignments({
      poolSize: 20,
      totalRounds: 3,
      p1Numbers: [1, 5, 9],
      p2Numbers: [2, 6, 10],
      requireExact: true,
    }).valid,
    true
  );
  assert.equal(
    validateNumberAssignments({
      poolSize: 20,
      totalRounds: 3,
      p1Numbers: [1, 5, 9],
      p2Numbers: [5, 6, 10],
      requireExact: true,
    }).valid,
    false
  );
  assert.equal(
    validateNumberAssignments({
      poolSize: 20,
      totalRounds: 3,
      p1Numbers: [1, 5],
      p2Numbers: [2, 6, 10],
      requireExact: true,
    }).valid,
    false
  );
  assert.equal(
    validateNumberAssignments({
      poolSize: 20,
      totalRounds: 3,
      p1Numbers: [1, 21],
      p2Numbers: [2],
      requireExact: false,
    }).valid,
    false
  );
});

test('hides all card details from players and judge until cardsRevealed is true', () => {
  const m = makeBaseMatch();
  m.cardsRevealed = false;
  m.players.p1.selectedNumbers = [3, 7, 11];
  m.players.p2.selectedNumbers = [4, 8, 12];

  const p1View = projectMatchForRole(m, 'p1');
  assert.equal(p1View.players.p1.cards, undefined);
  assert.equal(p1View.players.p1.assignedCardIds, undefined);
  assert.equal(p1View.players.p1.orderedCardIds, undefined);
  assert.deepEqual(p1View.players.p1.selectedNumbers, [3, 7, 11]);
  assert.equal(p1View.players.p2.selectedNumbers, undefined);

  const judgeView = projectMatchForRole(m, 'judge');
  assert.equal(judgeView.players.p1.cards, undefined);
  assert.deepEqual(judgeView.players.p1.selectedNumbers, [3, 7, 11]);
  assert.deepEqual(judgeView.players.p2.selectedNumbers, [4, 8, 12]);
});
