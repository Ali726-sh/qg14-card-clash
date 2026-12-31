import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Plus, Swords } from 'lucide-react';
import { api } from '../../lib/api';
import { t } from '../../shared/i18n';
import type {
  GameModeDef,
  GameModeId,
  Language,
  MatchSummary,
  MatchView,
} from '../../shared/types';

export function MatchCreationPage({
  lang,
  token,
  modes,
  defaultMode,
  defaultHp,
  matches,
  onCreated,
  onOpenMatch,
  onOpenRoleView,
}: {
  lang: Language;
  token: string;
  modes: GameModeDef[];
  defaultMode: GameModeId;
  defaultHp: number;
  matches: MatchSummary[];
  onCreated: (match: MatchView) => void;
  onOpenMatch: (matchId: string) => void;
  onOpenRoleView: (matchId: string, role: 'p1' | 'p2') => void;
}) {
  const [title, setTitle] = useState(lang === 'ar' ? 'مباراة QG14 الرسمية' : 'QG14 Championship Clash');
  const [description, setDescription] = useState('');
  const [p1Name, setP1Name] = useState('');
  const [p2Name, setP2Name] = useState('');
  const [modeId, setModeId] = useState<GameModeId>(defaultMode);
  const selectedModeObj = modes.find((m) => m.id === modeId);
  const [totalRounds, setTotalRounds] = useState(selectedModeObj?.defaultRounds ?? 10);
  const [startingHp, setStartingHp] = useState(defaultHp || 10);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdMatch, setCreatedMatch] = useState<MatchView | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleModeChange = (nextMode: GameModeId) => {
    setModeId(nextMode);
    const m = modes.find((x) => x.id === nextMode);
    if (m) {
      setTotalRounds(m.defaultRounds);
      setStartingHp(m.defaultHp);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!p1Name.trim() || !p2Name.trim()) {
      setError(lang === 'ar' ? 'يرجى إدخال اسم اللاعب الأول والثاني.' : 'Enter both Player 1 and Player 2 names.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.createMatch(token, {
        title: title.trim() || 'QG14 Match',
        description: description.trim(),
        p1Name: p1Name.trim(),
        p2Name: p2Name.trim(),
        totalRounds,
        startingHp,
        modeId,
      });
      setCreatedMatch(res.match);
      onCreated(res.match);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create match.');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async (key: string, relPath: string) => {
    const full = `${window.location.origin}${relPath}`;
    await navigator.clipboard?.writeText(full).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
      <div className="qg-surface rounded-2xl p-6 sm:p-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#faf5f0]">
          {t(lang, 'createMatchTitle')}
        </h1>
        <p className="text-sm text-[#cbb8be] mt-1.5 mb-6">
          {t(lang, 'createMatchSubtitle')}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label htmlFor="match-title" className="block text-xs font-semibold text-[#f0cb72] mb-1.5">
              {t(lang, 'matchTitleLabel')}
            </label>
            <input
              id="match-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 px-3.5 py-2.5 text-sm text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p1-name" className="block text-xs font-semibold text-[#67e8f9] mb-1.5">
                {t(lang, 'player1NameLabel')}
              </label>
              <input
                id="p1-name"
                type="text"
                required
                placeholder="Akira"
                value={p1Name}
                onChange={(e) => setP1Name(e.target.value)}
                className="w-full rounded-xl bg-[#14040a] border border-[#22d3ee]/40 px-3.5 py-2.5 text-sm text-[#faf5f0] focus:border-[#22d3ee] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="p2-name" className="block text-xs font-semibold text-[#d8b4fe] mb-1.5">
                {t(lang, 'player2NameLabel')}
              </label>
              <input
                id="p2-name"
                type="text"
                required
                placeholder="Ren"
                value={p2Name}
                onChange={(e) => setP2Name(e.target.value)}
                className="w-full rounded-xl bg-[#14040a] border border-[#a855f7]/40 px-3.5 py-2.5 text-sm text-[#faf5f0] focus:border-[#c084fc] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="game-mode" className="block text-xs font-semibold text-[#f0cb72] mb-1.5">
                {t(lang, 'selectMode')}
              </label>
              <select
                id="game-mode"
                value={modeId}
                onChange={(e) => handleModeChange(e.target.value as GameModeId)}
                className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 px-3 py-2.5 text-sm text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
              >
                {modes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {lang === 'ar' ? m.nameAr : m.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rounds-count" className="block text-xs font-semibold text-[#f0cb72] mb-1.5">
                {t(lang, 'roundsLabel')}
              </label>
              <input
                id="rounds-count"
                type="number"
                min={1}
                max={30}
                value={totalRounds}
                onChange={(e) => setTotalRounds(Number(e.target.value) || 1)}
                className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="starting-hp" className="block text-xs font-semibold text-[#f0cb72] mb-1.5">
                {t(lang, 'startingHpLabel')}
              </label>
              <input
                id="starting-hp"
                type="number"
                min={1}
                max={99}
                value={startingHp}
                onChange={(e) => setStartingHp(Number(e.target.value) || 10)}
                className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="match-desc" className="block text-xs font-semibold text-[#f0cb72] mb-1.5">
              {t(lang, 'matchDescLabel')}
            </label>
            <textarea
              id="match-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl bg-[#14040a] border border-[#d4a64a]/30 px-3.5 py-2.5 text-sm text-[#faf5f0] focus:border-[#f0cb72] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-[#be123c]/20 border border-[#fb7185]/50 px-3.5 py-2.5 text-xs text-[#fecdd3]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold qg-gold-button disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{t(lang, 'createMatchBtn')}</span>
          </button>
        </form>

        {/* Generated Private Links Panel */}
        {createdMatch && createdMatch.accessLinks && (
          <div className="mt-8 pt-6 border-t border-[#d4a64a]/25">
            <h2 className="font-display text-lg font-bold text-[#f6e2a9]">
              {t(lang, 'privateLinksTitle')} · {createdMatch.code}
            </h2>
            <p className="text-xs text-[#cbb8be] mt-1 mb-4">{t(lang, 'privateLinksNote')}</p>

            <div className="flex flex-col gap-3">
              {[
                { key: 'judge', label: t(lang, 'judgeLogin'), path: createdMatch.accessLinks.judgePath, accent: 'border-[#f0cb72]/50 text-[#f3d27d]' },
                { key: 'p1', label: `${createdMatch.players.p1.name} (P1)`, path: createdMatch.accessLinks.p1Path, accent: 'border-[#22d3ee]/45 text-[#67e8f9]' },
                { key: 'p2', label: `${createdMatch.players.p2.name} (P2)`, path: createdMatch.accessLinks.p2Path, accent: 'border-[#a855f7]/45 text-[#d8b4fe]' },
              ].map((item) => (
                <div
                  key={item.key}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#14040a] border px-3.5 py-2.5 ${item.accent}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold">{item.label}</div>
                    <div className="text-[11px] font-mono text-[#a89098] truncate">{item.path}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyLink(item.key, item.path)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2a0a16] text-[#faf5f0] border border-[#d4a64a]/30 hover:border-[#f0cb72]"
                    >
                      {copiedKey === item.key ? <Check className="w-3.5 h-3.5 text-[#34d399]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === item.key ? t(lang, 'copied') : t(lang, 'copyLink')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenMatch(createdMatch.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold qg-gold-button"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>{t(lang, 'openDashboard')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRoleView(createdMatch.id, 'p1')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0e394a] text-[#cffafe] border border-[#22d3ee]/40"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t(lang, 'openAsP1')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRoleView(createdMatch.id, 'p2')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#381459] text-[#f3e8ff] border border-[#a855f7]/40"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t(lang, 'openAsP2')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing Matches List */}
      <aside className="qg-surface rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-[#f6e2a9] mb-4">
          {t(lang, 'recentMatches')}
        </h2>
        {matches.length === 0 ? (
          <p className="text-sm text-[#a89098]">{t(lang, 'noMatchesYet')}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {matches.map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-[#16050b] border border-[#d4a64a]/22 p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-[#f0cb72]">{m.code}</div>
                    <div className="font-semibold text-sm text-[#faf5f0] truncate">{m.title}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#d4c0c7] shrink-0">
                    {t(
                      lang,
                      m.status === 'active'
                        ? 'statusActive'
                        : m.status === 'paused'
                          ? 'statusPaused'
                          : m.status === 'completed'
                            ? 'statusCompleted'
                            : 'statusPreparation'
                    )}
                  </span>
                </div>
                <div className="text-xs text-[#cbb8be] flex items-center justify-between gap-2">
                  <span>
                    {m.p1Name} ({m.p1Hp}) vs {m.p2Name} ({m.p2Hp})
                  </span>
                  <span className="font-mono tabular-nums text-[#a89098]">
                    R{m.currentRound}/{m.totalRounds}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenMatch(m.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold qg-gold-button"
                  >
                    {t(lang, 'openDashboard')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRoleView(m.id, 'p1')}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#0e394a]/80 border border-[#22d3ee]/40 text-[#cffafe]"
                  >
                    P1
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRoleView(m.id, 'p2')}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#381459]/80 border border-[#a855f7]/40 text-[#f3e8ff]"
                  >
                    P2
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
