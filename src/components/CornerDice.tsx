import React from 'react';
import { PlayerColor } from '../game/ludoConfig';

interface CornerDiceProps {
  color: PlayerColor;
  value: number;
  isActive: boolean;
  isHumanTurn: boolean;
  isRolling: boolean;
  canRoll: boolean;
  onRoll?: () => void;
}

// Exact pip positions matching attached reference dice & sixes sheet (1-6)
const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [33, 50],
    [67, 50],
  ],
  3: [
    [28, 72],
    [50, 50],
    [72, 28],
  ],
  4: [
    [30, 30],
    [70, 30],
    [30, 70],
    [70, 70],
  ],
  5: [
    [29, 29],
    [71, 29],
    [50, 50],
    [29, 71],
    [71, 71],
  ],
  // Two horizontal rows of 3 pips matching the attached 6-face artwork
  6: [
    [27, 34],
    [50, 34],
    [73, 34],
    [27, 66],
    [50, 66],
    [73, 66],
  ],
};

const Rolling3DCubeSvg: React.FC<{ frame: number }> = ({ frame }) => {
  // Cycle through the tilted 3D cube angles shown in the bottom row of the reference image
  const angles = [-14, 16, -24, 11, -8, 22];
  const rot = angles[Math.abs(frame) % angles.length];

  return (
    <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="rollCubeTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E1E6EC" />
        </linearGradient>
        <linearGradient id="rollCubeLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ECEFF3" />
          <stop offset="100%" stopColor="#CFD6DF" />
        </linearGradient>
        <linearGradient id="rollCubeRight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C8CFD8" />
          <stop offset="100%" stopColor="#A6B0BC" />
        </linearGradient>
      </defs>
      <g transform={`translate(50, 50) rotate(${rot}) scale(0.95)`}>
        {/* Top rounded cube face (horizontal 6 pips matching reference) */}
        <path
          d="M -31 -14 L 0 -33 L 31 -14 L 0 4 Z"
          fill="url(#rollCubeTop)"
          stroke="#CBD5E1"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Front-left cube face */}
        <path
          d="M -31 -14 L 0 4 L 0 36 L -31 18 Z"
          fill="url(#rollCubeLeft)"
          stroke="#B8C1CC"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Front-right shaded cube face */}
        <path
          d="M 0 4 L 31 -14 L 31 18 L 0 36 Z"
          fill="url(#rollCubeRight)"
          stroke="#9AA4B2"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Top face horizontal 6 pips */}
        {[
          [-13, -15],
          [-5, -20],
          [3, -25],
          [-3, -6],
          [5, -11],
          [13, -16],
        ].map(([px, py], i) => (
          <ellipse
            key={`t-${i}`}
            cx={px}
            cy={py}
            rx="2.6"
            ry="1.8"
            transform={`rotate(-28 ${px} ${py})`}
            fill="#14181D"
          />
        ))}

        {/* Left face 5 pips */}
        {[
          [-23, -2],
          [-8, 6],
          [-15.5, 11],
          [-23, 15],
          [-8, 23],
        ].map(([px, py], i) => (
          <ellipse
            key={`l-${i}`}
            cx={px}
            cy={py}
            rx="2.4"
            ry="3"
            transform={`rotate(-22 ${px} ${py})`}
            fill="#14181D"
          />
        ))}

        {/* Right face 3 pips */}
        {[
          [8, 22],
          [15.5, 11],
          [23, 0],
        ].map(([px, py], i) => (
          <ellipse
            key={`r-${i}`}
            cx={px}
            cy={py}
            rx="2.4"
            ry="3"
            transform={`rotate(22 ${px} ${py})`}
            fill="#1E242B"
          />
        ))}
      </g>
    </svg>
  );
};

export const CornerDice: React.FC<CornerDiceProps> = ({
  color,
  value,
  isActive,
  isHumanTurn,
  isRolling,
  canRoll,
  onRoll,
}) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const interactive = isActive && isHumanTurn && canRoll && !isRolling;

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={interactive ? onRoll : undefined}
      aria-label={`${color} dice showing ${value}${interactive ? ', click to roll' : ''}`}
      className={[
        'relative flex items-center justify-center rounded-[22%] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300',
        'w-[clamp(56px,11.5vw,84px)] h-[clamp(56px,11.5vw,84px)]',
        interactive ? 'cursor-pointer hover:scale-[1.05] active:scale-[0.95]' : 'cursor-default',
        isActive ? 'animate-active-dice' : '',
        isActive && isRolling ? 'animate-dice-tumble' : '',
      ].join(' ')}
      style={{
        background: isActive && isRolling
          ? 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.22) 0%, rgba(15,23,42,0.16) 100%)'
          : isActive
            ? 'linear-gradient(155deg, #F6F7F9 0%, #E3E7EC 58%, #C4CBD4 100%)'
            : 'linear-gradient(155deg, #E2E6EB 0%, #CDD3DB 60%, #B4BCC6 100%)',
        border: isActive ? '3.5px solid #F7D348' : '2.5px solid rgba(226, 232, 240, 0.72)',
        boxShadow: isActive
          ? undefined
          : '0 6px 14px rgba(8, 16, 28, 0.36), inset 0 2px 3px rgba(255, 255, 255, 0.65)',
        opacity: isActive ? 1 : 0.86,
      }}
    >
      {isActive && isRolling ? (
        <Rolling3DCubeSvg frame={value} />
      ) : (
        <>
          {/* Chamfered pearl-grey 3D inner face plateau matching attached dice artwork */}
          <div
            className="pointer-events-none absolute inset-[8%] rounded-[18%]"
            style={{
              background: isActive
                ? 'linear-gradient(148deg, #F7F8FA 0%, #EAEEF2 55%, #DCE1E8 100%)'
                : 'linear-gradient(148deg, #EAECEF 0%, #DCE0E6 60%, #CFD5DD 100%)',
              boxShadow:
                'inset 0 1.5px 2px rgba(255,255,255,0.92), inset 0 -2px 3px rgba(100,116,139,0.24), 0 1px 2px rgba(148,163,184,0.35)',
            }}
          />

          {/* Crisp recessed black circular pips */}
          <svg viewBox="0 0 100 100" className="relative z-10 h-full w-full">
            {pips.map(([cx, cy], idx) => {
              const r = 7.4;
              return (
                <g key={idx}>
                  {/* Subtle bottom bevel highlight */}
                  <circle
                    cx={cx}
                    cy={cy + 1.2}
                    r={r}
                    fill="rgba(255,255,255,0.68)"
                  />
                  {/* Main deep charcoal-black recessed pip */}
                  <circle cx={cx} cy={cy} r={r} fill="#181C21" />
                  {/* Inner cavity shading */}
                  <ellipse
                    cx={cx}
                    cy={cy - r * 0.22}
                    rx={r * 0.72}
                    ry={r * 0.44}
                    fill="#090B0E"
                  />
                </g>
              );
            })}
          </svg>
        </>
      )}
    </button>
  );
};
