import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Flag,
  Heart,
  History,
  Lock,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Swords,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { t } from '../../shared/i18n';
import type { Language, MatchView, PlayerSlot } from '../../shared/types';
import { ConfirmModal } from '../ui/ConfirmModal';

type JudgeTab =
  | 'overview'
  | 'players'
  | 'selection'
  | 'rounds'
  | 'abilities'
  | 'history'
  | 'settings';

export function JudgeDashboardPage({
  lang,
  match,
  wsConnected,
  onStartMatch,
  onOpenRound,
  onOpenHealth,
  onAssignNumbers,
  onRevealCards,
  onResetNumbers,
  onUnlockOrder,
  onDecideAbility,
  onTogglePause,
  onCompleteMatch,
  onOpenRoleView,
  onOpenAdminLibrary,
}: {
  lang: Language;
  match: MatchView;
  wsConnected: boolean;
  onStartMatch: () => Promise<void>;
  onOpenRound: (num: number) => Promise<void>;
  onOpenHealth: () => void;
  onAssignNumbers: (p1Numbers: number[], p2Numbers: number[]) => Promise<void>;
  onRevealCards: () => Promise<void>;
  onResetNumbers: () => Promise<void>;
  onUnlockOrder: (slot: PlayerSlot) => Promise<void>;
  onDecideAbility: (requestId: string, decision: 'approved' | 'rejected', note?: string) => Promise<void>;
  onTogglePause: (paused: boolean) => Promise<void>;
  onCompleteMatch: (note?: string) => Promise<void>;
  onOpenRoleView: (role: 'p1' | 'p2') => void;
  onOpenAdminLibrary: () => void;
}) {
  const [tab, setTab] = useState<JudgeTab>(
    match.status === 'preparation' && !match.cardsRevealed ? 'selection' : 'overview'
  );
  const [activeAssignSlot, setActiveAssignSlot] = useState<PlayerSlot>('p1');
  const [assignBusy, setAssignBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [winnerNote, setWinnerNote] = useState('');

  const p1Numbers = match.players.p1.selectedNumbers ?? [];
  const p2Numbers = match.players.p2.selectedNumbers ?? [];
  const poolEntries =
    match.numberPoolStatus && match.numberPoolStatus.length > 0
      ? match.numberPoolStatus
      : Array.from({ length: match.poolSize || 0 }, (_, idx) => ({
          number: idx + 1,
          owner: p1Numbers.includes(idx + 1)
            ? ('p1' as PlayerSlot)
            : p2Numbers.includes(idx + 1)
              ? ('p2' as PlayerSlot)
              : null,
        }));

  const readyToReveal =
    !match.cardsRevealed &&
    p1Numbers.length === match.totalRounds &&
    p2Numbers.length === match.totalRounds;

  const handleToggleNumber = async (num: number) => {
    if (assignBusy || match.status !== 'preparation' || match.cardsRevealed) return;
    const isP1 = p1Numbers.includes(num);
    const isP2 = p2Numbers.includes(num);

    if (activeAssignSlot === 'p1') {
      if (isP2) return;
      const nextP1 = isP1
        ? p1Numbers.filter((n) => n !== num)
        : p1Numbers.length < match.totalRounds
          ? [...p1Numbers, num]
          : p1Numbers;
      if (nextP1.length === p1Numbers.length && !isP1) return;
      setAssignBusy(true);
      try {
        await onAssignNumbers(nextP1, p2Numbers);
      } finally {
        setAssignBusy(false);
      }
    } else {
      if (isP1) return;
      const nextP2 = isP2
        ? p2Numbers.filter((n) => n !== num)
        : p2Numbers.length < match.totalRounds
          ? [...p2Numbers, num]
          : p2Numbers;
      if (nextP2.length === p2Numbers.length && !isP2) return;
      setAssignBusy(true);
      try {
        await onAssignNumbers(p1Numbers, nextP2);
      } finally {
        setAssignBusy(false);
      }
    }
  };

  const handleRandomFill = async (slot: PlayerSlot) => {
    if (assignBusy || match.status !== 'preparation' || match.cardsRevealed) return;
    const current = slot === 'p1' ? p1Numbers : p2Numbers;
    const other = slot === 'p1' ? p2Numbers : p1Numbers;
    const need = match.totalRounds - current.length;
    if (need <= 0) return;
    const used = new Set([...current, ...other]);
    const available = poolEntries.map((e) => e.number).filter((n) => !used.has(n));
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }
    const picked = [...current, ...available.slice(0, need)];
    setAssignBusy(true);
    try {
      await onAssignNumbers(
        slot === 'p1' ? picked : p1Numbers,
        slot === 'p2' ? picked : p2Numbers
      );
    } finally {
      setAssignBusy(false);
    }
  };

  const handleClearNumbers = async (slot: PlayerSlot) => {
    if (assignBusy || match.status !== 'preparation' || match.cardsRevealed) return;
    setAssignBusy(true);
    try {
      await onAssignNumbers(slot === 'p1' ? [] : p1Numbers, slot === 'p2' ? [] : p2Numbers);
    } finally {
      setAssignBusy(false);
    }
  };

  const bothReady = match.cardsRevealed && match.players.p1.ready && match.players.p2.ready;
  const pendingAbilities = match.abilityRequests.filter((r) => r.status === 'pending');
  const decidedAbilities = match.abilityRequests.filter((r) => r.status !== 'pending');

  const copyText = async (key: string, relPath: string) => {
    const full = `${window.location.origin}${relPath}`;
    await navigator.clipboard?.writeText(full).catch(() => {});
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1600);
  };

  const tabs: Array<{ id: JudgeTab; label: string; badge?: number }> = [
    { id: 'overview', label: t(lang, 'tabOverview') },
    { id: 'players', label: t(lang, 'tabPlayers') },
    { id: 'selection', label: t(lang, 'tabSelection') },
    { id: 'rounds', label: t(lang, 'tabRounds') },
    { id: 'abilities', label: t(lang, 'tabAbilities'), badge: pendingAbilities.length },
    { id: 'history', label: t(lang, 'tabHistory') },
    { id: 'settings', label: t(lang, 'tabSettings') },
  ];

  const statusText = t(
    lang,
    match.status === 'active'
      ? 'statusActive'
      : match.status === 'paused'
        ? 'statusPaused'
        : match.status === 'completed'
          ? 'statusCompleted'
          : 'statusPreparation'
  );

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d4a64a]/20 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#cbb8be]">
            <span className="font-mono text-[#f0cb72] font-bold">{match.code}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#faf5f0] font-semibold">{statusText}</span>
            <span aria-hidden="true">·</span>
            <span>{wsConnected ? t(lang, 'connected') : t(lang, 'disconnected')}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#faf5f0] mt-1">
            {match.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#cbb8be] mt-0.5">
            {match.players.p1.name} vs {match.players.p2.name} · R{match.currentRound}/{match.totalRounds}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenHealth}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#2a0a16] border border-[#ef4444]/45 text-[#fecdd3] hover:border-[#fb7185] whitespace-nowrap"
          >
            <Heart className="w-4 h-4 text-[#ef4444]" />
            <span>{t(lang, 'openHealthPage')}</span>
          </button>

          {match.status === 'preparation' && (
            <button
              type="button"
              disabled={!bothReady}
              data-testid="start-match-btn"
              onClick={onStartMatch}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold qg-gold-button disabled:opacity-45 whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>{t(lang, 'startMatchBtn')}</span>
            </button>
          )}

          {match.status !== 'preparation' && match.currentRound > 0 && (
            <button
              type="button"
              onClick={() => onOpenRound(match.currentRound)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold qg-gold-button whitespace-nowrap"
            >
              <Swords className="w-4 h-4" />
              <span>
                {t(lang, 'openRoundPage')} {match.currentRound}
              </span>
            </button>
          )}

          {(match.status === 'active' || match.status === 'paused') && (
            <>
              <button
                type="button"
                onClick={() => onTogglePause(match.status === 'active')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#2a0a16] border border-[#f0cb72]/35 text-[#fde68a]"
              >
                {match.status === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{match.status === 'paused' ? t(lang, 'resumeMatchBtn') : t(lang, 'pauseMatchBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmEndOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#6e1227] border border-[#fb7185]/45 text-[#ffe4e6]"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{t(lang, 'completeMatchBtn')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Organized Judge Navigation Tabs */}
      <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 qg-scrollbar" aria-label="Judge sections">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                active
                  ? 'bg-[#3d1021] border-[#f0cb72] text-[#fde68a]'
                  : 'bg-[#1a060d] border-[#d4a64a]/20 text-[#cbb8be] hover:border-[#d4a64a]/50'
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#be123c] text-white text-[10px] font-mono tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(['p1', 'p2'] as PlayerSlot[]).map((slot) => {
              const p = match.players[slot];
              const accent = slot === 'p1' ? 'border-[#22d3ee]/40' : 'border-[#a855f7]/40';
              return (
                <div key={slot} className={`qg-surface rounded-2xl p-5 border ${accent} flex flex-col gap-4`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#cbb8be]">
                        {slot === 'p1' ? 'Player 1' : 'Player 2'} · {p.connected ? t(lang, 'connected') : t(lang, 'disconnected')}
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#faf5f0] mt-0.5">{p.name}</h2>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-3xl font-bold tabular-nums text-[#faf5f0]">
                      <Heart className="w-5 h-5 text-[#ef4444]" fill="currentColor" />
                      <span>{p.hp}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#d4c0c7]">
                    <span className={p.orderConfirmed ? 'text-[#f3d27d] font-semibold' : ''}>
                      {p.orderConfirmed ? t(lang, 'confirmed') : t(lang, 'drafting')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={p.ready ? 'text-[#34d399] font-semibold' : 'text-[#fca5a5]'}>
                      {p.ready ? t(lang, 'ready') : t(lang, 'notReady')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{p.assignedCount} cards</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRoleView(slot)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/35 text-[#faf5f0]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{slot === 'p1' ? t(lang, 'openAsP1') : t(lang, 'openAsP2')}</span>
                    </button>
                    {match.status === 'preparation' && p.orderConfirmed && (
                      <button
                        type="button"
                        onClick={() => onUnlockOrder(slot)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#52370c]/70 border border-[#f0cb72]/50 text-[#fde68a]"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>{t(lang, 'unlockOrder')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {match.status === 'preparation' && !match.cardsRevealed && (
            <div className="rounded-xl bg-[#2a0a16] border border-[#f0cb72]/45 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#fde68a]">
                {t(lang, 'assignNumbersHint')} ({p1Numbers.length}/{match.totalRounds} · {p2Numbers.length}/{match.totalRounds})
              </div>
              <button
                type="button"
                onClick={() => setTab('selection')}
                className="px-4 py-2 rounded-lg text-xs font-bold qg-gold-button whitespace-nowrap"
              >
                {t(lang, 'assignNumbersTitle')}
              </button>
            </div>
          )}

          {match.status === 'preparation' && match.cardsRevealed && !bothReady && (
            <div className="rounded-xl bg-[#2a0a16] border border-[#f0cb72]/35 px-4 py-3 text-sm text-[#fde68a]">
              {t(lang, 'waitingBothReady')}
            </div>
          )}

          {pendingAbilities.length > 0 && (
            <div className="qg-surface rounded-2xl p-5 border border-[#c084fc]/50">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-lg font-bold text-[#f3e8ff] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#c084fc]" />
                  {t(lang, 'pendingRequests')} ({pendingAbilities.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setTab('abilities')}
                  className="text-xs text-[#f0cb72] hover:underline"
                >
                  {t(lang, 'tabAbilities')}
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {pendingAbilities.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl bg-[#14040a] border border-[#c084fc]/35 p-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#faf5f0]">
                        {req.playerName} · {lang === 'ar' ? req.abilityNameAr : req.abilityNameEn}
                      </div>
                      <div className="text-xs text-[#cbb8be]">
                        R{req.roundNumber} · {lang === 'ar' ? req.cardNameAr : req.cardNameEn}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDecideAbility(req.id, 'approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0c4a38] border border-[#34d399]/60 text-[#d1fae5]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {t(lang, 'approve')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDecideAbility(req.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#6e1227] border border-[#fb7185]/60 text-[#ffe4e6]"
                      >
                        <X className="w-3.5 h-3.5" />
                        {t(lang, 'reject')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: PLAYERS */}
      {tab === 'players' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(['p1', 'p2'] as PlayerSlot[]).map((slot) => {
            const p = match.players[slot];
            return (
              <div key={slot} className="qg-surface rounded-2xl p-6 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs text-[#f0cb72] font-semibold">
                  <Users className="w-4 h-4" />
                  <span>{slot === 'p1' ? 'Player 1' : 'Player 2'}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#faf5f0]">{p.name}</h2>
                <div className="text-sm text-[#d4c0c7] flex flex-col gap-1.5 pt-2 border-t border-[#d4a64a]/20">
                  <div>HP: <span className="font-mono font-bold tabular-nums text-[#faf5f0]">{p.hp} / {p.maxHp}</span></div>
                  <div>{t(lang, 'assignedCardsLabel')}: <span className="font-mono tabular-nums text-[#faf5f0]">{p.assignedCount}</span></div>
                  <div>{t(lang, 'tabPrep')}: <span className="font-semibold text-[#f3d27d]">{p.orderConfirmed ? t(lang, 'confirmed') : t(lang, 'drafting')}</span></div>
                  <div>Status: <span className="font-semibold">{p.ready ? t(lang, 'ready') : t(lang, 'notReady')}</span></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: CARD NUMBER SELECTION & ASSIGNMENT (Strict Pre-Match Privacy) */}
      {tab === 'selection' && (
        <div className="flex flex-col gap-5">
          <div className="rounded-xl bg-[#2a0a16] border border-[#f0cb72]/40 px-4 py-3 text-xs sm:text-sm text-[#fde68a] flex items-center gap-2.5">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              {match.cardsRevealed
                ? t(lang, 'numbersRevealedNotice')
                : t(lang, 'judgePrivacyNotice')}
            </span>
          </div>

          {match.status === 'preparation' && !match.cardsRevealed && poolEntries.length > 0 ? (
            <div className="qg-surface rounded-2xl p-5 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4a64a]/20 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#faf5f0]">
                    {t(lang, 'assignNumbersTitle')}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#cbb8be] mt-1">
                    {t(lang, 'assignNumbersHint')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={assignBusy || !readyToReveal}
                    data-testid="reveal-cards-btn"
                    onClick={async () => {
                      setAssignBusy(true);
                      try {
                        await onRevealCards();
                      } finally {
                        setAssignBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold qg-gold-button disabled:opacity-45"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{t(lang, 'revealCardsBtn')}</span>
                  </button>
                </div>
              </div>

              {/* Player target selectors & quick helpers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(['p1', 'p2'] as PlayerSlot[]).map((slot) => {
                  const p = match.players[slot];
                  const nums = slot === 'p1' ? p1Numbers : p2Numbers;
                  const isActive = activeAssignSlot === slot;
                  const full = nums.length >= match.totalRounds;
                  const activeClasses =
                    slot === 'p1'
                      ? 'bg-[#0e394a]/80 border-[#22d3ee] text-[#cffafe]'
                      : 'bg-[#381459]/80 border-[#a855f7] text-[#f3e8ff]';

                  return (
                    <div
                      key={slot}
                      className={`rounded-xl border p-4 flex flex-col gap-3 transition-colors ${
                        isActive ? activeClasses : 'bg-[#14040a] border-[#d4a64a]/25 text-[#d4c0c7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveAssignSlot(slot)}
                          className="text-start flex-1"
                        >
                          <div className="text-[11px] font-semibold opacity-80">
                            {isActive ? `${t(lang, 'assigningFor')} · ` : ''}
                            {slot === 'p1' ? 'Player 1' : 'Player 2'}
                          </div>
                          <div className="font-display text-lg font-bold text-[#faf5f0]">
                            {p.name}
                          </div>
                        </button>
                        <span
                          className={`font-mono text-base font-bold tabular-nums px-3 py-1 rounded-lg border ${
                            full
                              ? 'bg-[#0c4a38]/60 border-[#34d399]/60 text-[#d1fae5]'
                              : 'bg-[#1a060d] border-[#d4a64a]/30 text-[#fde68a]'
                          }`}
                          data-testid={`judge-count-${slot}`}
                        >
                          {nums.length} / {match.totalRounds}
                        </span>
                      </div>

                      {/* Chosen numbers chips */}
                      <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                        {nums.length === 0 ? (
                          <span className="text-[11px] opacity-60">—</span>
                        ) : (
                          nums.map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => {
                                setActiveAssignSlot(slot);
                                void handleToggleNumber(n);
                              }}
                              className="px-2 py-0.5 rounded-md font-mono text-xs font-bold bg-[#14040a]/80 border border-current/40 hover:opacity-80"
                            >
                              #{n}
                            </button>
                          ))
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveAssignSlot(slot)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                            isActive
                              ? 'bg-[#faf5f0]/15 border-current text-white'
                              : 'bg-[#2a0a16] border-[#d4a64a]/30 text-[#faf5f0]'
                          }`}
                        >
                          {isActive ? '✓ ' : ''}
                          {t(lang, 'assigningFor')}
                        </button>
                        <button
                          type="button"
                          disabled={assignBusy || full}
                          data-testid={`random-fill-${slot}`}
                          onClick={() => handleRandomFill(slot)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/30 text-[#fde68a] disabled:opacity-40"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>{t(lang, 'randomFill')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={assignBusy || nums.length === 0}
                          onClick={() => handleClearNumbers(slot)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#14040a] border border-[#fb7185]/35 text-[#fecdd3] disabled:opacity-40"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t(lang, 'clearNumbers')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#cbb8be]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#14040a] border border-[#d4a64a]/30 inline-block" />
                  {t(lang, 'availableNumberLabel')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#0e394a] border border-[#22d3ee] inline-block" />
                  {match.players.p1.name} (P1)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#381459] border border-[#a855f7] inline-block" />
                  {match.players.p2.name} (P2)
                </span>
              </div>

              {/* Interactive Mystery Number Grid */}
              <div
                className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2"
                data-testid="judge-number-pool"
              >
                {poolEntries.map((entry) => {
                  const isP1 = entry.owner === 'p1';
                  const isP2 = entry.owner === 'p2';
                  const blockedByOther =
                    (activeAssignSlot === 'p1' && isP2) || (activeAssignSlot === 'p2' && isP1);
                  const activeFull =
                    activeAssignSlot === 'p1'
                      ? p1Numbers.length >= match.totalRounds && !isP1
                      : p2Numbers.length >= match.totalRounds && !isP2;

                  return (
                    <button
                      key={entry.number}
                      type="button"
                      disabled={assignBusy || blockedByOther || activeFull}
                      data-testid={`pool-num-${entry.number}`}
                      onClick={() => handleToggleNumber(entry.number)}
                      className={`aspect-[3/4] rounded-lg border font-mono font-bold tabular-nums text-xs sm:text-sm flex flex-col items-center justify-center gap-0.5 transition-colors ${
                        isP1
                          ? 'bg-[#0e394a] border-[#22d3ee] text-[#cffafe]'
                          : isP2
                            ? 'bg-[#381459] border-[#a855f7] text-[#f3e8ff]'
                            : 'bg-[#14040a] border-[#d4a64a]/25 text-[#e5d5db] hover:border-[#f0cb72] hover:text-[#fde68a]'
                      } disabled:opacity-45 disabled:cursor-not-allowed`}
                    >
                      <span>#{entry.number}</span>
                      {(isP1 || isP2) && (
                        <span className="text-[9px] font-sans opacity-90">
                          {isP1 ? 'P1' : 'P2'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {match.status === 'preparation' && match.cardsRevealed && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={assignBusy}
                    onClick={async () => {
                      setAssignBusy(true);
                      try {
                        await onResetNumbers();
                      } finally {
                        setAssignBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2a0a16] border border-[#f0cb72]/45 text-[#fde68a]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t(lang, 'resetNumbersBtn')}</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {(['p1', 'p2'] as PlayerSlot[]).map((slot) => {
                  const p = match.players[slot];
                  const slots = p.cardSlots ?? [];
                  return (
                    <div key={slot} className="qg-surface rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <h3 className="font-display text-lg font-bold text-[#faf5f0]">{p.name}</h3>
                        <span className="text-xs font-mono text-[#f0cb72] tabular-nums">
                          {slots.length || p.assignedCount} / {match.totalRounds} ·{' '}
                          {p.orderConfirmed ? t(lang, 'confirmed') : t(lang, 'drafting')}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2" data-testid={`judge-card-slots-${slot}`}>
                        {(slots.length > 0
                          ? slots
                          : Array.from({ length: p.assignedCount }, (_, idx) => ({
                              slotNumber: idx + 1,
                              assigned: true,
                              status: p.orderConfirmed ? 'locked' : 'assigned',
                            }))
                        ).map((s) => (
                          <div
                            key={s.slotNumber}
                            className={`aspect-[3/4] rounded-lg border flex flex-col items-center justify-center font-mono font-bold tabular-nums text-sm ${
                              p.orderConfirmed
                                ? 'bg-[#3d1021] border-[#f0cb72]/60 text-[#fde68a]'
                                : 'bg-[#14040a] border-[#d4a64a]/25 text-[#d4c0c7]'
                            }`}
                          >
                            <span>#{s.slotNumber}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: INDEPENDENT ROUNDS */}
      {tab === 'rounds' && (
        <div className="qg-surface rounded-2xl p-6">
          <h2 className="font-display text-xl font-bold text-[#f6e2a9] mb-4">
            {t(lang, 'tabRounds')} ({match.totalRounds})
          </h2>
          {match.status === 'preparation' ? (
            <p className="text-sm text-[#cbb8be]">{t(lang, 'waitingBothReady')}</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10 gap-2.5">
              {Array.from({ length: match.totalRounds }, (_, idx) => {
                const rNum = idx + 1;
                const opened = match.rounds.some((r) => r.roundNumber === rNum);
                const isCurrent = match.currentRound === rNum;
                return (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => onOpenRound(rNum)}
                    className={`rounded-xl py-3 px-2 border text-center font-mono font-bold tabular-nums text-sm transition-colors ${
                      isCurrent
                        ? 'qg-gold-button'
                        : opened
                          ? 'bg-[#3d1021] border-[#d4a64a]/60 text-[#faf5f0] hover:border-[#f0cb72]'
                          : 'bg-[#14040a] border-[#d4a64a]/20 text-[#a89098] hover:border-[#d4a64a]/50 hover:text-[#faf5f0]'
                    }`}
                  >
                    R{rNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: ABILITY REQUESTS */}
      {tab === 'abilities' && (
        <div className="flex flex-col gap-5">
          <div className="qg-surface rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-[#f3e8ff] mb-3">
              {t(lang, 'pendingRequests')} ({pendingAbilities.length})
            </h2>
            {pendingAbilities.length === 0 ? (
              <p className="text-sm text-[#a89098]">{t(lang, 'noPendingRequests')}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {pendingAbilities.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl bg-[#14040a] border border-[#c084fc]/45 p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-mono text-[#c084fc]">
                        R{req.roundNumber} · {req.playerName}
                      </div>
                      <div className="font-bold text-base text-[#faf5f0]">
                        {lang === 'ar' ? req.abilityNameAr : req.abilityNameEn} —{' '}
                        <span className="text-[#f0cb72]">
                          {lang === 'ar' ? req.cardNameAr : req.cardNameEn}
                        </span>
                      </div>
                      <p className="text-xs text-[#cbb8be] mt-1">
                        {lang === 'ar' ? req.abilityDescriptionAr : req.abilityDescriptionEn}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDecideAbility(req.id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0c4a38] border border-[#34d399]/60 text-[#d1fae5]"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t(lang, 'approve')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDecideAbility(req.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#6e1227] border border-[#fb7185]/60 text-[#ffe4e6]"
                      >
                        <X className="w-4 h-4" />
                        <span>{t(lang, 'reject')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="qg-surface rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-[#f6e2a9] mb-3">
              {t(lang, 'decidedRequests')} ({decidedAbilities.length})
            </h2>
            {decidedAbilities.length === 0 ? (
              <p className="text-sm text-[#a89098]">{t(lang, 'noAbilityRequests')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs sm:text-sm">
                  <thead className="text-[#cbb8be] border-b border-[#d4a64a]/20">
                    <tr>
                      <th className="py-2 px-2 text-start">Round</th>
                      <th className="py-2 px-2 text-start">Player</th>
                      <th className="py-2 px-2 text-start">{t(lang, 'ability')}</th>
                      <th className="py-2 px-2 text-start">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4a64a]/10">
                    {decidedAbilities.map((req) => (
                      <tr key={req.id}>
                        <td className="py-2.5 px-2 font-mono tabular-nums">R{req.roundNumber}</td>
                        <td className="py-2.5 px-2 font-medium">{req.playerName}</td>
                        <td className="py-2.5 px-2">
                          {lang === 'ar' ? req.abilityNameAr : req.abilityNameEn}
                        </td>
                        <td className={`py-2.5 px-2 font-semibold ${req.status === 'approved' ? 'text-[#34d399]' : 'text-[#fb7185]'}`}>
                          {req.status === 'approved' ? t(lang, 'abilityApproved') : t(lang, 'abilityRejected')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: MATCH HISTORY AUDIT LOG */}
      {tab === 'history' && (
        <div className="qg-surface rounded-2xl p-5">
          <h2 className="font-display text-lg font-bold text-[#f6e2a9] flex items-center gap-2 mb-4">
            <History className="w-4 h-4" />
            <span>{t(lang, 'tabHistory')}</span>
          </h2>
          {match.events.length === 0 ? (
            <p className="text-sm text-[#a89098]">{t(lang, 'auditLogEmpty')}</p>
          ) : (
            <div className="divide-y divide-[#d4a64a]/15">
              {[...match.events].reverse().map((ev) => (
                <div key={ev.id} className="py-3 flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <div className="text-[#faf5f0]">
                    {lang === 'ar' ? ev.summaryAr : ev.summaryEn}
                  </div>
                  <div className="text-[11px] font-mono text-[#a89098] tabular-nums whitespace-nowrap">
                    {ev.actorName} · {new Date(ev.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SETTINGS & PRIVATE LINKS */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {match.accessLinks && (
            <div className="qg-surface rounded-2xl p-5 flex flex-col gap-3">
              <h2 className="font-display text-lg font-bold text-[#f6e2a9]">
                {t(lang, 'privateLinksTitle')}
              </h2>
              <p className="text-xs text-[#cbb8be]">{t(lang, 'privateLinksNote')}</p>
              {[
                { key: 'judge', label: t(lang, 'judgeLogin'), path: match.accessLinks.judgePath },
                { key: 'p1', label: `${match.players.p1.name} (P1)`, path: match.accessLinks.p1Path },
                { key: 'p2', label: `${match.players.p2.name} (P2)`, path: match.accessLinks.p2Path },
              ].map((link) => (
                <div
                  key={link.key}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#14040a] border border-[#d4a64a]/25 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#faf5f0]">{link.label}</div>
                    <div className="text-[11px] font-mono text-[#a89098] truncate">{link.path}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(link.key, link.path)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/35 text-[#f3d27d] shrink-0"
                  >
                    {copied === link.key ? <Check className="w-3.5 h-3.5 text-[#34d399]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied === link.key ? t(lang, 'copied') : t(lang, 'copyLink')}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="qg-surface rounded-2xl p-5 flex flex-col gap-3">
            <h2 className="font-display text-lg font-bold text-[#f6e2a9] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>{t(lang, 'adminTitle')}</span>
            </h2>
            <p className="text-sm text-[#cbb8be]">
              {lang === 'ar'
                ? 'أضف بطاقات جديدة، ارفع صوراً مخصصة، عدّل الندرة والعناصر والقدرات والإعدادات الافتراضية.'
                : 'Add cards, upload custom artwork, configure anime series, rarities, abilities, and match defaults.'}
            </p>
            <div>
              <button
                type="button"
                onClick={onOpenAdminLibrary}
                className="px-4 py-2.5 rounded-xl text-xs font-bold qg-gold-button"
              >
                {t(lang, 'navAdmin')}
              </button>
            </div>
          </div>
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
