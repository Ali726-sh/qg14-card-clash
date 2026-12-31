import React from 'react';
import { Shield, Swords } from 'lucide-react';
import type { CardDef, Language } from '../../shared/types';
import { CardArtwork } from './CardArtwork';
import { ElementIcon, getRarityLabel, RARITY_META } from './Logo';

interface AnimeCardProps {
  card: CardDef;
  lang: Language;
  position?: number;
  compact?: boolean;
  onInspect?: (card: CardDef) => void;
  className?: string;
  testId?: string;
}

/**
 * Mandatory 3:4 vertical trading card component.
 * Artwork preserves quality with object-cover object-top and bottom scrim so focal faces stay unobstructed.
 */
export function AnimeCard({
  card,
  lang,
  position,
  compact = false,
  onInspect,
  className = '',
  testId,
}: AnimeCardProps) {
  const rarity = RARITY_META[card.rarity] ?? RARITY_META.common;
  const charName = lang === 'ar' ? card.nameAr : card.nameEn;
  const animeTitle = card.anime
    ? lang === 'ar'
      ? card.anime.titleAr
      : card.anime.titleEn
    : '';
  const traitName = card.trait
    ? lang === 'ar'
      ? card.trait.nameAr
      : card.trait.nameEn
    : '';
  const abilityName = card.ability
    ? lang === 'ar'
      ? card.ability.nameAr
      : card.ability.nameEn
    : '';

  const Wrapper = onInspect ? 'button' : 'div';

  return (
    <Wrapper
      type={onInspect ? 'button' : undefined}
      onClick={onInspect ? () => onInspect(card) : undefined}
      data-testid={testId}
      className={`group relative w-full aspect-[3/4] rounded-xl overflow-hidden text-start select-none transition-transform duration-150 ${
        onInspect ? 'hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0cb72]' : ''
      } ${className}`}
      style={{
        border: `2px solid ${rarity.border}`,
        boxShadow: `0 14px 28px -18px rgba(0,0,0,0.92), inset 0 0 0 1px rgba(255,255,255,0.08)`,
        backgroundColor: '#1a060d',
      }}
    >
      {/* Full-bleed 3:4 character art */}
      <div className="absolute inset-0">
        <CardArtwork card={card} alt={charName} />
      </div>

      {/* Subtle top scrim for corner indicators */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/70 via-black/25 to-transparent" />

      {/* Top row: Rarity badge + Element icon (and optional position number) */}
      <div className="absolute top-1.5 inset-x-1.5 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 min-w-0">
          {position !== undefined && (
            <span className="px-1.5 py-0.5 rounded bg-[#14040a]/90 border border-[#f0cb72]/70 text-[#f3d27d] font-mono text-[10px] font-bold tabular-nums leading-none">
              #{position}
            </span>
          )}
          <span
            className="px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-semibold leading-none whitespace-nowrap truncate"
            style={{ backgroundColor: rarity.bg, color: rarity.text, border: `1px solid ${rarity.border}` }}
          >
            {getRarityLabel(card.rarity, lang)}
          </span>
        </div>

        <span
          className="w-6 h-6 rounded-full flex items-center justify-center bg-[#14040a]/85 border border-white/20 shrink-0"
          title={card.element}
        >
          <ElementIcon element={card.element} className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* Measured contrast scrim for bottom card info so artwork faces stay clear */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#100308] via-[#100308]/92 to-transparent" />

      {/* Bottom info block */}
      <div className={`absolute inset-x-0 bottom-0 ${compact ? 'p-2' : 'p-2.5 sm:p-3'} flex flex-col gap-1`}>
        <div className="min-w-0">
          <div className={`font-display font-bold text-[#faf5f0] leading-tight truncate ${compact ? 'text-[11px]' : 'text-xs sm:text-sm'}`}>
            {charName}
          </div>
          <div className={`text-[#d9c4cb] truncate ${compact ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'}`}>
            {animeTitle}
          </div>
        </div>

        {!compact && (traitName || abilityName) && (
          <div className="text-[10px] text-[#cbb5bd] leading-snug line-clamp-2 border-t border-[#d4a64a]/20 pt-1">
            {traitName && <span className="text-[#f0cb72] font-semibold">{traitName}</span>}
            {traitName && abilityName && <span className="mx-1 text-[#8f7680]">·</span>}
            {abilityName && <span>{abilityName}</span>}
          </div>
        )}

        {/* ATK / DEF bar */}
        <div className={`flex items-center justify-between gap-2 pt-1 ${compact ? 'border-t border-[#d4a64a]/20' : ''}`}>
          <div className="flex items-center gap-1 text-[#fca5a5] font-mono font-bold tabular-nums text-[10px] sm:text-xs">
            <Swords className="w-3 h-3 shrink-0" />
            <span>{card.attack}</span>
          </div>
          <div className="flex items-center gap-1 text-[#67e8f9] font-mono font-bold tabular-nums text-[10px] sm:text-xs">
            <Shield className="w-3 h-3 shrink-0" />
            <span>{card.defense}</span>
          </div>
        </div>
      </div>
    </Wrapper>
  );
}
