import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Heart,
  Lock,
  Save,
  Sparkles,
  Swords,
} from 'lucide-react';
import { t } from '../../shared/i18n';
import { getAbilityDisplayStatus, reorderList } from '../../shared/rules';
import type { CardDef, Language, MatchView, PlayerSlot } from '../../shared/types';
import { AnimeCard } from '../ui/AnimeCard';
import { ConfirmModal } from '../ui/ConfirmModal';

type PlayerTab = 'prep' | 'collection' | 'ordering' | 'live';

export function PlayerPortalPage({
  lang,
  match,
  slot,
  wsConnected,
  onInspectCard,
  onSaveOrder,
  onConfirmOrder,
  onSetReady,
  onRequestAbility,
}: {
  lang: Language;
  match: MatchView;
  slot: PlayerSlot;
  wsConnected: boolean;
  onInspectCard: (card: CardDef) => void;
  onSaveOrder: (orderedCardIds: string[]) => Promise<void>;
  onConfirmOrder: () => Promise<void>;
  onSetReady: (ready: boolean) => Promise<void>;
  onRequestAbility: (cardId: string, abilityId: string, roundNumber: number) => Promise<void>;
}) {
  const player = match.players[slot];
  const [tab, setTab] = useState<PlayerTab>(match.status === 'preparation' ? 'prep' : 'live');
  const [orderedCards, setOrderedCards] = useState<CardDef[]>(
    match.cardsRevealed ? player.cards ?? [] : []
  );
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmLockOpen, setConfirmLockOpen] = useState(false);
  const [prevRevealed, setPrevRevealed] = useState(match.cardsRevealed);

  const myNumbers = player.selectedNumbers ?? [];
  const poolEntries = match.numberPoolStatus ?? [];

  // Sync incoming revealed cards when not actively dirty
  useEffect(() => {
    if (!match.cardsRevealed) {
      setOrderedCards([]);
      setDirty(false);
      return;
    }
    if (!dirty && player.cards) {
      setOrderedCards(player.cards);
    }
  }, [match.cardsRevealed, player.cards, dirty]);

  // Auto-open ordering tab when the judge reveals the player's chosen cards
  useEffect(() => {
    if (!prevRevealed && match.cardsRevealed && match.status === 'preparation') {
      setTab('ordering');
    }
    setPrevRevealed(match.cardsRevealed);
  }, [prevRevealed, match.cardsRevealed, match.status]);

  useEffect(() => {
    if (match.status === 'active' && tab === 'prep') {
      setTab('live');
    }
  }, [match.status, tab]);

  const moveCard = (from: number, to: number) => {
    if (player.orderConfirmed || match.status !== 'preparation') return;
    if (to < 0 || to >= orderedCards.length || from === to) return;
    setOrderedCards((prev) => reorderList(prev, from, to));
    setDirty(true);
  };

  const handleSaveOrder = async () => {
    setBusy(true);
    try {
      await onSaveOrder(orderedCards.map((c) => c.id));
      setDirty(false);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmOrder = async () => {
    setConfirmLockOpen(false);
    setBusy(true);
    try {
      if (dirty) {
        await onSaveOrder(orderedCards.map((c) => c.id));
        setDirty(false);
      }
      await onConfirmOrder();
    } finally {
      setBusy(false);
    }
  };

  const accentText = slot === 'p1' ? 'text-[#67e8f9]' : 'text-[#d8b4fe]';
  const accentBorder = slot === 'p1' ? 'border-[#22d3ee]/40' : 'border-[#a855f7]/40';

  const currentRound = match.rounds.find((r) => r.roundNumber === match.currentRound);
  const myRoundCard = slot === 'p1' ? currentRound?.p1Card : currentRound?.p2Card;
  const oppRoundCard = slot === 'p1' ? currentRound?.p2Card : currentRound?.p1Card;
  const opponent = match.players[slot === 'p1' ? 'p2' : 'p1'];

  const myAbilityStatus =
    myRoundCard && myRoundCard.ability
      ? getAbilityDisplayStatus({
          playerSlot: slot,
          cardId: myRoundCard.id,
          abilityId: myRoundCard.ability.id,
          usedAbilityKeys: match.usedAbilityKeys,
          requests: match.abilityRequests,
        })
      : null;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
      {/* Player Header */}
      <div className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${accentBorder}`}>
        <div>
          <div className="text-xs font-semibold flex flex-wrap items-center gap-2 text-[#cbb8be]">
            <span className={accentText}>{slot === 'p1' ? 'Player 1' : 'Player 2'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#f0cb72]">{match.code}</span>
            <span aria-hidden="true">·</span>
            <span>{wsConnected ? t(lang, 'connected') : t(lang, 'disconnected')}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#faf5f0] mt-0.5">
            {player.name}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-[#14040a] border border-[#ef4444]/40 px-4 py-2 flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#ef4444]" fill="currentColor" />
            <span className="font-mono text-2xl font-bold tabular-nums text-[#faf5f0]" data-testid={`player-hp-${slot}`}>
              {player.hp}
            </span>
            <span className="text-xs text-[#a89098] font-mono">HP</span>
          </div>
        </div>
      </div>

      {/* Player Tabs */}
      <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 qg-scrollbar">
        {[
          { id: 'prep' as const, label: t(lang, 'playerPrepTitle') },
          { id: 'collection' as const, label: `${t(lang, 'playerCollectionTab')} (${orderedCards.length})` },
          { id: 'ordering' as const, label: t(lang, 'playerOrderingTab') },
          { id: 'live' as const, label: t(lang, 'playerLiveTab') },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              tab === item.id
                ? 'bg-[#3d1021] border-[#f0cb72] text-[#fde68a]'
                : 'bg-[#1a060d] border-[#d4a64a]/20 text-[#cbb8be] hover:border-[#d4a64a]/50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* PREPARATION TAB */}
      {tab === 'prep' && !match.cardsRevealed && (
        <div className="flex flex-col gap-5">
          <div className="qg-surface rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#f6e2a9] flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[#f0cb72]" />
                  <span>{t(lang, 'waitingForJudgeNumbers')}</span>
                </h2>
                <p className="text-xs sm:text-sm text-[#cbb8be] mt-1.5 leading-relaxed max-w-2xl">
                  {t(lang, 'playerPickNumbersHint')}
                </p>
              </div>
              <div className="rounded-xl bg-[#14040a] border border-[#d4a64a]/35 px-4 py-2 text-center shrink-0">
                <div className="text-[10px] text-[#cbb8be]">{t(lang, 'yourNumbersLabel')}</div>
                <div className="font-mono text-xl font-bold tabular-nums text-[#fde68a]">
                  {myNumbers.length} / {match.totalRounds}
                </div>
              </div>
            </div>

            {myNumbers.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#d4a64a]/15">
                <span className="text-xs text-[#cbb8be]">{t(lang, 'yourNumbersLabel')}:</span>
                {myNumbers.map((num) => (
                  <span
                    key={num}
                    className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold border ${
                      slot === 'p1'
                        ? 'bg-[#0e394a] border-[#22d3ee] text-[#cffafe]'
                        : 'bg-[#381459] border-[#a855f7] text-[#f3e8ff]'
                    }`}
                  >
                    #{num}
                  </span>
                ))}
              </div>
            )}
          </div>

          {poolEntries.length > 0 && (
            <div className="qg-surface rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#cbb8be]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#14040a] border border-[#d4a64a]/30 inline-block" />
                  {t(lang, 'availableNumberLabel')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-3 h-3 rounded border inline-block ${
                      slot === 'p1'
                        ? 'bg-[#0e394a] border-[#22d3ee]'
                        : 'bg-[#381459] border-[#a855f7]'
                    }`}
                  />
                  {t(lang, 'yourNumbersLabel')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#2b1019] border border-[#6e4a56] inline-block" />
                  {t(lang, 'takenNumberLabel')}
                </span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
                {poolEntries.map((entry) => {
                  const isMine = entry.owner === slot;
                  const isTaken = entry.owner !== null && entry.owner !== slot;
                  return (
                    <div
                      key={entry.number}
                      className={`aspect-[3/4] rounded-lg border font-mono font-bold tabular-nums text-xs sm:text-sm flex flex-col items-center justify-center ${
                        isMine
                          ? slot === 'p1'
                            ? 'bg-[#0e394a] border-[#22d3ee] text-[#cffafe]'
                            : 'bg-[#381459] border-[#a855f7] text-[#f3e8ff]'
                          : isTaken
                            ? 'bg-[#2b1019]/70 border-[#6e4a56]/60 text-[#8b6f78]'
                            : 'bg-[#14040a] border-[#d4a64a]/25 text-[#d4c0c7]'
                      }`}
                    >
                      <span>#{entry.number}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'prep' && match.cardsRevealed && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="qg-surface rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-display text-xl font-bold text-[#f6e2a9]">
              {t(lang, 'playerPrepTitle')}
            </h2>
            <div className="flex flex-col gap-2 text-sm text-[#e0ccd3]">
              <div>
                {t(lang, 'assignedCardsLabel')}:{' '}
                <span className="font-mono font-bold tabular-nums text-[#faf5f0]">
                  {orderedCards.length} / {match.totalRounds}
                </span>
              </div>
              <div>
                Status:{' '}
                <span className={player.ready ? 'text-[#34d399] font-semibold' : 'text-[#fde68a] font-semibold'}>
                  {player.ready
                    ? t(lang, 'ready')
                    : player.orderConfirmed
                      ? t(lang, 'confirmed')
                      : t(lang, 'drafting')}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTab('collection')}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/35 text-[#faf5f0]"
              >
                {t(lang, 'playerCollectionTab')}
              </button>
              <button
                type="button"
                onClick={() => setTab('ordering')}
                className="px-4 py-2.5 rounded-xl text-xs font-bold qg-gold-button"
              >
                {t(lang, 'playerOrderingTab')}
              </button>
            </div>
          </div>

          <div className="qg-surface rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-display text-xl font-bold text-[#faf5f0]">
              {t(lang, 'declareReady')}
            </h2>
            <p className="text-xs sm:text-sm text-[#cbb8be] leading-relaxed">
              {player.orderConfirmed
                ? t(lang, 'orderLockedNotice')
                : t(lang, 'dragHint')}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              {!player.orderConfirmed && (
                <button
                  type="button"
                  disabled={busy}
                  data-testid="confirm-order-btn"
                  onClick={() => setConfirmLockOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold qg-gold-button"
                >
                  <Lock className="w-4 h-4" />
                  <span>{t(lang, 'confirmOrder')}</span>
                </button>
              )}
              {player.orderConfirmed && match.status === 'preparation' && (
                <button
                  type="button"
                  disabled={busy}
                  data-testid="toggle-ready-btn"
                  onClick={() => onSetReady(!player.ready)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold border ${
                    player.ready
                      ? 'bg-[#2a0a16] border-[#d4a64a]/40 text-[#fde68a]'
                      : 'bg-[#0c4a38] border-[#34d399]/60 text-[#d1fae5]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{player.ready ? t(lang, 'cancelReady') : t(lang, 'declareReady')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COLLECTION TAB (Only the player's revealed round cards) */}
      {tab === 'collection' && (
        !match.cardsRevealed ? (
          <div className="qg-surface rounded-2xl p-8 text-center">
            <Lock className="w-8 h-8 text-[#f0cb72] mx-auto mb-3" />
            <p className="text-sm text-[#e0ccd3]">{t(lang, 'cardsHiddenUntilReveal')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {orderedCards.map((card, idx) => (
              <AnimeCard
                key={card.id}
                card={card}
                lang={lang}
                position={idx + 1}
                onInspect={onInspectCard}
              />
            ))}
          </div>
        )
      )}

      {/* ORDERING TAB (Drag-and-drop + Touch Up/Down) */}
      {tab === 'ordering' && (
        !match.cardsRevealed ? (
          <div className="qg-surface rounded-2xl p-8 text-center">
            <Lock className="w-8 h-8 text-[#f0cb72] mx-auto mb-3" />
            <p className="text-sm text-[#e0ccd3]">{t(lang, 'cardsHiddenUntilReveal')}</p>
          </div>
        ) : (
        <div className="flex flex-col gap-5">
          <div className="qg-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-[#e0ccd3] flex items-center gap-2">
              {player.orderConfirmed ? (
                <>
                  <Lock className="w-4 h-4 text-[#f0cb72] shrink-0" />
                  <span>{t(lang, 'orderLockedNotice')}</span>
                </>
              ) : (
                <span>{t(lang, 'dragHint')}</span>
              )}
            </div>

            {!player.orderConfirmed && match.status === 'preparation' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy || !dirty}
                  onClick={handleSaveOrder}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/40 text-[#faf5f0] disabled:opacity-45"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{t(lang, 'saveOrder')}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmLockOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold qg-gold-button"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{t(lang, 'confirmOrder')}</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {orderedCards.map((card, idx) => (
              <div
                key={card.id}
                draggable={!player.orderConfirmed && match.status === 'preparation'}
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  if (!player.orderConfirmed && match.status === 'preparation') {
                    e.preventDefault();
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    moveCard(dragIdx, idx);
                  }
                  setDragIdx(null);
                }}
                onDragEnd={() => setDragIdx(null)}
                className={`flex flex-col gap-1.5 transition-opacity ${
                  dragIdx === idx ? 'opacity-50' : 'opacity-100'
                }`}
              >
                <AnimeCard
                  card={card}
                  lang={lang}
                  position={idx + 1}
                  compact
                  onInspect={onInspectCard}
                />
                {!player.orderConfirmed && match.status === 'preparation' && (
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#cbb8be]">
                      <GripVertical className="w-3.5 h-3.5 text-[#d4a64a]" />
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label={`${t(lang, 'moveUp')} ${lang === 'ar' ? card.nameAr : card.nameEn}`}
                        onClick={() => moveCard(idx, idx - 1)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#2a0a16] border border-[#d4a64a]/30 text-[#faf5f0] disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedCards.length - 1}
                        aria-label={`${t(lang, 'moveDown')} ${lang === 'ar' ? card.nameAr : card.nameEn}`}
                        onClick={() => moveCard(idx, idx + 1)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#2a0a16] border border-[#d4a64a]/30 text-[#faf5f0] disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        )
      )}

      {/* LIVE MATCH TAB */}
      {tab === 'live' && (
        <div className="flex flex-col gap-6">
          {match.status === 'preparation' ? (
            <div className="qg-surface rounded-2xl p-8 text-center">
              <Swords className="w-8 h-8 text-[#f0cb72] mx-auto mb-3" />
              <p className="text-sm text-[#e0ccd3]">
                {lang === 'ar'
                  ? 'المباراة في مرحلة التجهيز. سيفتح الحكم الجولة 1 فور إعلان جاهزية اللاعبين.'
                  : 'Match is in preparation. The judge will open Round 1 once both players are ready.'}
              </p>
            </div>
          ) : (
            <>
              <div className="qg-surface-elevated rounded-2xl p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#faf5f0]">
                    {t(lang, 'roundTitle')} {match.currentRound} {t(lang, 'ofTotal')} {match.totalRounds}
                  </h2>
                  <span className="text-xs text-[#cbb8be]">
                    {opponent.name}: <span className="font-mono font-bold text-[#faf5f0] tabular-nums">{opponent.hp} HP</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-5 items-center max-w-3xl mx-auto">
                  <div className="flex flex-col items-center gap-2">
                    <span className={`text-xs font-bold ${accentText}`}>{player.name}</span>
                    <div className="w-full max-w-[230px]">
                      {myRoundCard && (
                        <AnimeCard card={myRoundCard} lang={lang} position={match.currentRound} onInspect={onInspectCard} />
                      )}
                    </div>
                  </div>
                  <div className="font-display text-xl font-extrabold text-[#f3d27d] text-center">
                    {t(lang, 'versusLabel')}
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-xs font-bold text-[#cbb8be]">{opponent.name}</span>
                    <div className="w-full max-w-[230px]">
                      {oppRoundCard && (
                        <AnimeCard card={oppRoundCard} lang={lang} position={match.currentRound} onInspect={onInspectCard} />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Player Ability Request Control */}
              {myRoundCard && myRoundCard.ability && myAbilityStatus && (
                <div className="qg-surface rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border border-[#a855f7]/40">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#c084fc] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar' ? myRoundCard.ability.nameAr : myRoundCard.ability.nameEn}
                      </span>
                      <span className="text-[#8f7680]">·</span>
                      <span className="text-[#f3d27d]">
                        {t(
                          lang,
                          myAbilityStatus === 'pending'
                            ? 'abilityPending'
                            : myAbilityStatus === 'approved'
                              ? 'abilityApproved'
                              : myAbilityStatus === 'rejected'
                                ? 'abilityRejected'
                                : myAbilityStatus === 'used'
                                  ? 'abilityUsed'
                                  : 'abilityAvailable'
                        )}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#e0ccd3] mt-1">
                      {lang === 'ar'
                        ? myRoundCard.ability.descriptionAr
                        : myRoundCard.ability.descriptionEn}
                    </p>
                  </div>
                  {(myAbilityStatus === 'available' || myAbilityStatus === 'rejected') &&
                    match.status === 'active' && (
                      <button
                        type="button"
                        disabled={busy}
                        data-testid="player-request-ability-btn"
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onRequestAbility(myRoundCard.id, myRoundCard.ability!.id, match.currentRound);
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#5b21b6] hover:bg-[#6d28d9] border border-[#c084fc]/60 text-white whitespace-nowrap"
                      >
                        {myAbilityStatus === 'rejected' ? t(lang, 'reRequestAbility') : t(lang, 'requestAbility')}
                      </button>
                    )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      <ConfirmModal
        open={confirmLockOpen}
        lang={lang}
        title={t(lang, 'confirmOrder')}
        message={t(lang, 'confirmLockOrderBody')}
        onCancel={() => setConfirmLockOpen(false)}
        onConfirm={handleConfirmOrder}
      />
    </div>
  );
}
