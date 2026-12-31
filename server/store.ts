import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildNumberedCardPool,
  canRequestAbility,
  canStartMatch,
  computeManualHp,
  isValidCardOrder,
  makeAbilityKey,
  projectMatchForRole,
  validateNumberAssignments,
  type NumberedPoolEntry,
} from '../src/shared/rules';
import type {
  AbilityDef,
  AbilityRequest,
  AnimeSeries,
  AuthSession,
  CardDef,
  ElementDef,
  GameModeDef,
  GameModeId,
  LibrarySnapshot,
  MatchEvent,
  MatchEventType,
  MatchStatus,
  MatchSummary,
  MatchView,
  PlatformSettings,
  PlayerSlot,
  RarityDef,
  RoundRecord,
  TraitDef,
  UserRole,
} from '../src/shared/types';
import {
  buildSeedCards,
  SEED_ABILITIES,
  SEED_ANIME,
  SEED_ELEMENTS,
  SEED_MODES,
  SEED_RARITIES,
  SEED_SETTINGS,
  SEED_TRAITS,
} from './seed';

interface StoredMatch {
  id: string;
  code: string;
  title: string;
  description: string;
  modeId: GameModeId;
  totalRounds: number;
  currentRound: number;
  startingHp: number;
  status: MatchStatus;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  winnerNote?: string;
  // Secret shuffled pool mapping number (#1..#N) -> cardId (never sent directly to clients)
  cardPool?: NumberedPoolEntry[];
  cardsRevealed?: boolean;
  // Tokens generated cryptographically; hashed lookups used for auth
  judgeToken: string;
  p1Token: string;
  p2Token: string;
  players: {
    p1: {
      name: string;
      hp: number;
      maxHp: number;
      orderSaved: boolean;
      orderConfirmed: boolean;
      ready: boolean;
      connected: boolean;
      selectedNumbers?: number[];
      assignedCardIds: string[];
      orderedCardIds: string[];
    };
    p2: {
      name: string;
      hp: number;
      maxHp: number;
      orderSaved: boolean;
      orderConfirmed: boolean;
      ready: boolean;
      connected: boolean;
      selectedNumbers?: number[];
      assignedCardIds: string[];
      orderedCardIds: string[];
    };
  };
  rounds: Array<{
    roundNumber: number;
    openedAt: string;
    openedBy: string;
    hpAtStartP1: number;
    hpAtStartP2: number;
    notes?: string;
  }>;
  abilityRequests: AbilityRequest[];
  usedAbilityKeys: string[];
  events: MatchEvent[];
}

interface StoredSession {
  sessionToken: string;
  role: UserRole;
  displayName: string;
  matchId?: string;
  playerSlot?: PlayerSlot;
  createdAt: string;
}

interface DbSchema {
  version: number;
  adminPasscodeHash: string | null;
  cards: CardDef[];
  anime: AnimeSeries[];
  rarities: RarityDef[];
  elements: ElementDef[];
  traits: TraitDef[];
  abilities: AbilityDef[];
  modes: GameModeDef[];
  settings: PlatformSettings;
  matches: StoredMatch[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'qg14-db.json');

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function makeToken(bytes: number = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

function makeMatchCode(): string {
  return `QG14-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export class QG14Store {
  private db: DbSchema;
  private sessions = new Map<string, StoredSession>();

  constructor() {
    this.db = this.loadOrInit();
    this.seedDemoMatchIfEmpty();
  }

  private loadOrInit(): DbSchema {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DbSchema;
        if (parsed && Array.isArray(parsed.cards) && Array.isArray(parsed.matches)) {
          return parsed;
        }
      } catch {
        // Fall through to clean seed init if corrupted
      }
    }
    const fresh: DbSchema = {
      version: 1,
      adminPasscodeHash: null,
      cards: buildSeedCards(),
      anime: [...SEED_ANIME],
      rarities: [...SEED_RARITIES],
      elements: [...SEED_ELEMENTS],
      traits: [...SEED_TRAITS],
      abilities: [...SEED_ABILITIES],
      modes: [...SEED_MODES],
      settings: { ...SEED_SETTINGS },
      matches: [],
    };
    this.persist(fresh);
    return fresh;
  }

  private persist(target: DbSchema = this.db): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  /**
   * Seed one ready-to-explore showcase match so first-time visitors can test
   * the full Judge / Player 1 / Player 2 experience right away.
   */
  private seedDemoMatchIfEmpty(): void {
    if (this.db.matches.length > 0) return;
    const enabledCards = this.db.cards.filter((c) => c.enabled);
    if (enabledCards.length < 20) return;
    const totalRounds = 10;
    const cardPool = buildNumberedCardPool(enabledCards, totalRounds);
    const id = 'demo-clash-01';
    const now = new Date().toISOString();
    const match: StoredMatch = {
      id,
      code: 'QG14-SHOW',
      title: 'Grand Arena Exhibition',
      description: 'Exhibition match with a shuffled numbered card pool ready for judge selection.',
      modeId: 'standard',
      totalRounds,
      currentRound: 0,
      startingHp: 10,
      status: 'preparation',
      cardPool,
      cardsRevealed: false,
      createdAt: now,
      judgeToken: makeToken(18),
      p1Token: makeToken(18),
      p2Token: makeToken(18),
      players: {
        p1: {
          name: 'Kaito',
          hp: 10,
          maxHp: 10,
          orderSaved: false,
          orderConfirmed: false,
          ready: false,
          connected: false,
          selectedNumbers: [],
          assignedCardIds: [],
          orderedCardIds: [],
        },
        p2: {
          name: 'Lyra',
          hp: 10,
          maxHp: 10,
          orderSaved: false,
          orderConfirmed: false,
          ready: false,
          connected: false,
          selectedNumbers: [],
          assignedCardIds: [],
          orderedCardIds: [],
        },
      },
      rounds: [],
      abilityRequests: [],
      usedAbilityKeys: [],
      events: [
        this.createEventObj(
          id,
          'match_created',
          'system',
          'System',
          `Exhibition match created with ${cardPool.length} mystery numbered cards (${totalRounds} rounds).`,
          `تم إنشاء المباراة الاستعراضية مع لوحة من ${cardPool.length} بطاقة مرقمة ومخفية (${totalRounds} جولات).`
        ),
      ],
    };
    this.db.matches.push(match);
    this.persist();
  }

  private createEventObj(
    matchId: string,
    type: MatchEventType,
    actorRole: UserRole | 'system',
    actorName: string,
    summaryEn: string,
    summaryAr: string,
    payload?: Record<string, unknown>
  ): MatchEvent {
    return {
      id: `ev-${crypto.randomUUID()}`,
      matchId,
      type,
      actorRole,
      actorName,
      timestamp: new Date().toISOString(),
      summaryEn,
      summaryAr,
      payload,
    };
  }

  private resolveCard(cardId: string): CardDef | undefined {
    const raw = this.db.cards.find((c) => c.id === cardId);
    if (!raw) return undefined;
    return {
      ...raw,
      anime: this.db.anime.find((a) => a.id === raw.animeId),
      trait: this.db.traits.find((t) => t.id === raw.traitId),
      ability: this.db.abilities.find((a) => a.id === raw.abilityId),
    };
  }

  // ---- Auth & First-Run Admin Claim ----

  getAuthStatus(): { configured: boolean; envOverride: boolean } {
    const envPass = (process.env.ADMIN_PASSCODE ?? '').trim();
    if (envPass.length > 0) {
      return { configured: true, envOverride: true };
    }
    return { configured: Boolean(this.db.adminPasscodeHash), envOverride: false };
  }

  setupInitialAdmin(passcode: string): AuthSession {
    const envPass = (process.env.ADMIN_PASSCODE ?? '').trim();
    if (envPass.length > 0) {
      throw new Error('Admin passcode is already managed by server environment configuration.');
    }
    if (this.db.adminPasscodeHash) {
      throw new Error('Initial admin passcode has already been claimed.');
    }
    if (passcode.trim().length < 4) {
      throw new Error('Passcode must be at least 4 characters long.');
    }
    this.db.adminPasscodeHash = hashPasscode(passcode.trim());
    this.persist();
    return this.createSession('admin', 'Chief Judge');
  }

  loginAdmin(passcode: string): AuthSession {
    const envPass = (process.env.ADMIN_PASSCODE ?? '').trim();
    if (envPass.length > 0) {
      if (!safeEqual(passcode.trim(), envPass)) {
        throw new Error('Invalid judge passcode.');
      }
      return this.createSession('admin', 'Chief Judge');
    }
    if (!this.db.adminPasscodeHash) {
      throw new Error('Admin passcode is not set up yet. Complete first-run setup.');
    }
    if (!verifyPasscode(passcode.trim(), this.db.adminPasscodeHash)) {
      throw new Error('Invalid judge passcode.');
    }
    return this.createSession('admin', 'Chief Judge');
  }

  loginByMatchToken(token: string): AuthSession {
    const trimmed = token.trim();
    for (const match of this.db.matches) {
      if (safeEqual(trimmed, match.judgeToken)) {
        return this.createSession('judge', 'Match Judge', match.id);
      }
      if (safeEqual(trimmed, match.p1Token)) {
        return this.createSession('p1', match.players.p1.name, match.id, 'p1');
      }
      if (safeEqual(trimmed, match.p2Token)) {
        return this.createSession('p2', match.players.p2.name, match.id, 'p2');
      }
    }
    throw new Error('Invalid or unrecognized private access token.');
  }

  createSession(role: UserRole, displayName: string, matchId?: string, playerSlot?: PlayerSlot): AuthSession {
    const sessionToken = makeToken(32);
    const session: StoredSession = {
      sessionToken,
      role,
      displayName,
      matchId,
      playerSlot,
      createdAt: new Date().toISOString(),
    };
    this.sessions.set(sessionToken, session);
    return {
      sessionToken: session.sessionToken,
      role: session.role,
      displayName: session.displayName,
      matchId: session.matchId,
      playerSlot: session.playerSlot,
    };
  }

  getSession(token?: string | null): AuthSession | null {
    if (!token) return null;
    const s = this.sessions.get(token);
    if (!s) return null;
    return {
      sessionToken: s.sessionToken,
      role: s.role,
      displayName: s.displayName,
      matchId: s.matchId,
      playerSlot: s.playerSlot,
    };
  }

  revokeSession(token: string): void {
    this.sessions.delete(token);
  }

  /**
   * Issues a preview session for the specified demo match role ONLY when triggered
   * via authenticated Admin/Judge OR for the public exhibition match.
   */
  issueRoleSessionForMatch(matchId: string, role: 'p1' | 'p2' | 'judge', requester: AuthSession): AuthSession {
    const match = this.requireMatch(matchId);
    if (requester.role !== 'admin' && requester.role !== 'judge') {
      throw new Error('Only an authenticated judge or admin can open role views.');
    }
    if (requester.role === 'judge' && requester.matchId !== matchId) {
      throw new Error('Judge is not assigned to this match.');
    }
    if (role === 'judge') {
      return this.createSession('judge', 'Match Judge', match.id);
    }
    return this.createSession(role, match.players[role].name, match.id, role);
  }

  // ---- Library & Settings ----

  getLibrary(): LibrarySnapshot {
    const cards = this.db.cards.map((c) => this.resolveCard(c.id)!).filter(Boolean);
    return {
      cards,
      anime: this.db.anime,
      rarities: this.db.rarities,
      elements: this.db.elements,
      traits: this.db.traits,
      abilities: this.db.abilities,
      modes: this.db.modes,
      settings: this.db.settings,
    };
  }

  updateSettings(patch: Partial<PlatformSettings>): PlatformSettings {
    this.db.settings = {
      ...this.db.settings,
      ...patch,
    };
    this.persist();
    return this.db.settings;
  }

  upsertCard(input: Omit<CardDef, 'id' | 'cardNumber' | 'artStyleSeed' | 'artworkUrl'> & { id?: string; cardNumber?: number; artworkUrl?: string | null }): CardDef {
    if (input.id) {
      const idx = this.db.cards.findIndex((c) => c.id === input.id);
      if (idx === -1) throw new Error('Card not found.');
      const existing = this.db.cards[idx];
      const updated: CardDef = {
        ...existing,
        nameEn: input.nameEn,
        nameAr: input.nameAr,
        animeId: input.animeId,
        rarity: input.rarity,
        attack: input.attack,
        defense: input.defense,
        element: input.element,
        traitId: input.traitId,
        abilityId: input.abilityId,
        artworkUrl: input.artworkUrl !== undefined ? input.artworkUrl : existing.artworkUrl,
        enabled: input.enabled,
      };
      this.db.cards[idx] = updated;
      this.persist();
      return this.resolveCard(updated.id)!;
    }

    const nextNum = this.db.cards.reduce((max, c) => Math.max(max, c.cardNumber), 0) + 1;
    const newCard: CardDef = {
      id: `qg14-card-${String(nextNum).padStart(3, '0')}-${crypto.randomBytes(2).toString('hex')}`,
      cardNumber: nextNum,
      nameEn: input.nameEn,
      nameAr: input.nameAr,
      animeId: input.animeId,
      rarity: input.rarity,
      attack: input.attack,
      defense: input.defense,
      element: input.element,
      traitId: input.traitId,
      abilityId: input.abilityId,
      artworkUrl: input.artworkUrl ?? null,
      artStyleSeed: nextNum,
      enabled: input.enabled,
    };
    this.db.cards.push(newCard);
    this.persist();
    return this.resolveCard(newCard.id)!;
  }

  setCardArtwork(cardId: string, artworkUrl: string): CardDef {
    const card = this.db.cards.find((c) => c.id === cardId);
    if (!card) throw new Error('Card not found.');
    card.artworkUrl = artworkUrl;
    this.persist();
    return this.resolveCard(card.id)!;
  }

  addAnime(input: Omit<AnimeSeries, 'id'>): AnimeSeries {
    const created: AnimeSeries = {
      id: `anime-${crypto.randomBytes(4).toString('hex')}`,
      ...input,
    };
    this.db.anime.push(created);
    this.persist();
    return created;
  }

  addAbility(input: Omit<AbilityDef, 'id'>): AbilityDef {
    const created: AbilityDef = {
      id: `ab-${crypto.randomBytes(4).toString('hex')}`,
      ...input,
    };
    this.db.abilities.push(created);
    this.persist();
    return created;
  }

  findOrCreateAnime(title: string): AnimeSeries {
    const cleaned = title.trim();
    const lower = cleaned.toLowerCase();
    const existing = this.db.anime.find(
      (a) => a.titleEn.toLowerCase() === lower || a.titleAr.toLowerCase() === lower
    );
    if (existing) return existing;
    return this.addAnime({ titleEn: cleaned, titleAr: cleaned, genre: 'Custom' });
  }

  findOrCreateTrait(name: string): TraitDef {
    const cleaned = name.trim();
    const lower = cleaned.toLowerCase();
    const existing = this.db.traits.find(
      (t) => t.nameEn.toLowerCase() === lower || t.nameAr.toLowerCase() === lower
    );
    if (existing) return existing;
    const created: TraitDef = {
      id: `t-${crypto.randomBytes(4).toString('hex')}`,
      nameEn: cleaned,
      nameAr: cleaned,
      descriptionEn: cleaned,
      descriptionAr: cleaned,
    };
    this.db.traits.push(created);
    this.persist();
    return created;
  }

  findOrCreateAbility(name: string, description?: string): AbilityDef {
    const cleaned = name.trim();
    const desc = (description ?? '').trim();
    const lower = cleaned.toLowerCase();
    const existing = this.db.abilities.find(
      (a) => a.nameEn.toLowerCase() === lower || a.nameAr.toLowerCase() === lower
    );
    if (existing) {
      if (desc && desc !== existing.descriptionEn && desc !== existing.descriptionAr) {
        existing.descriptionEn = desc;
        existing.descriptionAr = desc;
        this.persist();
      }
      return existing;
    }
    return this.addAbility({
      nameEn: cleaned,
      nameAr: cleaned,
      descriptionEn: desc || cleaned,
      descriptionAr: desc || cleaned,
      category: 'special',
    });
  }

  // ---- Matches ----

  private requireMatch(matchId: string): StoredMatch {
    const found = this.db.matches.find((m) => m.id === matchId);
    if (!found) throw new Error('Match not found.');
    return found;
  }

  listMatchesForRole(session: AuthSession): MatchSummary[] {
    const filtered =
      session.role === 'admin'
        ? this.db.matches
        : this.db.matches.filter((m) => m.id === session.matchId);
    return filtered.map((m) => ({
      id: m.id,
      code: m.code,
      title: m.title,
      modeId: m.modeId,
      totalRounds: m.totalRounds,
      currentRound: m.currentRound,
      status: m.status,
      p1Name: m.players.p1.name,
      p2Name: m.players.p2.name,
      p1Ready: m.players.p1.ready,
      p2Ready: m.players.p2.ready,
      p1Hp: m.players.p1.hp,
      p2Hp: m.players.p2.hp,
      createdAt: m.createdAt,
    }));
  }

  /**
   * Lists minimal public exhibition match metadata (zero tokens, zero private cards).
   */
  listPublicMatchSummary(): { id: string; code: string; title: string; p1Name: string; p2Name: string; status: MatchStatus }[] {
    return this.db.matches.slice(0, 5).map((m) => ({
      id: m.id,
      code: m.code,
      title: m.title,
      p1Name: m.players.p1.name,
      p2Name: m.players.p2.name,
      status: m.status,
    }));
  }

  createMatch(input: {
    title: string;
    description?: string;
    p1Name: string;
    p2Name: string;
    totalRounds: number;
    startingHp?: number;
    modeId: GameModeId;
  }, actorName: string): { match: MatchView; privateTokens: { judgeToken: string; p1Token: string; p2Token: string } } {
    const enabledCards = this.db.cards.filter((c) => c.enabled);
    const totalRounds = Math.max(1, Math.min(this.db.settings.maxRounds, input.totalRounds));
    const cardPool = buildNumberedCardPool(enabledCards, totalRounds);

    const id = `match-${crypto.randomBytes(6).toString('hex')}`;
    const startingHp = input.startingHp ?? this.db.settings.defaultHp ?? 10;
    const judgeToken = makeToken(24);
    const p1Token = makeToken(24);
    const p2Token = makeToken(24);

    const stored: StoredMatch = {
      id,
      code: makeMatchCode(),
      title: input.title.trim(),
      description: (input.description ?? '').trim(),
      modeId: input.modeId,
      totalRounds,
      currentRound: 0,
      startingHp,
      status: 'preparation',
      cardPool,
      cardsRevealed: false,
      createdAt: new Date().toISOString(),
      judgeToken,
      p1Token,
      p2Token,
      players: {
        p1: {
          name: input.p1Name.trim(),
          hp: startingHp,
          maxHp: startingHp,
          orderSaved: false,
          orderConfirmed: false,
          ready: false,
          connected: false,
          selectedNumbers: [],
          assignedCardIds: [],
          orderedCardIds: [],
        },
        p2: {
          name: input.p2Name.trim(),
          hp: startingHp,
          maxHp: startingHp,
          orderSaved: false,
          orderConfirmed: false,
          ready: false,
          connected: false,
          selectedNumbers: [],
          assignedCardIds: [],
          orderedCardIds: [],
        },
      },
      rounds: [],
      abilityRequests: [],
      usedAbilityKeys: [],
      events: [
        this.createEventObj(
          id,
          'match_created',
          'judge',
          actorName,
          `Match created: ${input.p1Name} vs ${input.p2Name} (${totalRounds} rounds, ${startingHp} HP).`,
          `تم إنشاء المباراة: ${input.p1Name} ضد ${input.p2Name} (${totalRounds} جولات، ${startingHp} صحة).`
        ),
        this.createEventObj(
          id,
          'cards_assigned',
          'system',
          'System',
          `Prepared ${cardPool.length} shuffled mystery numbers. Waiting for judge to assign ${totalRounds} numbers per player.`,
          `تم تجهيز ${cardPool.length} رقماً مخفياً ومخلوطاً. بانتظار اختيار الحكم لـ ${totalRounds} أرقام لكل لاعب.`
        ),
      ],
    };

    this.db.matches.unshift(stored);
    this.persist();

    return {
      match: this.buildProjectedMatch(stored, 'judge'),
      privateTokens: { judgeToken, p1Token, p2Token },
    };
  }

  private buildFullMatchView(stored: StoredMatch, viewerRole: UserRole): MatchView {
    const buildRound = (r: StoredMatch['rounds'][number]): RoundRecord => {
      const idx = r.roundNumber - 1;
      const p1CardId = stored.players.p1.orderedCardIds[idx];
      const p2CardId = stored.players.p2.orderedCardIds[idx];
      return {
        roundNumber: r.roundNumber,
        openedAt: r.openedAt,
        openedBy: r.openedBy,
        hpAtStartP1: r.hpAtStartP1,
        hpAtStartP2: r.hpAtStartP2,
        notes: r.notes,
        p1Card: p1CardId ? this.resolveCard(p1CardId) : undefined,
        p2Card: p2CardId ? this.resolveCard(p2CardId) : undefined,
      };
    };

    // Legacy matches without cardPool default to already revealed
    const hasPool = Array.isArray(stored.cardPool) && stored.cardPool.length > 0;
    const cardsRevealed = hasPool ? Boolean(stored.cardsRevealed) : true;
    const p1Nums = stored.players.p1.selectedNumbers ?? [];
    const p2Nums = stored.players.p2.selectedNumbers ?? [];
    const p1NumSet = new Set(p1Nums);
    const p2NumSet = new Set(p2Nums);
    const poolSize = hasPool
      ? stored.cardPool!.length
      : stored.players.p1.assignedCardIds.length + stored.players.p2.assignedCardIds.length;

    const numberPoolStatus = hasPool
      ? stored.cardPool!.map((entry) => ({
          number: entry.number,
          owner: (p1NumSet.has(entry.number)
            ? 'p1'
            : p2NumSet.has(entry.number)
              ? 'p2'
              : null) as PlayerSlot | null,
        }))
      : undefined;

    const full: MatchView = {
      id: stored.id,
      code: stored.code,
      title: stored.title,
      description: stored.description,
      modeId: stored.modeId,
      totalRounds: stored.totalRounds,
      currentRound: stored.currentRound,
      startingHp: stored.startingHp,
      status: stored.status,
      poolSize,
      cardsRevealed,
      numberPoolStatus,
      createdAt: stored.createdAt,
      startedAt: stored.startedAt,
      completedAt: stored.completedAt,
      winnerNote: stored.winnerNote,
      viewerRole,
      players: {
        p1: {
          slot: 'p1',
          name: stored.players.p1.name,
          hp: stored.players.p1.hp,
          maxHp: stored.players.p1.maxHp,
          orderSaved: stored.players.p1.orderSaved,
          orderConfirmed: stored.players.p1.orderConfirmed,
          ready: stored.players.p1.ready,
          connected: stored.players.p1.connected,
          selectedNumbers: [...p1Nums],
          assignedCount: cardsRevealed ? stored.players.p1.assignedCardIds.length : p1Nums.length,
          assignedCardIds: [...stored.players.p1.assignedCardIds],
          orderedCardIds: [...stored.players.p1.orderedCardIds],
          cards: stored.players.p1.orderedCardIds.map((id) => this.resolveCard(id)!).filter(Boolean),
        },
        p2: {
          slot: 'p2',
          name: stored.players.p2.name,
          hp: stored.players.p2.hp,
          maxHp: stored.players.p2.maxHp,
          orderSaved: stored.players.p2.orderSaved,
          orderConfirmed: stored.players.p2.orderConfirmed,
          ready: stored.players.p2.ready,
          connected: stored.players.p2.connected,
          selectedNumbers: [...p2Nums],
          assignedCount: cardsRevealed ? stored.players.p2.assignedCardIds.length : p2Nums.length,
          assignedCardIds: [...stored.players.p2.assignedCardIds],
          orderedCardIds: [...stored.players.p2.orderedCardIds],
          cards: stored.players.p2.orderedCardIds.map((id) => this.resolveCard(id)!).filter(Boolean),
        },
      },
      rounds: stored.rounds.map(buildRound),
      abilityRequests: [...stored.abilityRequests],
      usedAbilityKeys: [...stored.usedAbilityKeys],
      events: [...stored.events],
      accessLinks: {
        judgePath: `/#role=judge&match=${stored.id}&token=${stored.judgeToken}`,
        p1Path: `/#role=p1&match=${stored.id}&token=${stored.p1Token}`,
        p2Path: `/#role=p2&match=${stored.id}&token=${stored.p2Token}`,
      },
    };
    return full;
  }

  buildProjectedMatch(stored: StoredMatch, viewerRole: UserRole): MatchView {
    return projectMatchForRole(this.buildFullMatchView(stored, viewerRole), viewerRole);
  }

  getMatchForRole(matchId: string, viewerRole: UserRole): MatchView {
    const stored = this.requireMatch(matchId);
    return this.buildProjectedMatch(stored, viewerRole);
  }

  setPlayerPresence(matchId: string, slot: PlayerSlot, connected: boolean): void {
    const match = this.db.matches.find((m) => m.id === matchId);
    if (!match) return;
    if (match.players[slot].connected === connected) return;
    match.players[slot].connected = connected;
    match.events.push(
      this.createEventObj(
        match.id,
        connected ? 'player_connected' : 'player_disconnected',
        slot,
        match.players[slot].name,
        `${match.players[slot].name} ${connected ? 'connected' : 'disconnected'}.`,
        `${connected ? 'اتصل' : 'انقطع اتصال'} ${match.players[slot].name}.`
      )
    );
    this.persist();
  }

  // ---- Judge Number Selection & Reveal ----

  assignMatchNumbers(
    matchId: string,
    p1Numbers: number[],
    p2Numbers: number[],
    judgeName: string
  ): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Card numbers can only be changed during preparation.');
    }
    if (match.cardsRevealed) {
      throw new Error('Cards are already revealed for ordering. Reset numbers first to edit.');
    }
    if (!Array.isArray(match.cardPool) || match.cardPool.length === 0) {
      throw new Error('This match does not use a numbered card pool.');
    }
    const cleanP1 = [...p1Numbers];
    const cleanP2 = [...p2Numbers];
    const check = validateNumberAssignments({
      poolSize: match.cardPool.length,
      totalRounds: match.totalRounds,
      p1Numbers: cleanP1,
      p2Numbers: cleanP2,
      requireExact: false,
    });
    if (!check.valid) {
      throw new Error(check.reason ?? 'Invalid card number assignment.');
    }
    match.players.p1.selectedNumbers = cleanP1;
    match.players.p2.selectedNumbers = cleanP2;
    this.persist();
  }

  revealMatchCards(matchId: string, judgeName: string): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Match has already started.');
    }
    if (!Array.isArray(match.cardPool) || match.cardPool.length === 0) {
      throw new Error('No numbered card pool exists for this match.');
    }
    const p1Nums = match.players.p1.selectedNumbers ?? [];
    const p2Nums = match.players.p2.selectedNumbers ?? [];
    const check = validateNumberAssignments({
      poolSize: match.cardPool.length,
      totalRounds: match.totalRounds,
      p1Numbers: p1Nums,
      p2Numbers: p2Nums,
      requireExact: true,
    });
    if (!check.valid) {
      throw new Error(check.reason ?? 'Select the exact number of cards for each player first.');
    }

    const poolMap = new Map(match.cardPool.map((e) => [e.number, e.cardId]));
    const p1CardIds = p1Nums.map((n) => poolMap.get(n)!).filter(Boolean);
    const p2CardIds = p2Nums.map((n) => poolMap.get(n)!).filter(Boolean);

    match.players.p1.assignedCardIds = p1CardIds;
    match.players.p1.orderedCardIds = [...p1CardIds];
    match.players.p1.orderSaved = false;
    match.players.p1.orderConfirmed = false;
    match.players.p1.ready = false;

    match.players.p2.assignedCardIds = p2CardIds;
    match.players.p2.orderedCardIds = [...p2CardIds];
    match.players.p2.orderSaved = false;
    match.players.p2.orderConfirmed = false;
    match.players.p2.ready = false;

    match.cardsRevealed = true;
    match.events.push(
      this.createEventObj(
        match.id,
        'cards_revealed',
        'judge',
        judgeName,
        `Judge finalized the ${match.totalRounds} chosen numbers per player and revealed cards for private ordering.`,
        `اعتمد الحكم ${match.totalRounds} أرقام لكل لاعب وكشف البطاقات لمرحلة الترتيب السري.`
      )
    );
    this.persist();
  }

  resetMatchNumbers(matchId: string, judgeName: string): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Cannot reset card numbers after the match has started.');
    }
    if (!Array.isArray(match.cardPool) || match.cardPool.length === 0) {
      throw new Error('No numbered card pool exists for this match.');
    }
    match.cardsRevealed = false;
    for (const slot of ['p1', 'p2'] as const) {
      match.players[slot].assignedCardIds = [];
      match.players[slot].orderedCardIds = [];
      match.players[slot].orderSaved = false;
      match.players[slot].orderConfirmed = false;
      match.players[slot].ready = false;
    }
    match.events.push(
      this.createEventObj(
        match.id,
        'numbers_reset',
        'judge',
        judgeName,
        'Judge reopened card number selection during preparation.',
        'أعاد الحكم فتح اختيار أرقام البطاقات أثناء مرحلة التجهيز.'
      )
    );
    this.persist();
  }

  // ---- Player Preparation & Ordering ----

  savePlayerOrder(matchId: string, slot: PlayerSlot, orderedCardIds: string[]): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Card ordering can only be changed during preparation.');
    }
    if (Array.isArray(match.cardPool) && match.cardPool.length > 0 && !match.cardsRevealed) {
      throw new Error('Wait for the judge to assign your numbers and reveal your cards first.');
    }
    const player = match.players[slot];
    if (player.orderConfirmed) {
      throw new Error('Card order is locked. Ask the judge to unlock it first.');
    }
    if (!isValidCardOrder(player.assignedCardIds, orderedCardIds)) {
      throw new Error('Submitted order must contain exactly the assigned cards without duplicates.');
    }
    player.orderedCardIds = [...orderedCardIds];
    player.orderSaved = true;
    match.events.push(
      this.createEventObj(
        match.id,
        'order_saved',
        slot,
        player.name,
        `${player.name} saved their private card order.`,
        `حفظ ${player.name} ترتيبه السري للبطاقات.`
      )
    );
    this.persist();
  }

  confirmPlayerOrder(matchId: string, slot: PlayerSlot): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Match has already started.');
    }
    if (Array.isArray(match.cardPool) && match.cardPool.length > 0 && !match.cardsRevealed) {
      throw new Error('Wait for the judge to assign your numbers and reveal your cards first.');
    }
    const player = match.players[slot];
    player.orderSaved = true;
    player.orderConfirmed = true;
    match.events.push(
      this.createEventObj(
        match.id,
        'order_confirmed',
        slot,
        player.name,
        `${player.name} confirmed and locked their card order.`,
        `أكد ${player.name} ترتيب بطاقاته وأقفل الواجهة.`
      )
    );
    this.persist();
  }

  setPlayerReady(matchId: string, slot: PlayerSlot, ready: boolean): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Match has already started.');
    }
    if (ready && Array.isArray(match.cardPool) && match.cardPool.length > 0 && !match.cardsRevealed) {
      throw new Error('Wait for the judge to assign your numbers and reveal your cards first.');
    }
    const player = match.players[slot];
    if (ready && !player.orderConfirmed) {
      throw new Error('Please confirm and lock your card order before declaring readiness.');
    }
    player.ready = ready;
    match.events.push(
      this.createEventObj(
        match.id,
        ready ? 'player_ready' : 'player_unready',
        slot,
        player.name,
        `${player.name} is ${ready ? 'ready' : 'no longer ready'}.`,
        `${player.name} ${ready ? 'أعلن جاهزيته' : 'تراجع عن الجاهزية'}.`
      )
    );
    this.persist();
  }

  unlockPlayerOrder(matchId: string, slot: PlayerSlot, judgeName: string): void {
    const match = this.requireMatch(matchId);
    if (match.status !== 'preparation') {
      throw new Error('Cannot unlock card order after the match has started.');
    }
    const player = match.players[slot];
    player.orderConfirmed = false;
    player.ready = false;
    match.events.push(
      this.createEventObj(
        match.id,
        'order_unlocked',
        'judge',
        judgeName,
        `Judge unlocked card ordering for ${player.name}.`,
        `فتح الحكم إمكانية تعديل ترتيب البطاقات للاعب ${player.name}.`
      )
    );
    this.persist();
  }

  // ---- Judge-Controlled Match Progression ----

  startMatch(matchId: string, judgeName: string): void {
    const match = this.requireMatch(matchId);
    const hasPool = Array.isArray(match.cardPool) && match.cardPool.length > 0;
    const check = canStartMatch({
      status: match.status,
      cardsRevealed: hasPool ? Boolean(match.cardsRevealed) : true,
      players: {
        p1: { ...match.players.p1, slot: 'p1', assignedCount: match.players.p1.assignedCardIds.length },
        p2: { ...match.players.p2, slot: 'p2', assignedCount: match.players.p2.assignedCardIds.length },
      },
    });
    if (!check.allowed) {
      throw new Error(check.reason ?? 'Cannot start match.');
    }
    match.status = 'active';
    match.startedAt = new Date().toISOString();
    match.currentRound = 1;
    match.rounds.push({
      roundNumber: 1,
      openedAt: new Date().toISOString(),
      openedBy: judgeName,
      hpAtStartP1: match.players.p1.hp,
      hpAtStartP2: match.players.p2.hp,
    });
    match.events.push(
      this.createEventObj(
        match.id,
        'match_started',
        'judge',
        judgeName,
        'Match started by judge. Round 1 opened.',
        'بدأت المباراة بقرار الحكم. تم فتح الجولة 1.'
      )
    );
    this.persist();
  }

  openRound(matchId: string, roundNumber: number, judgeName: string): void {
    const match = this.requireMatch(matchId);
    if (match.status === 'preparation') {
      throw new Error('Start the match before opening rounds.');
    }
    if (roundNumber < 1 || roundNumber > match.totalRounds) {
      throw new Error(`Round number must be between 1 and ${match.totalRounds}.`);
    }
    const existing = match.rounds.find((r) => r.roundNumber === roundNumber);
    if (!existing) {
      match.rounds.push({
        roundNumber,
        openedAt: new Date().toISOString(),
        openedBy: judgeName,
        hpAtStartP1: match.players.p1.hp,
        hpAtStartP2: match.players.p2.hp,
      });
      match.rounds.sort((a, b) => a.roundNumber - b.roundNumber);
    }
    const isAdvance = roundNumber > match.currentRound;
    match.currentRound = roundNumber;
    match.events.push(
      this.createEventObj(
        match.id,
        isAdvance ? 'round_advanced' : 'round_opened',
        'judge',
        judgeName,
        `Judge opened Round ${roundNumber} of ${match.totalRounds}.`,
        `فتح الحكم الجولة ${roundNumber} من ${match.totalRounds}.`,
        { roundNumber }
      )
    );
    this.persist();
  }

  saveRoundNotes(matchId: string, roundNumber: number, notes: string): void {
    const match = this.requireMatch(matchId);
    const round = match.rounds.find((r) => r.roundNumber === roundNumber);
    if (!round) throw new Error('Round has not been opened yet.');
    round.notes = notes.slice(0, 600);
    this.persist();
  }

  adjustHp(
    matchId: string,
    slot: PlayerSlot,
    delta: number,
    judgeName: string,
    exactValue?: number
  ): { previousHp: number; newHp: number } {
    const match = this.requireMatch(matchId);
    if (match.status === 'completed') {
      throw new Error('Cannot modify health after a match is completed.');
    }
    const player = match.players[slot];
    const previousHp = player.hp;
    const newHp =
      exactValue !== undefined
        ? computeManualHp(exactValue, 0, 0, 99)
        : computeManualHp(previousHp, delta, 0, 99);
    player.hp = newHp;
    const eventType: MatchEventType =
      exactValue !== undefined ? 'hp_set' : newHp >= previousHp ? 'hp_increased' : 'hp_decreased';

    match.events.push(
      this.createEventObj(
        match.id,
        eventType,
        'judge',
        judgeName,
        `${player.name} HP changed: ${previousHp} → ${newHp}.`,
        `تعدلت صحة ${player.name}: ${previousHp} ← ${newHp}.`,
        { playerSlot: slot, previousHp, newHp, delta }
      )
    );
    this.persist();
    return { previousHp, newHp };
  }

  setMatchPause(matchId: string, paused: boolean, judgeName: string): void {
    const match = this.requireMatch(matchId);
    if (match.status === 'preparation' || match.status === 'completed') {
      throw new Error('Only an active or paused match can be toggled.');
    }
    match.status = paused ? 'paused' : 'active';
    match.events.push(
      this.createEventObj(
        match.id,
        paused ? 'match_paused' : 'match_resumed',
        'judge',
        judgeName,
        paused ? 'Match paused by judge.' : 'Match resumed by judge.',
        paused ? 'أوقف الحكم المباراة مؤقتاً.' : 'استأنف الحكم المباراة.'
      )
    );
    this.persist();
  }

  completeMatch(matchId: string, judgeName: string, winnerNote?: string): void {
    const match = this.requireMatch(matchId);
    if (match.status === 'completed') {
      throw new Error('Match is already completed.');
    }
    match.status = 'completed';
    match.completedAt = new Date().toISOString();
    match.winnerNote = winnerNote?.trim() || undefined;
    match.events.push(
      this.createEventObj(
        match.id,
        'match_completed',
        'judge',
        judgeName,
        `Match completed by judge.${match.winnerNote ? ` Note: ${match.winnerNote}` : ''}`,
        `أنهى الحكم المباراة.${match.winnerNote ? ` ملاحظة: ${match.winnerNote}` : ''}`,
        { finalP1Hp: match.players.p1.hp, finalP2Hp: match.players.p2.hp }
      )
    );
    this.persist();
  }

  // ---- Server-Validated Atomic Ability Requests ----

  requestAbility(
    matchId: string,
    slot: PlayerSlot,
    cardId: string,
    abilityId: string,
    roundNumber: number
  ): AbilityRequest {
    const match = this.requireMatch(matchId);
    const player = match.players[slot];
    const check = canRequestAbility({
      matchStatus: match.status,
      playerSlot: slot,
      cardId,
      abilityId,
      ownedCardIds: player.assignedCardIds,
      usedAbilityKeys: match.usedAbilityKeys,
      existingRequests: match.abilityRequests,
    });
    if (!check.allowed) {
      throw new Error(check.reason ?? 'Ability request denied.');
    }

    const card = this.resolveCard(cardId);
    if (!card || card.abilityId !== abilityId) {
      throw new Error('Ability does not belong to the specified card.');
    }
    const ability = this.db.abilities.find((a) => a.id === abilityId);
    if (!ability) {
      throw new Error('Ability definition not found.');
    }

    const req: AbilityRequest = {
      id: `req-${crypto.randomUUID()}`,
      matchId,
      playerSlot: slot,
      playerName: player.name,
      cardId,
      cardNameEn: card.nameEn,
      cardNameAr: card.nameAr,
      abilityId,
      abilityNameEn: ability.nameEn,
      abilityNameAr: ability.nameAr,
      abilityDescriptionEn: ability.descriptionEn,
      abilityDescriptionAr: ability.descriptionAr,
      roundNumber: roundNumber || match.currentRound,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    match.abilityRequests.unshift(req);
    match.events.push(
      this.createEventObj(
        match.id,
        'ability_requested',
        slot,
        player.name,
        `${player.name} requested "${ability.nameEn}" (${card.nameEn}) in Round ${req.roundNumber}.`,
        `طلب ${player.name} تفعيل "${ability.nameAr}" (${card.nameAr}) في الجولة ${req.roundNumber}.`,
        { requestId: req.id, cardId, abilityId, roundNumber: req.roundNumber }
      )
    );
    this.persist();
    return req;
  }

  decideAbilityRequest(
    matchId: string,
    requestId: string,
    decision: 'approved' | 'rejected',
    judgeName: string,
    judgeNote?: string
  ): AbilityRequest {
    const match = this.requireMatch(matchId);
    const req = match.abilityRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Ability request not found.');
    if (req.status !== 'pending') {
      throw new Error(`Request has already been ${req.status}.`);
    }

    const key = makeAbilityKey(req.playerSlot, req.cardId, req.abilityId);
    if (decision === 'approved') {
      if (match.usedAbilityKeys.includes(key)) {
        throw new Error('This ability has already been approved and consumed.');
      }
      match.usedAbilityKeys.push(key);
    }

    req.status = decision;
    req.judgeNote = judgeNote?.trim() || undefined;
    req.decidedAt = new Date().toISOString();
    req.decidedBy = judgeName;

    match.events.push(
      this.createEventObj(
        match.id,
        decision === 'approved' ? 'ability_approved' : 'ability_rejected',
        'judge',
        judgeName,
        `Judge ${decision} "${req.abilityNameEn}" for ${req.playerName} (Round ${req.roundNumber}).`,
        `${decision === 'approved' ? 'وافق الحكم على' : 'رفض الحكم'} "${req.abilityNameAr}" للاعب ${req.playerName} (الجولة ${req.roundNumber}).`,
        { requestId: req.id, decision, note: req.judgeNote }
      )
    );
    this.persist();
    return req;
  }
}
