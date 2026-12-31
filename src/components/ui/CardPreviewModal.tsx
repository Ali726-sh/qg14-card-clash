import React, { useEffect } from 'react';
import { Shield, Swords, X } from 'lucide-react';
import { t } from '../../shared/i18n';
import type { CardDef, Language } from '../../shared/types';
import { CardArtwork } from './CardArtwork';
import { ElementIcon, getElementLabel, getRarityLabel, RARITY_META } from './Logo';

export function CardPreviewModal({
  card,
  lang,
  onClose,
}: {
  card: CardDef | null;
  lang: Language;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, onClose]);

  if (!card) return null;
  const rarity = RARITY_META[card.rarity] ?? RARITY_META.common;
  const charName = lang === 'ar' ? card.nameAr : card.nameEn;
  const animeTitle = card.anime ? (lang === 'ar' ? card.anime.titleAr : card.anime.titleEn) : '—';
  const traitName = card.trait ? (lang === 'ar' ? card.trait.nameAr : card.trait.nameEn) : '—';
  const traitDesc = card.trait ? (lang === 'ar' ? card.trait.descriptionAr : card.trait.descriptionEn) : '';
  const abilityName = card.ability ? (lang === 'ar' ? card.ability.nameAr : card.ability.nameEn) : '—';
  const abilityDesc = card.ability ? (lang === 'ar' ? card.ability.descriptionAr : card.ability.descriptionEn) : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label={charName}
      onClick={onClose}
    >
      <div
        className="qg-surface-elevated relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t(lang, 'close')}
          className="absolute top-4 end-4 w-9 h-9 rounded-lg flex items-center justify-center bg-[#2a0a16] border border-[#d4a64a]/30 text-[#faf5f0] hover:border-[#f0cb72]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr] gap-6 items-start">
          {/* Full uncropped 3:4 portrait */}
          <div
            className="w-full max-w-[240px] mx-auto aspect-[3/4] rounded-xl overflow-hidden"
            style={{ border: `2px solid ${rarity.border}` }}
          >
            <CardArtwork card={card} alt={charName} />
          </div>

          <div className="flex flex-col gap-4 pe-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#cbb8be] mb-1">
                <span className="font-mono text-[#f0cb72]">#{String(card.cardNumber).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: rarity.text }} className="font-semibold">
                  {getRarityLabel(card.rarity, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ElementIcon element={card.element} className="w-3.5 h-3.5" />
                  {getElementLabel(card.element, lang)}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#faf5f0]">
                {charName}
              </h2>
              <p className="text-sm text-[#cbb8be] mt-0.5">
                {t(lang, 'anime')}: <span className="text-[#faf5f0] font-medium">{animeTitle}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#1c060e] border border-[#ef4444]/35 px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-[#fca5a5] font-semibold inline-flex items-center gap-1.5">
                  <Swords className="w-4 h-4" />
                  {t(lang, 'attack')}
                </span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#faf5f0]">
                  {card.attack}
                </span>
              </div>
              <div className="rounded-xl bg-[#1c060e] border border-[#22d3ee]/35 px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-[#67e8f9] font-semibold inline-flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  {t(lang, 'defense')}
                </span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#faf5f0]">
                  {card.defense}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#240812] border border-[#d4a64a]/25 p-4">
              <div className="text-xs font-semibold text-[#f0cb72] mb-1">
                {t(lang, 'trait')} · {traitName}
              </div>
              <p className="text-sm text-[#e4d5da] leading-relaxed">{traitDesc}</p>
            </div>

            <div className="rounded-xl bg-[#240812] border border-[#a855f7]/35 p-4">
              <div className="text-xs font-semibold text-[#d8b4fe] mb-1">
                {t(lang, 'ability')} · {abilityName}
              </div>
              <p className="text-sm text-[#e4d5da] leading-relaxed">{abilityDesc}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
