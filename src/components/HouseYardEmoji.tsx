import React from 'react';
import { COLOR_PALETTE, PlayerColor } from '../game/ludoConfig';

export type HouseEmojiType = 'CRY' | 'COOL' | 'ANGRY' | 'HAPPY';

export interface HouseEmojiEntry {
  type: HouseEmojiType;
  id: number;
}

interface HouseYardEmojiProps {
  color: PlayerColor;
  cx: number;
  cy: number;
  emoji: HouseEmojiEntry;
}

export const HouseYardEmoji: React.FC<HouseYardEmojiProps> = ({
  color,
  cx,
  cy,
  emoji,
}) => {
  const palette = COLOR_PALETTE[color];
  const isAngry = emoji.type === 'ANGRY';
  const isCry = emoji.type === 'CRY';
  const isCool = emoji.type === 'COOL';
  const isHappy = emoji.type === 'HAPPY';

  const motionClass = isAngry
    ? 'animate-emoji-angry'
    : isCool
      ? 'animate-emoji-cool'
      : isHappy
        ? 'animate-emoji-happy'
        : '';

  return (
    <g
      key={`${color}-${emoji.id}`}
      transform={`translate(${cx}, ${cy})`}
      className="pointer-events-none"
      aria-hidden="true"
    >
      <g className="animate-emoji-pop" style={{ transformOrigin: '0px 0px' }}>
        {/* Soft colored house badge aura */}
        <circle
          cx="0"
          cy="0"
          r="1.62"
          fill={isAngry ? 'rgba(220, 38, 38, 0.28)' : isCry ? 'rgba(56, 189, 248, 0.28)' : 'rgba(250, 204, 21, 0.34)'}
          stroke={palette.dark}
          strokeOpacity="0.22"
          strokeWidth="0.06"
        />

        {/* Drop shadow */}
        <circle cx="0" cy="0.12" r="1.28" fill="rgba(15, 23, 42, 0.38)" />

        <g className={motionClass} style={{ transformOrigin: '0px 0px' }}>
          {/* Base emoji head */}
          <circle
            cx="0"
            cy="0"
            r="1.26"
            fill={isAngry ? '#FB7185' : '#FACC15'}
            stroke={isAngry ? '#991B1B' : '#B45309'}
            strokeWidth="0.1"
          />
          {/* Angry fiery forehead gradient tint */}
          {isAngry && (
            <circle cx="0" cy="-0.2" r="1.12" fill="#EF4444" fillOpacity="0.72" />
          )}
          {/* Top glossy face highlight */}
          <ellipse
            cx="-0.32"
            cy="-0.56"
            rx="0.46"
            ry="0.2"
            transform="rotate(-18 -0.32 -0.56)"
            fill="rgba(255,255,255,0.42)"
          />

          {/* CRYING EMOJI FACE 😭 */}
          {isCry && (
            <g>
              {/* Sad angled brows */}
              <path
                d="M -0.68 -0.44 Q -0.45 -0.56 -0.22 -0.4"
                fill="none"
                stroke="#78350F"
                strokeWidth="0.11"
                strokeLinecap="round"
              />
              <path
                d="M 0.22 -0.4 Q 0.45 -0.56 0.68 -0.44"
                fill="none"
                stroke="#78350F"
                strokeWidth="0.11"
                strokeLinecap="round"
              />
              {/* Squeezed crying eyes */}
              <path
                d="M -0.64 -0.14 Q -0.42 -0.28 -0.2 -0.14"
                fill="none"
                stroke="#451A03"
                strokeWidth="0.13"
                strokeLinecap="round"
              />
              <path
                d="M 0.2 -0.14 Q 0.42 -0.28 0.64 -0.14"
                fill="none"
                stroke="#451A03"
                strokeWidth="0.13"
                strokeLinecap="round"
              />
              {/* Waterfall tears */}
              <rect
                x="-0.55"
                y="-0.08"
                width="0.24"
                height="0.88"
                rx="0.12"
                fill="#38BDF8"
                opacity="0.9"
              />
              <rect
                x="0.31"
                y="-0.08"
                width="0.24"
                height="0.88"
                rx="0.12"
                fill="#38BDF8"
                opacity="0.9"
              />
              {/* Animated falling teardrops */}
              <circle
                cx="-0.43"
                cy="0.65"
                r="0.14"
                fill="#7DD3FC"
                className="animate-emoji-tear"
              />
              <circle
                cx="0.43"
                cy="0.65"
                r="0.14"
                fill="#7DD3FC"
                className="animate-emoji-tear"
                style={{ animationDelay: '320ms' }}
              />
              {/* Open wailing mouth */}
              <ellipse cx="0" cy="0.46" rx="0.36" ry="0.28" fill="#7F1D1D" stroke="#451A03" strokeWidth="0.06" />
              <path d="M -0.24 0.34 Q 0 0.26 0.24 0.34" fill="#FFFFFF" />
            </g>
          )}

          {/* COOL SUNGLASSES EMOJI FACE 😎 */}
          {isCool && (
            <g>
              {/* Glossy black sunglasses frame & lenses */}
              <rect x="-0.96" y="-0.36" width="0.82" height="0.48" rx="0.14" fill="#0F172A" stroke="#020617" strokeWidth="0.06" />
              <rect x="0.14" y="-0.36" width="0.82" height="0.48" rx="0.14" fill="#0F172A" stroke="#020617" strokeWidth="0.06" />
              <rect x="-0.16" y="-0.26" width="0.32" height="0.12" rx="0.04" fill="#0F172A" />
              {/* Diagonal lens shine */}
              <line x1="-0.78" y1="-0.28" x2="-0.46" y2="0.04" stroke="#E2E8F0" strokeWidth="0.1" strokeLinecap="round" opacity="0.8" />
              <line x1="0.32" y1="-0.28" x2="0.64" y2="0.04" stroke="#E2E8F0" strokeWidth="0.1" strokeLinecap="round" opacity="0.8" />
              {/* Cool confident grin */}
              <path
                d="M -0.48 0.36 Q 0.05 0.72 0.56 0.26"
                fill="none"
                stroke="#451A03"
                strokeWidth="0.13"
                strokeLinecap="round"
              />
              {/* Golden swagger sparkles */}
              <polygon
                points="1.15,-1.05 1.24,-0.82 1.46,-0.73 1.24,-0.64 1.15,-0.41 1.06,-0.64 0.84,-0.73 1.06,-0.82"
                fill="#FEF08A"
                stroke="#B45309"
                strokeWidth="0.03"
              />
              <polygon
                points="-1.15,0.65 -1.09,0.8 -0.94,0.86 -1.09,0.92 -1.15,1.07 -1.21,0.92 -1.36,0.86 -1.21,0.8"
                fill="#FFFFFF"
              />
            </g>
          )}

          {/* ANGRY EMOJI FACE 😡 */}
          {isAngry && (
            <g>
              {/* Steep V-shaped angry eyebrows */}
              <line x1="-0.72" y1="-0.42" x2="-0.18" y2="-0.16" stroke="#450A0A" strokeWidth="0.15" strokeLinecap="round" />
              <line x1="0.72" y1="-0.42" x2="0.18" y2="-0.16" stroke="#450A0A" strokeWidth="0.15" strokeLinecap="round" />
              {/* Fierce glaring eyes */}
              <circle cx="-0.44" cy="-0.06" r="0.15" fill="#1E293B" />
              <circle cx="0.44" cy="-0.06" r="0.15" fill="#1E293B" />
              <circle cx="-0.4" cy="-0.1" r="0.05" fill="#FFFFFF" />
              <circle cx="0.48" cy="-0.1" r="0.05" fill="#FFFFFF" />
              {/* Scowling clenched mouth */}
              <path
                d="M -0.52 0.56 Q 0 0.2 0.52 0.56"
                fill="none"
                stroke="#450A0A"
                strokeWidth="0.15"
                strokeLinecap="round"
              />
              {/* Anger vein emblem at temple */}
              <g transform="translate(0.96, -0.92)" stroke="#FEF08A" strokeWidth="0.1" strokeLinecap="round">
                <path d="M -0.22 -0.06 Q -0.05 -0.04 -0.06 -0.22" fill="none" />
                <path d="M 0.22 -0.06 Q 0.05 -0.04 0.06 -0.22" fill="none" />
                <path d="M -0.22 0.08 Q -0.05 0.05 -0.06 0.22" fill="none" />
                <path d="M 0.22 0.08 Q 0.05 0.05 0.06 0.22" fill="none" />
              </g>
            </g>
          )}

          {/* HAPPY / GOOD POST-KNOCKOUT CELEBRATION EMOJI 😄🥳 */}
          {isHappy && (
            <g>
              {/* Joyful curved smiling eyes */}
              <path
                d="M -0.66 -0.14 Q -0.44 -0.42 -0.22 -0.14"
                fill="none"
                stroke="#451A03"
                strokeWidth="0.14"
                strokeLinecap="round"
              />
              <path
                d="M 0.22 -0.14 Q 0.44 -0.42 0.66 -0.14"
                fill="none"
                stroke="#451A03"
                strokeWidth="0.14"
                strokeLinecap="round"
              />
              {/* Rosy happy cheeks */}
              <circle cx="-0.74" cy="0.16" r="0.18" fill="#FB7185" fillOpacity="0.55" />
              <circle cx="0.74" cy="0.16" r="0.18" fill="#FB7185" fillOpacity="0.55" />
              {/* Wide cheerful open smile */}
              <path
                d="M -0.62 0.22 Q 0 0.88 0.62 0.22 Z"
                fill="#7F1D1D"
                stroke="#451A03"
                strokeWidth="0.08"
                strokeLinejoin="round"
              />
              <path d="M -0.48 0.25 L 0.48 0.25 Q 0 0.36 -0.48 0.25 Z" fill="#FFFFFF" />
              {/* Festive radiating stars/sparkles originating from house */}
              <polygon
                points="0,-1.68 0.1,-1.44 0.34,-1.35 0.1,-1.26 0,-1.02 -0.1,-1.26 -0.34,-1.35 -0.1,-1.44"
                fill="#FEF08A"
                stroke="#B45309"
                strokeWidth="0.03"
              />
              <circle cx="-1.35" cy="-0.85" r="0.14" fill="#4ADE80" />
              <circle cx="1.35" cy="-0.85" r="0.14" fill="#38BDF8" />
              <circle cx="-1.28" cy="0.9" r="0.12" fill="#F472B6" />
              <circle cx="1.28" cy="0.9" r="0.12" fill="#FEF08A" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};
