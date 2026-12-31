import React from 'react';
import {
  Droplets,
  Flame,
  Mountain,
  Moon,
  Sparkles,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import type { ElementId, Language, RarityId } from '../../shared/types';

export function QG14Emblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="qgGold" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#d4a64a" />
          <stop offset="100%" stopColor="#926318" />
        </linearGradient>
        <linearGradient id="qgWine" x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5e162e" />
          <stop offset="100%" stopColor="#1b050d" />
        </linearGradient>
      </defs>
      <path
        d="M24 3L41 11.5V26.5C41 35.5 33.8 41.8 24 45C14.2 41.8 7 35.5 7 26.5V11.5L24 3Z"
        fill="url(#qgWine)"
        stroke="url(#qgGold)"
        strokeWidth="2.2"
      />
      <rect
        x="15.5"
        y="13"
        width="13"
        height="19"
        rx="2"
        transform="rotate(-8 15.5 13)"
        fill="#2b0a16"
        stroke="url(#qgGold)"
        strokeWidth="1.4"
      />
      <rect
        x="20"
        y="14"
        width="13"
        height="19"
        rx="2"
        transform="rotate(9 20 14)"
        fill="#3d1021"
        stroke="url(#qgGold)"
        strokeWidth="1.6"
      />
      <path d="M26 18L28.5 23L26 28L23.5 23L26 18Z" fill="#f3d27d" />
    </svg>
  );
}

export const ELEMENT_META: Record<
  ElementId,
  { labelEn: string; labelAr: string; color: string; bg: string }
> = {
  flame: { labelEn: 'Flame', labelAr: 'نار', color: '#fb923c', bg: 'rgba(249,115,22,0.18)' },
  aqua: { labelEn: 'Aqua', labelAr: 'ماء', color: '#22d3ee', bg: 'rgba(34,211,238,0.18)' },
  volt: { labelEn: 'Volt', labelAr: 'برق', color: '#facc15', bg: 'rgba(250,204,21,0.18)' },
  shadow: { labelEn: 'Shadow', labelAr: 'ظل', color: '#c084fc', bg: 'rgba(168,85,247,0.2)' },
  solar: { labelEn: 'Solar', labelAr: 'شمس', color: '#fbbf24', bg: 'rgba(251,191,36,0.18)' },
  wind: { labelEn: 'Wind', labelAr: 'رياح', color: '#34d399', bg: 'rgba(52,211,153,0.18)' },
  earth: { labelEn: 'Earth', labelAr: 'أرض', color: '#f59e0b', bg: 'rgba(217,119,6,0.2)' },
  arcane: { labelEn: 'Arcane', labelAr: 'سحر', color: '#60a5fa', bg: 'rgba(96,165,250,0.2)' },
};

export const RARITY_META: Record<
  RarityId,
  { labelEn: string; labelAr: string; border: string; text: string; bg: string }
> = {
  common: {
    labelEn: 'Common',
    labelAr: 'عادية',
    border: '#7c6a71',
    text: '#d4c6cb',
    bg: '#3f3036',
  },
  uncommon: {
    labelEn: 'Uncommon',
    labelAr: 'غير شائعة',
    border: '#34d399',
    text: '#a7f3d0',
    bg: '#0d4736',
  },
  rare: {
    labelEn: 'Rare',
    labelAr: 'نادرة',
    border: '#22d3ee',
    text: '#cffafe',
    bg: '#0e485c',
  },
  epic: {
    labelEn: 'Epic',
    labelAr: 'ملحمية',
    border: '#c084fc',
    text: '#f3e8ff',
    bg: '#4b1c78',
  },
  legendary: {
    labelEn: 'Legendary',
    labelAr: 'أسطورية',
    border: '#f0cb72',
    text: '#fef3c7',
    bg: '#6d4b12',
  },
  mythic: {
    labelEn: 'Mythic',
    labelAr: 'خرافية',
    border: '#fb7185',
    text: '#ffe4e6',
    bg: '#78132d',
  },
};

export function ElementIcon({
  element,
  className = 'w-3.5 h-3.5',
}: {
  element: ElementId;
  className?: string;
}) {
  const color = ELEMENT_META[element]?.color ?? '#f0cb72';
  const props = { className, style: { color } };
  switch (element) {
    case 'flame':
      return <Flame {...props} />;
    case 'aqua':
      return <Droplets {...props} />;
    case 'volt':
      return <Zap {...props} />;
    case 'shadow':
      return <Moon {...props} />;
    case 'solar':
      return <Sun {...props} />;
    case 'wind':
      return <Wind {...props} />;
    case 'earth':
      return <Mountain {...props} />;
    case 'arcane':
    default:
      return <Sparkles {...props} />;
  }
}

export function getElementLabel(element: ElementId, lang: Language): string {
  return lang === 'ar' ? ELEMENT_META[element].labelAr : ELEMENT_META[element].labelEn;
}

export function getRarityLabel(rarity: RarityId, lang: Language): string {
  return lang === 'ar' ? RARITY_META[rarity].labelAr : RARITY_META[rarity].labelEn;
}
