import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { t } from '../../shared/i18n';
import { getAbilityDisplayStatus } from '../../shared/rules';
import type {
  AbilityDisplayStatus,
  CardDef,
  Language,
  MatchView,
  PlayerSlot,
} from '../../shared/types';
import { AnimeCard } from '../ui/AnimeCard';
import { ConfirmModal } from '../ui/ConfirmModal';

export function RoundPresentationPage({
  lang,
  match,
  roundNumber,
  isJudge,
  viewerSlot,
  onInspectCard,
  onOpenRound,
  onOpenHealth,
  onBackDashboard,
  onRequestAbility,
  onDecideAbility,
  onSaveNote,
  onTogglePause,
  onCompleteMatch,
}: {
  lang: Language;
  match: MatchView;
  roundNumber: number;
  isJudge: boolean;
  viewerSlot?: PlayerSlot;
  onInspectCard: (card: CardDef) => void;
  onOpenRound: (num: number) => Promise<void>;
  onOpenHealth: () => void;
  onBackDashboard: () => void;
  onRequestAbility: (cardId: string, abilityId: string, roundNum: number) => Promise<void>;
  onDecideAbility: (requestId: string, decision: 'approved' | 'rejected', note?: string) => Promise<void>;
  onSaveNote: (roundNum: number, note: string) => Promise<void>;
  onTogglePause: (paused: boolean) => Promise<void>;
  onCompleteMatch: (winnerNote?: string) => Promise<void>;
}) {
  const round = match.rounds.find((r) => r.roundNumber === roundNumber);
  const prevRound = match.rounds.find((r) => r.roundNumber === roundNumber - 1);
  const [note, setNote] = useState(round?.notes ?? '');
  const [noteSaved, setNoteSaved] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [winnerNote, setWinnerNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNote(round?.notes ?? '');
  }, [roundNumber, round?.notes]);

  const statusMeta = (status: AbilityDisplayStatus) => {
    switch (status) {
      case 'pending':
        return { label: t(lang, 'abilityPending'), cls: 'text-[#fde68a] border-[#f0cb72]/50 bg-[#52370c]/55' };
      case 'approved':
        return { label: t(lang, 'abilityApproved'), cls: 'text-[#a7f3d0] border-[#34d399]/50 bg-[#0d4736]/60' };
      case 'rejected':
        return { label: t(lang, 'abilityRejected'), cls: 'text-[#fecdd3] border-[#fb7185]/50 bg-[#6e1227]/60' };
      case 'used':
        return { label: t(lang, 'abilityUsed'), cls: 'text-[#c4b5c0] border-[#7c6a71]/50 bg-[#2c1a22]/70' };
      default:
        return { label: t(lang, 'abilityAvailable'), cls: 'text-[#cffafe] border-[#22d3ee]/45 bg-[#0e394a]/50' };
    }
  };

  const renderAbilityPanel = (slot: PlayerSlot, card?: CardDef) => {
    const player = match.players[slot];
    if (!card || !card.ability) {
      return (
        <div className="qg-surface rounded-2xl p-4 text-xs text-[#a89098]">
          {t(lang, 'noCardForRound')}
        </div>
      );
    }

    const displayStatus = getAbilityDisplayStatus({
      playerSlot: slot,
      cardId: card.id,
      abilityId: card.ability.id,
      usedAbilityKeys: match.usedAbilityKeys,
      requests: match.abilityRequests,
    });
    const badge = statusMeta(displayStatus);
    const pendingReq = match.abilityRequests.find(
      (r) =>
        r.playerSlot === slot &&
        r.cardId === card.id &&
        r.abilityId === card.ability?.id &&
        r.status === 'pending'
    );
    const canPlayerRequest =
      viewerSlot === slot &&
      match.status === 'active' &&
      (displayStatus === 'available' || displayStatus === 'rejected');

    return (
      <div className="qg-surface rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#d4c0c7]">
              {player.name} · {lang === 'ar' ? card.nameAr : card.nameEn}
            </div>
            <h3 className="text-sm font-bold text-[#faf5f0] flex items-center gap-1.5 mt-0.5">
              <Sparkles className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />
              <span className="truncate">
                {lang === 'ar' ? card.ability.nameAr : card.ability.nameEn}
              </span>
            </h3>
          </div>
          <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 ${badge.cls}`}>
            {badge.label}
          </span>
        </div>

        <p className="text-xs text-[#cbb8be] leading-relaxed">
          {lang === 'ar' ? card.ability.descriptionAr : card.ability.descriptionEn}
        </p>

        {canPlayerRequest && (
          <button
            type="button"
            disabled={busy}
            data-testid={`request-ability-${slot}`}
            onClick={async () => {
              setBusy(true);
              try {
                await onRequestAbility(card.id, card.ability!.id, roundNumber);
              } finally {
                setBusy(false);
              }
            }}
            className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#5b21b6] hover:bg-[#6d28d9] border border-[#c084fc]/50 text-white"
          >
            {displayStatus === 'rejected' ? t(lang, 'reRequestAbility') : t(lang, 'requestAbility')}
          </button>
        )}

        {isJudge && pendingReq && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              data-testid={`approve-ability-${slot}`}
              onClick={async () => {
                setBusy(true);
                try {
                  await onDecideAbility(pendingReq.id, 'approved');
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-[#0c4a38] hover:bg-[#0f634a] border border-[#34d399]/60 text-[#d1fae5]"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t(lang, 'approve')}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              data-testid={`reject-ability-${slot}`}
              onClick={async () => {
                setBusy(true);
                try {
                  await onDecideAbility(pendingReq.id, 'rejected');
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-[#6e1227] hover:bg-[#931835] border border-[#fb7185]/60 text-[#ffe4e6]"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t(lang, 'reject')}</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
      {/* Round Header & Manual Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4a64a]/20 pb-4">
        <div>
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 text-xs text-[#cbb8be] hover:text-[#f3d27d] mb-1.5"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${lang === 'ar' ? 'rotate-180' : ''}`} />
            <span>{isJudge ? t(lang, 'backToDashboard') : t(lang, 'playerLiveTab')}</span>
          </button>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1
              data-testid="round-heading"
              className="font-display text-2xl sm:text-4xl font-extrabold text-[#faf5f0]"
            >
              {t(lang, 'roundTitle')} {roundNumber}
            </h1>
            <span className="text-sm font-mono tabular-nums text-[#f0cb72]">
              {t(lang, 'ofTotal')} {match.totalRounds}
            </span>
            <span className="text-xs text-[#cbb8be]">
              {match.code} · {t(lang, match.status === 'paused' ? 'statusPaused' : match.status === 'completed' ? 'statusCompleted' : 'statusActive')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenHealth}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2a0a16] border border-[#ef4444]/45 text-[#fecdd3] hover:border-[#fb7185]"
          >
            <Heart className="w-3.5 h-3.5 text-[#ef4444]" />
            <span>{t(lang, 'openHealthPage')}</span>
          </button>

          {isJudge && match.status !== 'completed' && (
            <>
              <button
                type="button"
                onClick={() => onTogglePause(match.status !== 'paused')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2a0a16] border border-[#f0cb72]/40 text-[#fde68a]"
              >
                {match.status === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{match.status === 'paused' ? t(lang, 'resumeMatchBtn') : t(lang, 'pauseMatchBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmEndOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#6e1227] border border-[#fb7185]/50 text-[#ffe4e6]"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{t(lang, 'completeMatchBtn')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Health Summary Strip */}
      <div className="grid grid-cols-2 gap-4">
        <div className="qg-surface rounded-xl px-4 py-3 flex items-center justify-between border border-[#22d3ee]/35">
          <div className="min-w-0">
            <div className="text-[11px] text-[#67e8f9] font-semibold">Player 1</div>
            <div className="font-display font-bold text-sm sm:text-base text-[#faf5f0] truncate">
              {match.players.p1.name}
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-2xl font-bold tabular-nums text-[#faf5f0]">
            <Heart className="w-4 h-4 text-[#ef4444]" fill="currentColor" />
            <span data-testid="round-hp-p1">{match.players.p1.hp}</span>
          </div>
        </div>
        <div className="qg-surface rounded-xl px-4 py-3 flex items-center justify-between border border-[#a855f7]/35">
          <div className="min-w-0">
            <div className="text-[11px] text-[#d8b4fe] font-semibold">Player 2</div>
            <div className="font-display font-bold text-sm sm:text-base text-[#faf5f0] truncate">
              {match.players.p2.name}
            </div>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-2xl font-bold tabular-nums text-[#faf5f0]">
            <Heart className="w-4 h-4 text-[#ef4444]" fill="currentColor" />
            <span data-testid="round-hp-p2">{match.players.p2.hp}</span>
          </div>
        </div>
      </div>

      {/* Versus Presentation Stage (NO auto-reveal, NO auto-winner) */}
      <section className="qg-surface-elevated rounded-2xl p-5 sm:p-8">
        <p className="text-xs text-[#a89098] text-center mb-5">{t(lang, 'manualOnlyNotice')}</p>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6 items-center max-w-4xl mx-auto">
          {/* Player 1 Card (3:4 vertical) */}
          <div className="flex flex-col items-center gap-3">
            <div className="text-sm font-display font-bold text-[#67e8f9]">
              {match.players.p1.name}
            </div>
            <div className="w-full max-w-[260px]">
              {round?.p1Card ? (
                <AnimeCard
                  card={round.p1Card}
                  lang={lang}
                  position={roundNumber}
                  onInspect={onInspectCard}
                  testId="round-card-p1"
                />
              ) : (
                <div className="w-full aspect-[3/4] rounded-xl border border-dashed border-[#d4a64a]/35 bg-[#14040a] flex items-center justify-center p-4 text-center text-xs text-[#a89098]">
                  {t(lang, 'noCardForRound')}
                </div>
              )}
            </div>
          </div>

          {/* Center VS Emblem */}
          <div className="flex flex-col items-center justify-center py-1">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#5e162e] to-[#1a050c] border-2 border-[#f0cb72] flex items-center justify-center shadow-[0_0_30px_-8px_rgba(212,166,74,0.65)]">
              <span className="font-display text-xl sm:text-2xl font-extrabold text-[#f3d27d]">
                {t(lang, 'versusLabel')}
              </span>
            </div>
          </div>

          {/* Player 2 Card (3:4 vertical) */}
          <div className="flex flex-col items-center gap-3">
            <div className="text-sm font-display font-bold text-[#d8b4fe]">
              {match.players.p2.name}
            </div>
            <div className="w-full max-w-[260px]">
              {round?.p2Card ? (
                <AnimeCard
                  card={round.p2Card}
                  lang={lang}
                  position={roundNumber}
                  onInspect={onInspectCard}
                  testId="round-card-p2"
                />
              ) : (
                <div className="w-full aspect-[3/4] rounded-xl border border-dashed border-[#d4a64a]/35 bg-[#14040a] flex items-center justify-center p-4 text-center text-xs text-[#a89098]">
                  {t(lang, 'noCardForRound')}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Round Abilities Panel */}
      <section>
        <h2 className="font-display text-lg font-bold text-[#f6e2a9] mb-3">
          {t(lang, 'roundAbilitiesTitle')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderAbilityPanel('p1', round?.p1Card)}
          {renderAbilityPanel('p2', round?.p2Card)}
        </div>
      </section>

      {/* Previous Round Reference & Judge Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="qg-surface rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#f0cb72] mb-2">
            {t(lang, 'previousRoundSummary')}
          </div>
          {prevRound ? (
            <div className="text-xs sm:text-sm text-[#e0ccd3] flex flex-col gap-1">
              <div className="font-mono text-[#cbb8be]">
                R{prevRound.roundNumber}: {match.players.p1.name} ({prevRound.hpAtStartP1} HP) vs{' '}
                {match.players.p2.name} ({prevRound.hpAtStartP2} HP)
              </div>
              <div>
                {prevRound.p1Card ? (lang === 'ar' ? prevRound.p1Card.nameAr : prevRound.p1Card.nameEn) : '—'}
                <span className="mx-2 text-[#8f7680]">vs</span>
                {prevRound.p2Card ? (lang === 'ar' ? prevRound.p2Card.nameAr : prevRound.p2Card.nameEn) : '—'}
              </div>
              {prevRound.notes && <p className="text-xs text-[#a89098] mt-1">{prevRound.notes}</p>}
            </div>
          ) : (
            <p className="text-xs text-[#a89098]">{t(lang, 'noPreviousRound')}</p>
          )}
        </div>

        {isJudge && (
          <div className="qg-surface rounded-2xl p-4 flex flex-col gap-2">
            <label htmlFor="round-note" className="text-xs font-semibold text-[#f0cb72]">
              {t(lang, 'roundNotesLabel')}
            </label>
            <div className="flex gap-2">
              <input
                id="round-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={lang === 'ar' ? 'أضف ملاحظة لهذه الجولة...' : 'Add ruling notes for this round...'}
                className="flex-1 rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-xs text-[#faf5f0]"
              />
              <button
                type="button"
                onClick={async () => {
                  await onSaveNote(roundNumber, note);
                  setNoteSaved(true);
                  window.setTimeout(() => setNoteSaved(false), 1400);
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/40 text-[#f3d27d]"
              >
                {noteSaved ? t(lang, 'copied') : t(lang, 'saveNote')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Judge Manual Round Navigation Bar */}
      {isJudge && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#d4a64a]/20">
          <button
            type="button"
            disabled={roundNumber <= 1}
            onClick={() => onOpenRound(roundNumber - 1)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#2a0a16] border border-[#d4a64a]/35 text-[#faf5f0] disabled:opacity-40"
          >
            <ChevronLeft className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} />
            <span>{t(lang, 'previousRound')}</span>
          </button>

          <button
            type="button"
            disabled={roundNumber >= match.totalRounds || match.status === 'completed'}
            data-testid="next-round-btn"
            onClick={() => onOpenRound(roundNumber + 1)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold qg-gold-button disabled:opacity-40"
          >
            <span>{t(lang, 'nextRound')}</span>
            <ChevronRight className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} />
          </button>
        </div>
      )}

      <ConfirmModal
        open={confirmEndOpen}
        lang={lang}
        danger
        title={t(lang, 'completeMatchBtn')}
        message={t(lang, 'confirmCompleteMatchBody')}
        noteValue={winnerNote}
        notePlaceholder={t(lang, 'winnerNotePlaceholder')}
        onNoteChange={setWinnerNote}
        onCancel={() => setConfirmEndOpen(false)}
        onConfirm={async () => {
          setConfirmEndOpen(false);
          await onCompleteMatch(winnerNote);
        }}
      />
    </div>
  );
}
