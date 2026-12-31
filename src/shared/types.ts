export type Language = 'en' | 'ar';

export type UserRole = 'admin' | 'judge' | 'p1' | 'p2';

export type PlayerSlot = 'p1' | 'p2';

export type RarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type ElementId = 'flame' | 'aqua' | 'volt' | 'shadow' | 'solar' | 'wind' | 'earth' | 'arcane';

export type MatchStatus = 'preparation' | 'active' | 'paused' | 'completed';

export type AbilityRequestStatus = 'pending' | 'approved' | 'rejected';

export type AbilityDisplayStatus = 'available' | 'pending' | 'approved' | 'rejected' | 'used';

export type GameModeId = 'standard' | 'best_of_10' | 'extended_30' | 'custom';

export interface RarityDef {
  id: RarityId;
  labelEn: string;
  labelAr: string;
  order: number;
  borderHex: string;
  badgeHex: string;
  glowHex: string;
}

export interface ElementDef {
  id: ElementId;
  labelEn: string;
  labelAr: string;
  colorHex: string;
  accentHex: string;
}

export interface AbilityDef {
  id: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  category: 'offense' | 'defense' | 'tactical' | 'special' | 'counter';
}

export interface TraitDef {
  id: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface AnimeSeries {
  id: string;
  titleEn: string;
  titleAr: string;
  genre: string;
}

export interface CardDef {
  id: string;
  cardNumber: number;
  nameEn: string;
  nameAr: string;
  animeId: string;
  rarity: RarityId;
  attack: number;
  defense: number;
  element: ElementId;
  traitId: string;
  abilityId: string;
  artworkUrl: string | null;
  artStyleSeed: number;
  enabled: boolean;
  // Resolved display helpers populated by API
  anime?: AnimeSeries;
  trait?: TraitDef;
  ability?: AbilityDef;
}

export interface CardNumberSlot {
  slotNumber: number;
  assigned: boolean;
  status: 'assigned' | 'locked';
}

export interface CardPoolStatusEntry {
  number: number;
  owner: PlayerSlot | null;
}

export interface GameModeDef {
  id: GameModeId;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  defaultRounds: number;
  defaultHp: number;
  cardsPerPlayer: number;
}

export interface PlatformSettings {
  defaultHp: number;
  maxRounds: number;
  cardsPerPlayer: number;
  defaultLanguage: Language;
  defaultMode: GameModeId;
  allowJudgeHpCorrection: boolean;
}

export interface PlayerMatchState {
  slot: PlayerSlot;
  name: string;
  hp: number;
  maxHp: number;
  orderSaved: boolean;
  orderConfirmed: boolean;
  ready: boolean;
  connected: boolean;
  assignedCount: number;
  // Numbers chosen for this player (no card identity exposed to judge or opponent)
  selectedNumbers?: number[];
  // Private fields strictly omitted when unauthorized or before cardsRevealed
  assignedCardIds?: string[];
  orderedCardIds?: string[];
  cards?: CardDef[];
  // Numbers-only view for Judge during pre-match preparation
  cardSlots?: CardNumberSlot[];
}

export interface AbilityRequest {
  id: string;
  matchId: string;
  playerSlot: PlayerSlot;
  playerName: string;
  cardId: string;
  cardNameEn: string;
  cardNameAr: string;
  abilityId: string;
  abilityNameEn: string;
  abilityNameAr: string;
  abilityDescriptionEn: string;
  abilityDescriptionAr: string;
  roundNumber: number;
  status: AbilityRequestStatus;
  judgeNote?: string;
  requestedAt: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface RoundRecord {
  roundNumber: number;
  openedAt: string;
  openedBy: string;
  hpAtStartP1: number;
  hpAtStartP2: number;
  notes?: string;
  p1Card?: CardDef;
  p2Card?: CardDef;
}

export type MatchEventType =
  | 'match_created'
  | 'cards_assigned'
  | 'numbers_assigned'
  | 'cards_revealed'
  | 'numbers_reset'
  | 'order_saved'
  | 'order_confirmed'
  | 'order_unlocked'
  | 'player_ready'
  | 'player_unready'
  | 'match_started'
  | 'match_paused'
  | 'match_resumed'
  | 'round_opened'
  | 'round_advanced'
  | 'hp_increased'
  | 'hp_decreased'
  | 'hp_set'
  | 'ability_requested'
  | 'ability_approved'
  | 'ability_rejected'
  | 'match_completed'
  | 'player_connected'
  | 'player_disconnected';

export interface MatchEvent {
  id: string;
  matchId: string;
  type: MatchEventType;
  actorRole: UserRole | 'system';
  actorName: string;
  timestamp: string;
  summaryEn: string;
  summaryAr: string;
  payload?: Record<string, unknown>;
}

export interface MatchView {
  id: string;
  code: string;
  title: string;
  description: string;
  modeId: GameModeId;
  totalRounds: number;
  currentRound: number;
  startingHp: number;
  status: MatchStatus;
  poolSize: number;
  cardsRevealed: boolean;
  numberPoolStatus?: CardPoolStatusEntry[];
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  winnerNote?: string;
  viewerRole: UserRole;
  players: {
    p1: PlayerMatchState;
    p2: PlayerMatchState;
  };
  rounds: RoundRecord[];
  abilityRequests: AbilityRequest[];
  usedAbilityKeys: string[]; // `${playerSlot}:${cardId}:${abilityId}`
  events: MatchEvent[];
  // Available only to judge/admin for sharing private links
  accessLinks?: {
    judgePath: string;
    p1Path: string;
    p2Path: string;
  };
}

export interface MatchSummary {
  id: string;
  code: string;
  title: string;
  modeId: GameModeId;
  totalRounds: number;
  currentRound: number;
  status: MatchStatus;
  p1Name: string;
  p2Name: string;
  p1Ready: boolean;
  p2Ready: boolean;
  p1Hp: number;
  p2Hp: number;
  createdAt: string;
}

export interface LibrarySnapshot {
  cards: CardDef[];
  anime: AnimeSeries[];
  rarities: RarityDef[];
  elements: ElementDef[];
  traits: TraitDef[];
  abilities: AbilityDef[];
  modes: GameModeDef[];
  settings: PlatformSettings;
}

export interface AuthSession {
  sessionToken: string;
  role: UserRole;
  displayName: string;
  matchId?: string;
  playerSlot?: PlayerSlot;
}

export interface WsNotification {
  id: string;
  level: 'info' | 'success' | 'warning' | 'danger';
  messageEn: string;
  messageAr: string;
  timestamp: string;
}

export type WsServerMessage =
  | { type: 'auth:ok'; role: UserRole; matchId: string }
  | { type: 'auth:error'; error: string }
  | { type: 'match:state'; match: MatchView }
  | { type: 'match:notification'; notification: WsNotification }
  | { type: 'pong' };
