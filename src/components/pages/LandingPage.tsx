import React from 'react';
import { ArrowRight, Globe, ShieldCheck, Swords, User } from 'lucide-react';
import { t } from '../../shared/i18n';
import type { GameModeDef, GameModeId, Language } from '../../shared/types';
import { QG14Emblem } from '../ui/Logo';

const HERO_BG = '/src/assets/images/hero_arena_backdrop_1798637160787.jpg';
const SHOWCASE_ART = [
  '/src/assets/images/card_crimson_blade_1798637160808.jpg',
  '/src/assets/images/card_abyss_dragon_1798637162704.jpg',
  '/src/assets/images/card_cyan_mage_1798637161892.jpg',
];

export function LandingPage({
  lang,
  onToggleLang,
  modes,
  selectedMode,
  onSelectMode,
  cardCount,
  onStartMatch,
  onJudgeLogin,
  onPlayerAccess,
}: {
  lang: Language;
  onToggleLang: () => void;
  modes: GameModeDef[];
  selectedMode: GameModeId;
  onSelectMode: (mode: GameModeId) => void;
  cardCount: number;
  onStartMatch: () => void;
  onJudgeLogin: () => void;
  onPlayerAccess: (slot: 'p1' | 'p2') => void;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#16050b] text-[#faf5f0]">
      {/* Clean 3-zone top bar */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-5 sm:px-8 py-4 border-b border-[#d4a64a]/20 bg-[#14040a]/90">
        <div className="flex items-center gap-2.5 shrink-0">
          <QG14Emblem className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-wide text-[#f6e2a9] whitespace-nowrap">
            {t(lang, 'brand')}
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#d8c4cb]">
          <button
            type="button"
            onClick={onStartMatch}
            className="hover:text-[#f3d27d] transition-colors whitespace-nowrap"
          >
            {t(lang, 'navCreateMatch')}
          </button>
          <button
            type="button"
            onClick={() => onPlayerAccess('p1')}
            className="hover:text-[#67e8f9] transition-colors whitespace-nowrap"
          >
            {t(lang, 'player1Access')}
          </button>
          <button
            type="button"
            onClick={() => onPlayerAccess('p2')}
            className="hover:text-[#d8b4fe] transition-colors whitespace-nowrap"
          >
            {t(lang, 'player2Access')}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 hover:text-[#f3d27d] transition-colors whitespace-nowrap"
          >
            <Globe className="w-4 h-4" />
            <span>{t(lang, 'languageLabel')}</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t(lang, 'languageLabel')}
            className="md:hidden inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-[#2a0a16] border border-[#d4a64a]/30 text-[#faf5f0] whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t(lang, 'languageLabel')}</span>
          </button>
          <button
            type="button"
            onClick={onJudgeLogin}
            className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold qg-gold-button whitespace-nowrap"
          >
            {t(lang, 'judgeLogin')}
          </button>
        </div>
      </header>

      {/* Hero Stage */}
      <main className="relative flex-1 flex flex-col">
        <section className="relative overflow-hidden border-b border-[#d4a64a]/20">
          <img
            src={HERO_BG}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#14040a]/75 via-[#18050c]/65 to-[#16050b]" />

          <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-12 items-center">
            <div className="flex flex-col items-start text-start gap-6">
              <div className="text-xs font-medium text-[#f0cb72] tracking-wide">
                {cardCount > 0 ? `${cardCount} ${lang === 'ar' ? 'بطاقة أنمي مفعلة' : 'Anime Cards'}` : ''}
                {cardCount > 0 && <span className="mx-2 text-[#8f7680]">·</span>}
                <span>{lang === 'ar' ? 'تحكم يدوي كامل للحكم' : 'Live Judge Control'}</span>
                <span className="mx-2 text-[#8f7680]">·</span>
                <span>3:4</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight text-[#faf5f0] max-w-xl">
                {t(lang, 'brand')}
              </h1>

              <p className="text-base sm:text-lg text-[#e0ccd3] leading-relaxed max-w-xl">
                {t(lang, 'heroSubtitle')}
              </p>

              {/* Game Mode Selector */}
              <div className="w-full max-w-xl">
                <div className="text-xs font-semibold text-[#d9c4cb] mb-2">
                  {t(lang, 'selectMode')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {modes.map((mode) => {
                    const active = mode.id === selectedMode;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onSelectMode(mode.id)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-semibold text-start transition-colors border ${
                          active
                            ? 'bg-[#3d1021] border-[#f0cb72] text-[#fde68a]'
                            : 'bg-[#1d070f]/85 border-[#d4a64a]/20 text-[#cbb8be] hover:border-[#d4a64a]/50'
                        }`}
                      >
                        <div className="truncate">
                          {(lang === 'ar' ? mode.nameAr : mode.nameEn)
                            .split('(')[0]
                            .replace('Grand Championship', 'Championship')
                            .trim()}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-[#a89098] mt-0.5">
                          {mode.defaultRounds}R · {mode.defaultHp} HP
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartMatch}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold qg-gold-button whitespace-nowrap"
                >
                  <Swords className="w-4 h-4" />
                  <span>{t(lang, 'startMatch')}</span>
                  <ArrowRight className={`w-4 h-4 ${lang === 'ar' ? 'rotate-180' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={onJudgeLogin}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#2a0a16]/90 border border-[#d4a64a]/45 text-[#faf5f0] hover:border-[#f0cb72] whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 text-[#f0cb72]" />
                  <span>{t(lang, 'judgeLogin')}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPlayerAccess('p1')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#0e394a]/75 border border-[#22d3ee]/45 text-[#cffafe] hover:bg-[#134e63]/85 whitespace-nowrap"
                >
                  <User className="w-4 h-4 text-[#22d3ee]" />
                  <span>{t(lang, 'player1Access')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPlayerAccess('p2')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#381459]/75 border border-[#a855f7]/45 text-[#f3e8ff] hover:bg-[#4c1d78]/85 whitespace-nowrap"
                >
                  <User className="w-4 h-4 text-[#c084fc]" />
                  <span>{t(lang, 'player2Access')}</span>
                </button>
              </div>
            </div>

            {/* Right: 3:4 Card Fan Showcase using generated anime portraits */}
            <div className="flex items-center justify-center py-4 lg:py-0">
              <div className="relative w-full max-w-[380px] h-[300px] sm:h-[340px]">
                <div className="absolute left-0 top-8 w-[44%] aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#c084fc]/80 shadow-2xl -rotate-12 bg-[#1a060d]">
                  <img
                    src={SHOWCASE_ART[0]}
                    alt="Kaito Ashblade"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="absolute right-0 top-8 w-[44%] aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#22d3ee]/80 shadow-2xl rotate-12 bg-[#1a060d]">
                  <img
                    src={SHOWCASE_ART[2]}
                    alt="Lyra Frostveil"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[49%] aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#f0cb72] shadow-[0_24px_50px_-14px_rgba(0,0,0,0.95)] bg-[#1a060d] z-10">
                  <img
                    src={SHOWCASE_ART[1]}
                    alt="Obsidius Wyrm"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Match Workflow Overview */}
        <section className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-14">
          <h2 className="font-display text-2xl font-bold text-[#f6e2a9] mb-8">
            {t(lang, 'howItWorksTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="qg-surface rounded-2xl p-6">
              <h3 className="font-display text-lg font-bold text-[#faf5f0]">
                {t(lang, 'step1Title')}
              </h3>
              <p className="text-sm text-[#d4c0c7] mt-2 leading-relaxed">
                {t(lang, 'step1Body')}
              </p>
            </div>
            <div className="qg-surface rounded-2xl p-6">
              <h3 className="font-display text-lg font-bold text-[#faf5f0]">
                {t(lang, 'step2Title')}
              </h3>
              <p className="text-sm text-[#d4c0c7] mt-2 leading-relaxed">
                {t(lang, 'step2Body')}
              </p>
            </div>
            <div className="qg-surface rounded-2xl p-6">
              <h3 className="font-display text-lg font-bold text-[#faf5f0]">
                {t(lang, 'step3Title')}
              </h3>
              <p className="text-sm text-[#d4c0c7] mt-2 leading-relaxed">
                {t(lang, 'step3Body')}
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#d4a64a]/15 px-5 sm:px-8 py-6 text-xs text-[#9c848d] flex flex-wrap items-center justify-between gap-3">
        <span>QG14 Card Clash</span>
        <span>{t(lang, 'tagline')}</span>
        <a
          href="/api/download/qg14-card-clash.zip"
          download="qg14-card-clash.zip"
          className="text-[#f0cb72] hover:text-[#fde68a] font-medium underline underline-offset-4 whitespace-nowrap"
        >
          {lang === 'ar' ? 'تحميل ملف ZIP للمشروع' : 'Download Project ZIP'}
        </a>
      </footer>
    </div>
  );
}
