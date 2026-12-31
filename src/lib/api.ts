import type {
  AbilityDef,
  AnimeSeries,
  AuthSession,
  CardDef,
  GameModeDef,
  GameModeId,
  LibrarySnapshot,
  MatchSummary,
  MatchView,
  PlatformSettings,
  PlayerSlot,
} from '../shared/types';

export interface PublicOverview {
  auth: { configured: boolean; envOverride: boolean };
  modes: GameModeDef[];
  settings: PlatformSettings;
  cardCount: number;
  matches: {
    id: string;
    code: string;
    title: string;
    p1Name: string;
    p2Name: string;
    status: string;
  }[];
}

async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getOverview: () => apiFetch<PublicOverview>('/api/public/overview'),

  setupAdmin: (passcode: string) =>
    apiFetch<{ session: AuthSession }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdmin: (passcode: string) =>
    apiFetch<{ session: AuthSession }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginToken: (token: string) =>
    apiFetch<{ session: AuthSession }>('/api/auth/token', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  logout: (token: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token),

  getLibrary: (token: string) => apiFetch<LibrarySnapshot>('/api/library', {}, token),

  listMatches: (token: string) =>
    apiFetch<{ matches: MatchSummary[] }>('/api/matches', {}, token),

  createMatch: (
    token: string,
    payload: {
      title: string;
      description?: string;
      p1Name: string;
      p2Name: string;
      totalRounds: number;
      startingHp?: number;
      modeId: GameModeId;
    }
  ) =>
    apiFetch<{
      match: MatchView;
      privateTokens: { judgeToken: string; p1Token: string; p2Token: string };
    }>(
      '/api/matches',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  getMatch: (token: string, matchId: string) =>
    apiFetch<{ match: MatchView }>(`/api/matches/${encodeURIComponent(matchId)}`, {}, token),

  openRoleSession: (token: string, matchId: string, role: 'p1' | 'p2' | 'judge') =>
    apiFetch<{ session: AuthSession }>(
      `/api/matches/${encodeURIComponent(matchId)}/open-role`,
      { method: 'POST', body: JSON.stringify({ role }) },
      token
    ),

  // Player actions
  savePlayerOrder: (
    token: string,
    matchId: string,
    slot: PlayerSlot,
    orderedCardIds: string[]
  ) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/players/${slot}/order`,
      { method: 'PUT', body: JSON.stringify({ orderedCardIds }) },
      token
    ),

  confirmPlayerOrder: (token: string, matchId: string, slot: PlayerSlot) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/players/${slot}/confirm-order`,
      { method: 'POST' },
      token
    ),

  setPlayerReady: (token: string, matchId: string, slot: PlayerSlot, ready: boolean) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/players/${slot}/ready`,
      { method: 'POST', body: JSON.stringify({ ready }) },
      token
    ),

  requestAbility: (
    token: string,
    matchId: string,
    slot: PlayerSlot,
    payload: { cardId: string; abilityId: string; roundNumber: number }
  ) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/players/${slot}/abilities/request`,
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  // Judge actions
  assignMatchNumbers: (
    token: string,
    matchId: string,
    payload: { p1Numbers: number[]; p2Numbers: number[] }
  ) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/numbers`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  revealMatchCards: (token: string, matchId: string) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/reveal-cards`,
      { method: 'POST' },
      token
    ),

  resetMatchNumbers: (token: string, matchId: string) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/reset-numbers`,
      { method: 'POST' },
      token
    ),

  unlockPlayerOrder: (token: string, matchId: string, slot: PlayerSlot) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/players/${slot}/unlock-order`,
      { method: 'POST' },
      token
    ),

  startMatch: (token: string, matchId: string) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/start`,
      { method: 'POST' },
      token
    ),

  openRound: (token: string, matchId: string, roundNumber: number) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/rounds/${roundNumber}`,
      { method: 'POST' },
      token
    ),

  saveRoundNotes: (token: string, matchId: string, roundNumber: number, notes: string) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/rounds/${roundNumber}/notes`,
      { method: 'PUT', body: JSON.stringify({ notes }) },
      token
    ),

  adjustHp: (
    token: string,
    matchId: string,
    payload: { playerSlot: PlayerSlot; delta?: number; exactValue?: number }
  ) =>
    apiFetch<{ match: MatchView; previousHp: number; newHp: number }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/hp`,
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  decideAbility: (
    token: string,
    matchId: string,
    requestId: string,
    decision: 'approved' | 'rejected',
    note?: string
  ) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/abilities/${encodeURIComponent(requestId)}/decide`,
      { method: 'POST', body: JSON.stringify({ decision, note }) },
      token
    ),

  pauseMatch: (token: string, matchId: string, paused: boolean) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/pause`,
      { method: 'POST', body: JSON.stringify({ paused }) },
      token
    ),

  completeMatch: (token: string, matchId: string, winnerNote?: string) =>
    apiFetch<{ match: MatchView }>(
      `/api/matches/${encodeURIComponent(matchId)}/judge/complete`,
      { method: 'POST', body: JSON.stringify({ winnerNote }) },
      token
    ),

  // Admin library & settings
  saveSettings: (token: string, settings: Partial<PlatformSettings>) =>
    apiFetch<{ settings: PlatformSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(settings) },
      token
    ),

  saveCard: (
    token: string,
    card: Partial<CardDef> & {
      nameEn: string;
      nameAr: string;
      animeId?: string;
      animeTitle?: string;
      rarity: CardDef['rarity'];
      attack: number;
      defense: number;
      element: CardDef['element'];
      traitId?: string;
      traitName?: string;
      abilityId?: string;
      abilityName?: string;
      abilityDescription?: string;
      imageDataUrl?: string | null;
      enabled: boolean;
    }
  ) =>
    card.id
      ? apiFetch<{ card: CardDef }>(
          `/api/admin/cards/${encodeURIComponent(card.id)}`,
          { method: 'PUT', body: JSON.stringify(card) },
          token
        )
      : apiFetch<{ card: CardDef }>(
          '/api/admin/cards',
          { method: 'POST', body: JSON.stringify(card) },
          token
        ),

  uploadCardArtwork: (token: string, cardId: string, dataUrl: string) =>
    apiFetch<{ card: CardDef }>(
      `/api/admin/cards/${encodeURIComponent(cardId)}/artwork`,
      { method: 'POST', body: JSON.stringify({ dataUrl }) },
      token
    ),

  addAnime: (token: string, payload: Omit<AnimeSeries, 'id'>) =>
    apiFetch<{ anime: AnimeSeries }>(
      '/api/admin/anime',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  addAbility: (token: string, payload: Omit<AbilityDef, 'id'>) =>
    apiFetch<{ ability: AbilityDef }>(
      '/api/admin/abilities',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
};
