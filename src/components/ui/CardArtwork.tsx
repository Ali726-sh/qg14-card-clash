import React, { useState } from 'react';
import type { CardDef, ElementId } from '../../shared/types';
import { ELEMENT_META } from './Logo';

const ELEMENT_GRADIENTS: Record<ElementId, [string, string, string]> = {
  flame: ['#4f1017', '#26080f', '#9a3412'],
  aqua: ['#0d2e42', '#0b1021', '#0e7490'],
  volt: ['#3d2b07', '#1a0c0d', '#a16207'],
  shadow: ['#2a0c42', '#12051c', '#581c87'],
  solar: ['#4b2809', '#1c0a0d', '#b45309'],
  wind: ['#0c352d', '#091314', '#047857'],
  earth: ['#3c220a', '#1b0b09', '#92400e'],
  arcane: ['#172554', '#140822', '#1d4ed8'],
};

function EmblemArtSvg({ card }: { card: CardDef }) {
  const [c1, c2, accent] = ELEMENT_GRADIENTS[card.element] ?? ELEMENT_GRADIENTS.flame;
  const elColor = ELEMENT_META[card.element]?.color ?? '#f0cb72';
  const seed = card.artStyleSeed || card.cardNumber;
  const motif = seed % 5;

  return (
    <svg
      viewBox="0 0 300 400"
      className="w-full h-full block"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`bg-${card.id}`} cx="50%" cy="35%" r="72%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.65" />
          <stop offset="48%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </radialGradient>
        <linearGradient id={`sil-${card.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={elColor} stopOpacity="0.92" />
          <stop offset="55%" stopColor="#faf5f0" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#120309" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      <rect width="300" height="400" fill={`url(#bg-${card.id})`} />

      {/* Outer geometric frame lines */}
      <circle
        cx="150"
        cy="148"
        r={84 + (seed % 18)}
        fill="none"
        stroke={elColor}
        strokeOpacity="0.32"
        strokeWidth="1.5"
        strokeDasharray={motif % 2 === 0 ? '8 6' : 'none'}
      />
      <circle
        cx="150"
        cy="148"
        r="58"
        fill="none"
        stroke="#f0cb72"
        strokeOpacity="0.38"
        strokeWidth="1.2"
      />

      {/* Character crest silhouette variations */}
      {motif === 0 && (
        <g transform="translate(150 150)">
          <path d="M0 -84 L18 -18 L70 -10 L24 22 L0 90 L-24 22 L-70 -10 L-18 -18 Z" fill={`url(#sil-${card.id})`} opacity="0.85" />
          <path d="M0 -68 L10 0 L0 68 L-10 0 Z" fill="#17060d" opacity="0.55" />
        </g>
      )}
      {motif === 1 && (
        <g transform="translate(150 152)">
          <polygon points="0,-82 64,-24 44,64 -44,64 -64,-24" fill="none" stroke="#f0cb72" strokeOpacity="0.5" strokeWidth="2" />
          <path d="M-38 72 L-22 -24 L0 -68 L22 -24 L38 72 Z" fill={`url(#sil-${card.id})`} opacity="0.88" />
          <path d="M0 -42 L14 8 L0 48 L-14 8 Z" fill={elColor} opacity="0.7" />
        </g>
      )}
      {motif === 2 && (
        <g transform="translate(150 150)">
          <path d="M-70 -35 L0 -80 L70 -35 L50 50 L0 86 L-50 50 Z" fill={`url(#sil-${card.id})`} opacity="0.45" stroke={elColor} strokeOpacity="0.6" strokeWidth="1.5" />
          <path d="M-12 -86 L12 -86 L6 86 L-6 86 Z" fill="#f0cb72" opacity="0.72" />
          <path d="M-56 -20 L56 -20 L0 10 Z" fill={elColor} opacity="0.65" />
        </g>
      )}
      {motif === 3 && (
        <g transform="translate(150 152)">
          <path d="M-75 30 Q0 -96 75 30 Q0 8 -75 30 Z" fill={`url(#sil-${card.id})`} opacity="0.85" />
          <circle cx="0" cy="-16" r="24" fill="none" stroke="#fde68a" strokeWidth="2.5" opacity="0.75" />
          <circle cx="0" cy="-16" r="10" fill={elColor} opacity="0.85" />
        </g>
      )}
      {motif === 4 && (
        <g transform="translate(150 148)">
          <path d="M0 -90 L26 -30 L88 -42 L38 14 L56 80 L0 42 L-56 80 L-38 14 L-88 -42 L-26 -30 Z" fill={`url(#sil-${card.id})`} opacity="0.8" />
          <polygon points="0,-38 22,0 0,38 -22,0" fill="#18060d" stroke="#f0cb72" strokeWidth="1.5" opacity="0.85" />
        </g>
      )}

      {/* Subtle spark accents */}
      <circle cx={68 + ((seed * 23) % 164)} cy={62 + ((seed * 19) % 100)} r="2.2" fill="#fde68a" opacity="0.75" />
      <circle cx={54 + ((seed * 41) % 190)} cy={130 + ((seed * 31) % 90)} r="1.8" fill={elColor} opacity="0.85" />
      <circle cx={80 + ((seed * 17) % 140)} cy={45 + ((seed * 13) % 70)} r="1.5" fill="#faf5f0" opacity="0.6" />
    </svg>
  );
}

export function CardArtwork({
  card,
  alt,
  className = '',
}: {
  card: CardDef;
  alt: string;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (card.artworkUrl && !imgError) {
    return (
      <img
        src={card.artworkUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover object-top block ${className}`}
        draggable={false}
      />
    );
  }

  return <EmblemArtSvg card={card} />;
}
