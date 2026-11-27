import React from 'react';
import { COLOR_PALETTE, PlayerColor } from '../game/ludoConfig';

interface HomeCelebrationOverlayProps {
  color: PlayerColor;
}

interface JhoomarDancerProps {
  color: PlayerColor;
  x: number;
  y: number;
  scale: number;
  phaseDelayMs: number;
  mirror?: boolean;
}

export const JhoomarDancer: React.FC<JhoomarDancerProps> = ({
  color,
  x,
  y,
  scale,
  phaseDelayMs,
  mirror = false,
}) => {
  const p = COLOR_PALETTE[color];

  return (
    <g transform={`translate(${x}, ${y}) scale(${mirror ? -scale : scale}, ${scale})`}>
      {/* Ground festive glow shadow */}
      <ellipse cx="0" cy="36" rx="18" ry="5.5" fill={p.glow} />

      <g
        className="animate-jhoomar-body"
        style={{
          transformOrigin: '0px 20px',
          animationDelay: `${phaseDelayMs}ms`,
        }}
      >
        {/* Flowing festive waist sash / dupatta tails */}
        <path
          d="M -9 4 Q -22 14 -18 28 L -11 26 Q -12 16 -5 8 Z"
          fill="#FACC15"
          stroke={p.deep}
          strokeWidth="1"
        />
        <path
          d="M 9 4 Q 21 15 16 29 L 10 26 Q 12 16 5 8 Z"
          fill="#FDE047"
          stroke={p.deep}
          strokeWidth="1"
        />

        {/* Bhangra/Jhoomar pleated dhoti / legs */}
        <path
          d="M -9 10 L -15 31 L -6 34 L -1 16 Z"
          fill="#F8FAFC"
          stroke={p.deep}
          strokeWidth="1.3"
        />
        <path
          d="M 9 10 L 16 28 L 7 33 L 1 16 Z"
          fill="#F8FAFC"
          stroke={p.deep}
          strokeWidth="1.3"
        />
        {/* Golden ankle bells / shoes */}
        <ellipse cx="-11" cy="34" rx="5" ry="2.6" fill="#F59E0B" />
        <ellipse cx="11" cy="33" rx="5" ry="2.6" fill="#F59E0B" />

        {/* Colorful embroidered Kurta torso */}
        <path
          d="M -11 -10 L 11 -10 L 13 12 L -13 12 Z"
          fill={p.main}
          stroke={p.deep}
          strokeWidth="1.4"
        />
        {/* Golden vest / waistcoat trim */}
        <path
          d="M -7 -10 L 7 -10 L 5 8 L -5 8 Z"
          fill={p.light}
          stroke="#FACC15"
          strokeWidth="1.2"
        />

        {/* Left raised Jhoomar arm (twirling hand!) */}
        <g
          className="animate-jhoomar-arm-left"
          style={{
            transformOrigin: '-10px -8px',
            animationDelay: `${phaseDelayMs}ms`,
          }}
        >
          <path
            d="M -10 -8 L -24 -20 L -20 -32"
            fill="none"
            stroke={p.main}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="-20" cy="-34" r="3.4" fill="#FBBF24" stroke={p.deep} strokeWidth="1" />
        </g>

        {/* Right raised Jhoomar arm (alternating twirl!) */}
        <g
          className="animate-jhoomar-arm-right"
          style={{
            transformOrigin: '10px -8px',
            animationDelay: `${phaseDelayMs}ms`,
          }}
        >
          <path
            d="M 10 -8 L 24 -18 L 22 -31"
            fill="none"
            stroke={p.light}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="-33" r="3.4" fill="#FBBF24" stroke={p.deep} strokeWidth="1" />
        </g>

        {/* Joyful human head & smiling face */}
        <circle cx="0" cy="-20" r="8.2" fill="#FCD5B5" stroke={p.deep} strokeWidth="1.2" />
        {/* Eyes & happy smile */}
        <circle cx="-2.8" cy="-20.5" r="1.1" fill="#1E293B" />
        <circle cx="2.8" cy="-20.5" r="1.1" fill="#1E293B" />
        <path
          d="M -3 -16.8 Q 0 -14 3 -16.8"
          fill="none"
          stroke="#9A3412"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Festive Turban / Pagri with Turra crest in player's color */}
        <path
          d="M -9.5 -23 Q 0 -35 9.5 -23 Q 6 -20 -6 -20 Z"
          fill={p.main}
          stroke="#FACC15"
          strokeWidth="1.3"
        />
        <path
          d="M 2 -30 Q 7 -41 13 -34 Q 7 -29 2 -27 Z"
          fill="#FACC15"
          stroke={p.deep}
          strokeWidth="0.9"
        />
      </g>
    </g>
  );
};

const CONFETTI_PETALS = [
  { cx: -68, cy: -12, fill: '#FACC15', delay: 0 },
  { cx: -34, cy: -26, fill: '#FFFFFF', delay: 180 },
  { cx: 0, cy: -34, fill: '#F97316', delay: 90 },
  { cx: 36, cy: -24, fill: '#FACC15', delay: 260 },
  { cx: 66, cy: -10, fill: '#FFFFFF', delay: 140 },
  { cx: -52, cy: 12, fill: '#FDE047', delay: 320 },
  { cx: 54, cy: 14, fill: '#FDE047', delay: 210 },
];

export const HomeCelebrationOverlay: React.FC<HomeCelebrationOverlayProps> = ({ color }) => {
  const p = COLOR_PALETTE[color];

  return (
    <div
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
      aria-hidden="true"
    >
      <svg
        viewBox="-120 -95 240 190"
        className="h-[62%] w-[62%] overflow-visible drop-shadow-[0_14px_26px_rgba(0,0,0,0.6)]"
      >
        {/* Luminous center celebration stage ring */}
        <ellipse
          cx="0"
          cy="36"
          rx="86"
          ry="24"
          fill="rgba(10, 20, 36, 0.52)"
          stroke="#FACC15"
          strokeWidth="2.2"
          strokeOpacity="0.9"
        />
        <ellipse
          cx="0"
          cy="36"
          rx="66"
          ry="16"
          fill={p.glow}
        />

        {/* Floating golden confetti / marigold sparks */}
        {CONFETTI_PETALS.map((petal, idx) => (
          <circle
            key={idx}
            cx={petal.cx}
            cy={petal.cy}
            r="3.2"
            fill={petal.fill}
            className="animate-jhoomar-confetti"
            style={{ animationDelay: `${petal.delay}ms` }}
          />
        ))}

        {/* All 4 tokens of the celebrating color dancing Jhoomar together! */}
        <JhoomarDancer color={color} x={-56} y={4} scale={0.78} phaseDelayMs={0} />
        <JhoomarDancer color={color} x={-19} y={-8} scale={0.9} phaseDelayMs={130} mirror />
        <JhoomarDancer color={color} x={20} y={-8} scale={0.9} phaseDelayMs={65} />
        <JhoomarDancer color={color} x={56} y={4} scale={0.78} phaseDelayMs={195} mirror />
      </svg>
    </div>
  );
};
