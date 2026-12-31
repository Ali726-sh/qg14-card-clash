import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Minus, Plus } from 'lucide-react';
import { t } from '../../shared/i18n';
import type { Language, MatchView, PlayerSlot } from '../../shared/types';

export function HealthManagerPage({
  lang,
  match,
  isJudge,
  onAdjustHp,
  onBackDashboard,
  onOpenCurrentRound,
}: {
  lang: Language;
  match: MatchView;
  isJudge: boolean;
  onAdjustHp: (slot: PlayerSlot, delta?: number, exactValue?: number) => Promise<void>;
  onBackDashboard: () => void;
  onOpenCurrentRound: () => void;
}) {
  const [step, setStep] = useState(1);
  const [savedFlag, setSavedFlag] = useState<string | null>(null);
  const [exactInput, setExactInput] = useState<{ p1: string; p2: string }>({
    p1: String(match.players.p1.hp),
    p2: String(match.players.p2.hp),
  });
  const [busySlot, setBusySlot] = useState<PlayerSlot | null>(null);

  const runAdjust = async (slot: PlayerSlot, delta?: number, exactValue?: number) => {
    setBusySlot(slot);
    try {
      await onAdjustHp(slot, delta, exactValue);
      setSavedFlag(slot);
      window.setTimeout(() => setSavedFlag(null), 1600);
    } finally {
      setBusySlot(null);
    }
  };

  const renderPanel = (slot: PlayerSlot) => {
    const p = match.players[slot];
    const ratio = p.maxHp > 0 ? Math.min(1, Math.max(0, p.hp / p.maxHp)) : 0;
    const isLow = p.hp <= 3;
    const isZero = p.hp === 0;
    const accentBorder = slot === 'p1' ? 'border-[#22d3ee]/45' : 'border-[#a855f7]/45';
    const pipTotal = Math.max(p.maxHp, p.hp, 10);

    return (
      <div
        key={slot}
        className={`qg-surface-elevated rounded-2xl p-6 sm:p-8 border ${accentBorder} flex flex-col gap-5`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#cbb8be]">
              {slot === 'p1' ? 'Player 1' : 'Player 2'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#faf5f0] mt-0.5">
              {p.name}
            </h2>
          </div>
          {savedFlag === slot && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34d399]">
              <CheckCircle2 className="w-4 h-4" />
              {t(lang, 'hpSavedNotice')}
            </span>
          )}
        </div>

        {/* Big Numeric HP Display */}
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#14040a] border border-[#d4a64a]/25 px-5 py-5">
          <div className="flex items-center gap-3">
            <Heart
              className={`w-8 h-8 ${isZero ? 'text-[#7c6a71]' : isLow ? 'text-[#fb7185]' : 'text-[#ef4444]'}`}
              fill={isZero ? 'none' : 'currentColor'}
            />
            <span
              data-testid={`hp-value-${slot}`}
              className={`font-mono text-5xl sm:text-6xl font-bold tabular-nums leading-none ${
                isZero ? 'text-[#a89098]' : isLow ? 'text-[#fda4af]' : 'text-[#faf5f0]'
              }`}
            >
              {p.hp}
            </span>
          </div>
          <div className="text-end">
            <div className="text-xs text-[#a89098] font-mono tabular-nums">/ {p.maxHp} HP</div>
            <div className={`text-xs font-semibold mt-1 ${isZero ? 'text-[#fda4af]' : isLow ? 'text-[#fbbf24]' : 'text-[#34d399]'}`}>
              {isZero ? 'ZERO HP' : isLow ? 'CRITICAL' : 'ACTIVE'}
            </div>
          </div>
        </div>

        {/* Visual HP Bar & Discrete Pips */}
        <div className="flex flex-col gap-2">
          <div className="w-full h-3 rounded-full bg-[#14040a] overflow-hidden border border-white/10">
            <div
              className="h-full transition-all duration-200"
              style={{
                width: `${ratio * 100}%`,
                background: isLow
                  ? 'linear-gradient(90deg, #9f1239 0%, #fb7185 100%)'
                  : 'linear-gradient(90deg, #b47f1c 0%, #f0cb72 100%)',
              }}
            />
          </div>
          {pipTotal <= 20 && (
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: pipTotal }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 flex-1 min-w-[14px] rounded-sm ${
                    idx < p.hp
                      ? isLow
                        ? 'bg-[#ef4444]'
                        : 'bg-[#d4a64a]'
                      : 'bg-[#2a0a16] border border-white/10'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {isZero && (
          <div className="rounded-xl bg-[#be123c]/18 border border-[#fb7185]/45 px-3.5 py-2.5 text-xs text-[#fecdd3]">
            {t(lang, 'hpZeroNotice')}
          </div>
        )}

        {/* Judge Manual Controls */}
        {isJudge && match.status !== 'completed' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busySlot === slot}
                data-testid={`hp-dec-${slot}`}
                onClick={() => runAdjust(slot, -step)}
                className="inline-flex items-center justify-center gap-2 py-4 rounded-xl text-base font-bold bg-[#6e1227] hover:bg-[#931835] border border-[#fb7185]/50 text-[#ffe4e6] disabled:opacity-60"
              >
                <Minus className="w-5 h-5" />
                <span className="font-mono tabular-nums">{step}</span>
              </button>
              <button
                type="button"
                disabled={busySlot === slot}
                data-testid={`hp-inc-${slot}`}
                onClick={() => runAdjust(slot, step)}
                className="inline-flex items-center justify-center gap-2 py-4 rounded-xl text-base font-bold bg-[#0c4a38] hover:bg-[#0f634a] border border-[#34d399]/50 text-[#d1fae5] disabled:opacity-60"
              >
                <Plus className="w-5 h-5" />
                <span className="font-mono tabular-nums">{step}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#d4a64a]/18">
              <input
                type="number"
                min={0}
                max={99}
                aria-label={`${p.name} ${t(lang, 'setHp')}`}
                value={exactInput[slot]}
                onChange={(e) => setExactInput((prev) => ({ ...prev, [slot]: e.target.value }))}
                className="w-24 rounded-lg bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2 text-sm font-mono tabular-nums text-[#faf5f0]"
              />
              <button
                type="button"
                disabled={busySlot === slot}
                onClick={() => {
                  const val = Number(exactInput[slot]);
                  if (Number.isFinite(val)) runAdjust(slot, undefined, val);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#2a0a16] border border-[#d4a64a]/40 text-[#f3d27d] hover:border-[#f0cb72]"
              >
                {t(lang, 'setHp')}
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 text-xs text-[#cbb8be] hover:text-[#f3d27d] mb-2"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${lang === 'ar' ? 'rotate-180' : ''}`} />
            <span>{t(lang, 'backToDashboard')}</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#faf5f0]">
            {t(lang, 'healthTitle')}
          </h1>
          <p className="text-sm text-[#cbb8be] mt-1">{t(lang, 'healthSubtitle')}</p>
        </div>

        {match.currentRound > 0 && (
          <button
            type="button"
            onClick={onOpenCurrentRound}
            className="px-4 py-2.5 rounded-xl text-sm font-bold qg-gold-button whitespace-nowrap"
          >
            {t(lang, 'openRoundPage')} {match.currentRound}
          </button>
        )}
      </div>

      {/* Configurable Adjustment Step */}
      {isJudge && (
        <div className="qg-surface rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#f0cb72]">{t(lang, 'stepAmount')}</span>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 5].map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setStep(amount)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold tabular-nums border ${
                  step === amount
                    ? 'bg-[#d4a64a] text-[#1a070d] border-[#fde68a]'
                    : 'bg-[#14040a] text-[#d4c0c7] border-[#d4a64a]/25 hover:border-[#d4a64a]/60'
                }`}
              >
                ±{amount}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dual Player HP Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderPanel('p1')}
        {renderPanel('p2')}
      </div>
    </div>
  );
}
