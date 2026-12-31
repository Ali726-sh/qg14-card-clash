import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import { QG14Store } from './server/store';
import type { AuthSession, WsNotification } from './src/shared/types';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const store = new QG14Store();
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

// Static confined uploaded artwork directory
app.use('/uploads', express.static(UPLOADS_DIR));

interface AuthedRequest extends Request {
  session?: AuthSession;
}

function extractBearer(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const session = store.getSession(token);
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.session = session;
  next();
}

function requireStaff(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.session || (req.session.role !== 'admin' && req.session.role !== 'judge')) {
    res.status(403).json({ error: 'Judge or administrator access required.' });
    return;
  }
  next();
}

function requireMatchAccess(req: AuthedRequest, res: Response, next: NextFunction): void {
  const matchId = req.params.matchId;
  const session = req.session;
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (session.role === 'admin') {
    next();
    return;
  }
  if (session.matchId !== matchId) {
    res.status(403).json({ error: 'You are not authorized to access this match.' });
    return;
  }
  next();
}

function requireJudgeForMatch(req: AuthedRequest, res: Response, next: NextFunction): void {
  const matchId = req.params.matchId;
  const session = req.session;
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (session.role === 'admin') {
    next();
    return;
  }
  if (session.role === 'judge' && session.matchId === matchId) {
    next();
    return;
  }
  res.status(403).json({ error: 'Only the match judge can perform this action.' });
}

// ---- WebSocket Hub ----

interface WsClientMeta {
  ws: WebSocket;
  session: AuthSession | null;
  matchId: string | null;
}

const wsClients = new Set<WsClientMeta>();

function sendWs(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastMatchState(matchId: string, notification?: Omit<WsNotification, 'id' | 'timestamp'>): void {
  const noteObj: WsNotification | undefined = notification
    ? {
        id: `nt-${crypto.randomUUID()}`,
        timestamp: new Date().toISOString(),
        ...notification,
      }
    : undefined;

  for (const client of wsClients) {
    if (!client.session || client.matchId !== matchId) continue;
    try {
      const projected = store.getMatchForRole(matchId, client.session.role);
      sendWs(client.ws, { type: 'match:state', match: projected });
      if (noteObj) {
        sendWs(client.ws, { type: 'match:notification', notification: noteObj });
      }
    } catch {
      // Skip stale socket errors
    }
  }
}

function handleError(res: Response, err: unknown): void {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  res.status(400).json({ error: message });
}

// ---- Public Metadata & Library ----

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/download/qg14-card-clash.zip', (_req, res) => {
  const zipPath = path.resolve(process.cwd(), 'qg14-card-clash.zip');
  if (!fs.existsSync(zipPath)) {
    res.status(404).json({ error: 'ZIP archive not found.' });
    return;
  }
  res.download(zipPath, 'qg14-card-clash.zip');
});

app.get('/api/public/overview', (_req, res) => {
  const lib = store.getLibrary();
  res.json({
    auth: store.getAuthStatus(),
    modes: lib.modes,
    rarities: lib.rarities,
    elements: lib.elements,
    settings: lib.settings,
    cardCount: lib.cards.filter((c) => c.enabled).length,
    matches: store.listPublicMatchSummary(),
  });
});

// ---- Auth Routes ----

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ session: req.session });
});

app.post('/api/auth/setup', (req, res) => {
  const parsed = z.object({ passcode: z.string().min(4).max(120) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
    return;
  }
  try {
    const session = store.setupInitialAdmin(parsed.data.passcode);
    res.json({ session });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/auth/login', (req, res) => {
  const parsed = z.object({ passcode: z.string().min(1).max(120) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Passcode is required.' });
    return;
  }
  try {
    const session = store.loginAdmin(parsed.data.passcode);
    res.json({ session });
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid passcode.' });
  }
});

app.post('/api/auth/token', (req, res) => {
  const parsed = z.object({ token: z.string().min(4).max(200) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid private access token is required.' });
    return;
  }
  try {
    const session = store.loginByMatchToken(parsed.data.token);
    res.json({ session });
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid access token.' });
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  const token = extractBearer(req);
  if (token) store.revokeSession(token);
  res.json({ ok: true });
});

// ---- Library & Admin Configuration ----

app.get('/api/library', requireAuth, (_req, res) => {
  res.json(store.getLibrary());
});

app.put('/api/admin/settings', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const schema = z.object({
    defaultHp: z.number().int().min(1).max(99).optional(),
    maxRounds: z.number().int().min(1).max(60).optional(),
    cardsPerPlayer: z.number().int().min(5).max(30).optional(),
    defaultLanguage: z.enum(['en', 'ar']).optional(),
    defaultMode: z.enum(['standard', 'best_of_10', 'extended_30', 'custom']).optional(),
    allowJudgeHpCorrection: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings payload.' });
    return;
  }
  try {
    const settings = store.updateSettings(parsed.data);
    res.json({ settings });
  } catch (err) {
    handleError(res, err);
  }
});

function saveArtworkDataUrl(dataUrl: string): string {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Only PNG, JPEG, or WebP images are allowed.');
  }
  const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/webp' ? 'webp' : 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength > 3 * 1024 * 1024) {
    throw new Error('Image must be smaller than 3 MB.');
  }
  const safeFilename = `${crypto.randomUUID()}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, safeFilename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(resolved, buffer);
  return `/uploads/${safeFilename}`;
}

const cardSchema = z.object({
  id: z.string().optional(),
  nameEn: z.string().min(1).max(80),
  nameAr: z.string().min(1).max(80),
  animeId: z.string().optional(),
  animeTitle: z.string().max(100).optional(),
  rarity: z.enum(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']),
  attack: z.number().int().min(0).max(99999),
  defense: z.number().int().min(0).max(99999),
  element: z.enum(['flame', 'aqua', 'volt', 'shadow', 'solar', 'wind', 'earth', 'arcane']),
  traitId: z.string().optional(),
  traitName: z.string().max(80).optional(),
  abilityId: z.string().optional(),
  abilityName: z.string().max(100).optional(),
  abilityDescription: z.string().max(300).optional(),
  artworkUrl: z.string().max(400).nullable().optional(),
  imageDataUrl: z.string().max(5_000_000).nullable().optional(),
  enabled: z.boolean(),
});

function resolveCardReferences(data: z.infer<typeof cardSchema>): {
  animeId: string;
  traitId: string;
  abilityId: string;
} {
  const lib = store.getLibrary();
  const animeId =
    data.animeTitle && data.animeTitle.trim().length > 0
      ? store.findOrCreateAnime(data.animeTitle).id
      : data.animeId && data.animeId.trim().length > 0
        ? data.animeId
        : lib.anime[0]?.id ?? store.findOrCreateAnime('Custom').id;

  const traitId =
    data.traitName && data.traitName.trim().length > 0
      ? store.findOrCreateTrait(data.traitName).id
      : data.traitId && data.traitId.trim().length > 0
        ? data.traitId
        : lib.traits[0]?.id ?? store.findOrCreateTrait('Custom').id;

  const abilityId =
    data.abilityName && data.abilityName.trim().length > 0
      ? store.findOrCreateAbility(data.abilityName, data.abilityDescription).id
      : data.abilityId && data.abilityId.trim().length > 0
        ? data.abilityId
        : lib.abilities[0]?.id ?? store.findOrCreateAbility('Special', data.abilityDescription).id;

  return { animeId, traitId, abilityId };
}

app.post('/api/admin/cards', requireAuth, requireStaff, (req, res) => {
  const parsed = cardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid card fields.' });
    return;
  }
  try {
    const refs = resolveCardReferences(parsed.data);
    let artworkUrl: string | null =
      parsed.data.artworkUrl &&
      (parsed.data.artworkUrl.startsWith('/uploads/') ||
        parsed.data.artworkUrl.startsWith('/src/assets/'))
        ? parsed.data.artworkUrl
        : null;
    if (parsed.data.imageDataUrl) {
      artworkUrl = saveArtworkDataUrl(parsed.data.imageDataUrl);
    }
    const card = store.upsertCard({
      nameEn: parsed.data.nameEn,
      nameAr: parsed.data.nameAr,
      animeId: refs.animeId,
      rarity: parsed.data.rarity,
      attack: parsed.data.attack,
      defense: parsed.data.defense,
      element: parsed.data.element,
      traitId: refs.traitId,
      abilityId: refs.abilityId,
      artworkUrl,
      enabled: parsed.data.enabled,
    });
    res.json({ card });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/admin/cards/:cardId', requireAuth, requireStaff, (req, res) => {
  const parsed = cardSchema.safeParse({ ...req.body, id: req.params.cardId });
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid card update fields.' });
    return;
  }
  try {
    const refs = resolveCardReferences(parsed.data);
    let artworkUrl: string | null | undefined =
      parsed.data.artworkUrl === null ||
      parsed.data.artworkUrl?.startsWith('/uploads/') ||
      parsed.data.artworkUrl?.startsWith('/src/assets/')
        ? parsed.data.artworkUrl
        : undefined;
    if (parsed.data.imageDataUrl) {
      artworkUrl = saveArtworkDataUrl(parsed.data.imageDataUrl);
    }
    const card = store.upsertCard({
      id: req.params.cardId,
      nameEn: parsed.data.nameEn,
      nameAr: parsed.data.nameAr,
      animeId: refs.animeId,
      rarity: parsed.data.rarity,
      attack: parsed.data.attack,
      defense: parsed.data.defense,
      element: parsed.data.element,
      traitId: refs.traitId,
      abilityId: refs.abilityId,
      artworkUrl,
      enabled: parsed.data.enabled,
    });
    res.json({ card });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/admin/cards/:cardId/artwork', requireAuth, requireStaff, (req, res) => {
  const parsed = z.object({ dataUrl: z.string().min(20).max(5_000_000) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Image data is required.' });
    return;
  }
  try {
    const artworkUrl = saveArtworkDataUrl(parsed.data.dataUrl);
    const card = store.setCardArtwork(req.params.cardId, artworkUrl);
    res.json({ card });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/admin/anime', requireAuth, requireStaff, (req, res) => {
  const parsed = z
    .object({
      titleEn: z.string().min(1).max(80),
      titleAr: z.string().min(1).max(80),
      genre: z.string().min(1).max(40),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid anime details.' });
    return;
  }
  const anime = store.addAnime(parsed.data);
  res.json({ anime });
});

app.post('/api/admin/abilities', requireAuth, requireStaff, (req, res) => {
  const parsed = z
    .object({
      nameEn: z.string().min(1).max(80),
      nameAr: z.string().min(1).max(80),
      descriptionEn: z.string().min(1).max(260),
      descriptionAr: z.string().min(1).max(260),
      category: z.enum(['offense', 'defense', 'tactical', 'special', 'counter']),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid ability details.' });
    return;
  }
  const ability = store.addAbility(parsed.data);
  res.json({ ability });
});

// ---- Match CRUD & Role-Projected Reads ----

app.get('/api/matches', requireAuth, (req: AuthedRequest, res) => {
  res.json({ matches: store.listMatchesForRole(req.session!) });
});

app.post('/api/matches', requireAuth, requireStaff, (req: AuthedRequest, res) => {
  const parsed = z.object({
    title: z.string().min(2).max(100),
    description: z.string().max(400).optional(),
    p1Name: z.string().min(1).max(50),
    p2Name: z.string().min(1).max(50),
    totalRounds: z.number().int().min(1).max(60),
    startingHp: z.number().int().min(1).max(99).optional(),
    modeId: z.enum(['standard', 'best_of_10', 'extended_30', 'custom']),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid match title, player names, and round count.' });
    return;
  }
  try {
    const result = store.createMatch(parsed.data, req.session!.displayName);
    res.status(201).json(result);
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/matches/:matchId', requireAuth, requireMatchAccess, (req: AuthedRequest, res) => {
  try {
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    res.json({ match });
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : 'Match not found.' });
  }
});

// Allows an authenticated Judge/Admin to switch into a player's independent token session cleanly
app.post('/api/matches/:matchId/open-role', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z.object({ role: z.enum(['p1', 'p2', 'judge']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role.' });
    return;
  }
  try {
    const session = store.issueRoleSessionForMatch(req.params.matchId, parsed.data.role, req.session!);
    res.json({ session });
  } catch (err) {
    handleError(res, err);
  }
});

// ---- Player Endpoints (strictly scoped to own slot) ----

function assertPlayerSlotOwner(req: AuthedRequest, res: Response): 'p1' | 'p2' | null {
  const slot = req.params.slot;
  if (slot !== 'p1' && slot !== 'p2') {
    res.status(400).json({ error: 'Invalid player slot.' });
    return null;
  }
  if (!req.session || req.session.role !== slot) {
    res.status(403).json({ error: 'You may only access or modify your own private player controls.' });
    return null;
  }
  return slot;
}

app.put('/api/matches/:matchId/players/:slot/order', requireAuth, requireMatchAccess, (req: AuthedRequest, res) => {
  const slot = assertPlayerSlotOwner(req, res);
  if (!slot) return;
  const parsed = z.object({ orderedCardIds: z.array(z.string()).min(1).max(60) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid card order list.' });
    return;
  }
  try {
    store.savePlayerOrder(req.params.matchId, slot, parsed.data.orderedCardIds);
    const match = store.getMatchForRole(req.params.matchId, slot);
    broadcastMatchState(req.params.matchId, {
      level: 'info',
      messageEn: `${match.players[slot].name} updated their private card order.`,
      messageAr: `حدّث ${match.players[slot].name} ترتيب بطاقاته الخاص.`,
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/players/:slot/confirm-order', requireAuth, requireMatchAccess, (req: AuthedRequest, res) => {
  const slot = assertPlayerSlotOwner(req, res);
  if (!slot) return;
  try {
    store.confirmPlayerOrder(req.params.matchId, slot);
    const match = store.getMatchForRole(req.params.matchId, slot);
    broadcastMatchState(req.params.matchId, {
      level: 'success',
      messageEn: `${match.players[slot].name} confirmed and locked their card order.`,
      messageAr: `أكد ${match.players[slot].name} ترتيب بطاقاته وأقفله.`,
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/players/:slot/ready', requireAuth, requireMatchAccess, (req: AuthedRequest, res) => {
  const slot = assertPlayerSlotOwner(req, res);
  if (!slot) return;
  const parsed = z.object({ ready: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Ready boolean is required.' });
    return;
  }
  try {
    store.setPlayerReady(req.params.matchId, slot, parsed.data.ready);
    const match = store.getMatchForRole(req.params.matchId, slot);
    const bothReady = match.players.p1.ready && match.players.p2.ready;
    broadcastMatchState(req.params.matchId, {
      level: bothReady ? 'success' : 'info',
      messageEn: bothReady
        ? 'Both players are ready! Judge may start the match.'
        : `${match.players[slot].name} is ${parsed.data.ready ? 'ready' : 'not ready'}.`,
      messageAr: bothReady
        ? 'كلا اللاعبين جاهزان! يمكن للحكم بدء المباراة.'
        : `${match.players[slot].name} ${parsed.data.ready ? 'جاهز' : 'غير جاهز'}.`,
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/players/:slot/abilities/request', requireAuth, requireMatchAccess, (req: AuthedRequest, res) => {
  const slot = assertPlayerSlotOwner(req, res);
  if (!slot) return;
  const parsed = z.object({
    cardId: z.string().min(1),
    abilityId: z.string().min(1),
    roundNumber: z.number().int().min(1),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid ability request payload.' });
    return;
  }
  try {
    const request = store.requestAbility(
      req.params.matchId,
      slot,
      parsed.data.cardId,
      parsed.data.abilityId,
      parsed.data.roundNumber
    );
    const match = store.getMatchForRole(req.params.matchId, slot);
    broadcastMatchState(req.params.matchId, {
      level: 'warning',
      messageEn: `Ability request received: ${request.playerName} requested "${request.abilityNameEn}".`,
      messageAr: `طلب قدرة جديد: طلب ${request.playerName} تفعيل "${request.abilityNameAr}".`,
    });
    res.status(201).json({ request, match });
  } catch (err) {
    handleError(res, err);
  }
});

// ---- Judge-Only Controls ----

app.put('/api/matches/:matchId/judge/numbers', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z
    .object({
      p1Numbers: z.array(z.number().int().min(1).max(200)).max(60),
      p2Numbers: z.array(z.number().int().min(1).max(200)).max(60),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid card number selections.' });
    return;
  }
  try {
    store.assignMatchNumbers(
      req.params.matchId,
      parsed.data.p1Numbers,
      parsed.data.p2Numbers,
      req.session!.displayName
    );
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId);
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/reveal-cards', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  try {
    store.revealMatchCards(req.params.matchId, req.session!.displayName);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'success',
      messageEn: 'Your chosen numbers have been revealed! Order your cards privately for each round.',
      messageAr: 'تم كشف بطاقات أرقامك المختارة! رتّب بطاقاتك الآن بشكل سري حسب الجولات.',
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/reset-numbers', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  try {
    store.resetMatchNumbers(req.params.matchId, req.session!.displayName);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'warning',
      messageEn: 'Judge reopened card number selection.',
      messageAr: 'أعاد الحكم فتح اختيار أرقام البطاقات.',
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/players/:slot/unlock-order', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const slot = req.params.slot;
  if (slot !== 'p1' && slot !== 'p2') {
    res.status(400).json({ error: 'Invalid player slot.' });
    return;
  }
  try {
    store.unlockPlayerOrder(req.params.matchId, slot, req.session!.displayName);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'warning',
      messageEn: `Judge unlocked card ordering for ${match.players[slot].name}.`,
      messageAr: `فتح الحكم ترتيب البطاقات للاعب ${match.players[slot].name}.`,
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/start', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  try {
    store.startMatch(req.params.matchId, req.session!.displayName);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'success',
      messageEn: 'Match started! Round 1 is now open.',
      messageAr: 'بدأت المباراة! تم فتح الجولة 1.',
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/rounds/:roundNumber', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const roundNumber = Number(req.params.roundNumber);
  if (!Number.isInteger(roundNumber) || roundNumber < 1) {
    res.status(400).json({ error: 'Invalid round number.' });
    return;
  }
  try {
    store.openRound(req.params.matchId, roundNumber, req.session!.displayName);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'info',
      messageEn: `Round ${roundNumber} opened by judge.`,
      messageAr: `فتح الحكم الجولة ${roundNumber}.`,
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/matches/:matchId/judge/rounds/:roundNumber/notes', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z.object({ notes: z.string().max(600) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid notes.' });
    return;
  }
  try {
    store.saveRoundNotes(req.params.matchId, Number(req.params.roundNumber), parsed.data.notes);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId);
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/hp', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z.object({
    playerSlot: z.enum(['p1', 'p2']),
    delta: z.number().int().min(-50).max(50).optional(),
    exactValue: z.number().int().min(0).max(99).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid HP adjustment.' });
    return;
  }
  try {
    const { previousHp, newHp } = store.adjustHp(
      req.params.matchId,
      parsed.data.playerSlot,
      parsed.data.delta ?? 0,
      req.session!.displayName,
      parsed.data.exactValue
    );
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'info',
      messageEn: `${match.players[parsed.data.playerSlot].name} HP updated: ${previousHp} → ${newHp}.`,
      messageAr: `تحديث صحة ${match.players[parsed.data.playerSlot].name}: ${previousHp} ← ${newHp}.`,
    });
    res.json({ match, previousHp, newHp });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/abilities/:requestId/decide', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z.object({
    decision: z.enum(['approved', 'rejected']),
    note: z.string().max(240).optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Decision must be approved or rejected.' });
    return;
  }
  try {
    const request = store.decideAbilityRequest(
      req.params.matchId,
      req.params.requestId,
      parsed.data.decision,
      req.session!.displayName,
      parsed.data.note
    );
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: parsed.data.decision === 'approved' ? 'success' : 'danger',
      messageEn: `Ability "${request.abilityNameEn}" ${parsed.data.decision} for ${request.playerName}.`,
      messageAr: `${parsed.data.decision === 'approved' ? 'تمت الموافقة على' : 'تم رفض'} قدرة "${request.abilityNameAr}" للاعب ${request.playerName}.`,
    });
    res.json({ request, match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/pause', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z.object({ paused: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Paused boolean is required.' });
    return;
  }
  try {
    store.setMatchPause(req.params.matchId, parsed.data.paused, req.session!.displayName);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'warning',
      messageEn: parsed.data.paused ? 'Match paused by judge.' : 'Match resumed by judge.',
      messageAr: parsed.data.paused ? 'أوقف الحكم المباراة مؤقتاً.' : 'استأنف الحكم المباراة.',
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/matches/:matchId/judge/complete', requireAuth, requireJudgeForMatch, (req: AuthedRequest, res) => {
  const parsed = z.object({ winnerNote: z.string().max(300).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid note.' });
    return;
  }
  try {
    store.completeMatch(req.params.matchId, req.session!.displayName, parsed.data.winnerNote);
    const match = store.getMatchForRole(req.params.matchId, req.session!.role);
    broadcastMatchState(req.params.matchId, {
      level: 'success',
      messageEn: 'Match completed by judge.',
      messageAr: 'تم إنهاء المباراة بقرار الحكم.',
    });
    res.json({ match });
  } catch (err) {
    handleError(res, err);
  }
});

// ---- Server & Real-Time WebSocket Setup ----

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  const meta: WsClientMeta = { ws, session: null, matchId: null };
  wsClients.add(meta);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as { type?: string; token?: string; matchId?: string };
      if (msg.type === 'ping') {
        sendWs(ws, { type: 'pong' });
        return;
      }
      if (msg.type === 'auth') {
        const session = store.getSession(msg.token);
        if (!session) {
          sendWs(ws, { type: 'auth:error', error: 'Invalid session token.' });
          return;
        }
        const matchId = msg.matchId ?? session.matchId;
        if (!matchId) {
          sendWs(ws, { type: 'auth:error', error: 'Match ID required.' });
          return;
        }
        if (session.role !== 'admin' && session.matchId !== matchId) {
          sendWs(ws, { type: 'auth:error', error: 'Unauthorized match subscription.' });
          return;
        }
        meta.session = session;
        meta.matchId = matchId;
        if (session.role === 'p1' || session.role === 'p2') {
          store.setPlayerPresence(matchId, session.role, true);
        }
        sendWs(ws, { type: 'auth:ok', role: session.role, matchId });
        const projected = store.getMatchForRole(matchId, session.role);
        sendWs(ws, { type: 'match:state', match: projected });
        if (session.role === 'p1' || session.role === 'p2') {
          broadcastMatchState(matchId, {
            level: 'info',
            messageEn: `${projected.players[session.role].name} connected.`,
            messageAr: `اتصل ${projected.players[session.role].name}.`,
          });
        }
      }
    } catch {
      // Ignore malformed messages
    }
  });

  ws.on('close', () => {
    wsClients.delete(meta);
    if (meta.session && meta.matchId && (meta.session.role === 'p1' || meta.session.role === 'p2')) {
      const stillConnected = Array.from(wsClients).some(
        (c) => c.matchId === meta.matchId && c.session?.role === meta.session?.role
      );
      if (!stillConnected) {
        store.setPlayerPresence(meta.matchId, meta.session.role, false);
        broadcastMatchState(meta.matchId, {
          level: 'warning',
          messageEn: `Player ${meta.session.role === 'p1' ? '1' : '2'} disconnected.`,
          messageAr: `انقطع اتصال اللاعب ${meta.session.role === 'p1' ? '1' : '2'}.`,
        });
      }
    }
  });
});

async function start(): Promise<void> {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/ws') || req.path.startsWith('/uploads/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`QG14 Card Clash server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start QG14 Card Clash server:', err);
  process.exit(1);
});
