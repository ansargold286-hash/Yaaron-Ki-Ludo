import React from 'react';
import { COLOR_PALETTE, PlayerColor } from '../game/ludoConfig';

export type BattleFightBeat = 'INTRO' | 'CLASH_1' | 'CLASH_2' | 'FINISHER' | 'KNOCKBACK';

interface CaptureBattleOverlayProps {
  attackerColor: PlayerColor;
  defenderColor: PlayerColor;
  fightBeat: BattleFightBeat;
}

interface MechaFighterProps {
  color: PlayerColor;
  facing: 'right' | 'left';
  pose: 'ready' | 'dash' | 'leap' | 'charge' | 'hit' | 'knockback';
}

const MechaFighter: React.FC<MechaFighterProps> = ({ color, facing, pose }) => {
  const p = COLOR_PALETTE[color];
  const flipX = facing === 'left' ? -1 : 1;

  let tx = 0;
  let ty = 0;
  let rot = 0;
  let scale = 1;

  switch (pose) {
    case 'ready':
      tx = 0;
      ty = 0;
      rot = 0;
      break;
    case 'dash':
      tx = 22 * flipX;
      ty = -6;
      rot = 10 * flipX;
      scale = 1.05;
      break;
    case 'leap':
      tx = 18 * flipX;
      ty = -22;
      rot = -8 * flipX;
      scale = 1.07;
      break;
    case 'charge':
      tx = 14 * flipX;
      ty = -4;
      rot = 8 * flipX;
      scale = 1.08;
      break;
    case 'hit':
      tx = -10 * flipX;
      ty = -4;
      rot = -12 * flipX;
      break;
    case 'knockback':
      tx = -64 * flipX;
      ty = -26;
      rot = -38 * flipX;
      scale = 0.88;
      break;
  }

  const isHitFlash = pose === 'knockback';
  const armPunch = pose === 'dash' || pose === 'charge' || pose === 'leap';

  return (
    <g
      style={{
        transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${flipX * scale}, ${scale})`,
        transition: 'transform 170ms cubic-bezier(0.22, 1, 0.36, 1)',
        opacity: pose === 'knockback' ? 0.25 : 1,
      }}
    >
      {/* Ground energy aura */}
      <ellipse cx="0" cy="46" rx="28" ry="8" fill={p.glow} />
      <ellipse
        cx="0"
        cy="46"
        rx="20"
        ry="5"
        fill="none"
        stroke={p.light}
        strokeWidth="2"
        strokeOpacity="0.85"
      />

      {/* Back leg */}
      <path
        d="M -8 18 L -18 42 L -8 45 L 0 24 Z"
        fill={p.dark}
        stroke={p.deep}
        strokeWidth="1.5"
      />
      {/* Front leg */}
      <path
        d="M 6 18 L 16 42 L 24 42 L 14 16 Z"
        fill={p.main}
        stroke={p.deep}
        strokeWidth="1.5"
      />

      {/* Back arm */}
      <path
        d="M -12 -14 L -24 2 L -16 8 L -6 -6 Z"
        fill={p.dark}
        stroke={p.deep}
        strokeWidth="1.5"
      />

      {/* Armored torso */}
      <path
        d="M -15 -18 L 16 -18 L 12 18 L -12 18 Z"
        fill={isHitFlash ? '#FFFFFF' : p.main}
        stroke={p.deep}
        strokeWidth="1.8"
      />
      {/* Gold/white chest trim & glowing core */}
      <polygon
        points="-12,-14 13,-14 7,4 -7,4"
        fill={p.light}
        opacity="0.7"
      />
      <polygon
        points="0,-10 7,-3 0,4 -7,-3"
        fill="#FEF08A"
        stroke="#FFFFFF"
        strokeWidth="1.2"
      />

      {/* Shoulder pauldrons */}
      <path
        d="M -20 -20 Q -14 -28 -6 -18 L -14 -10 Z"
        fill={p.light}
        stroke={p.deep}
        strokeWidth="1.5"
      />
      <path
        d="M 6 -18 Q 16 -28 22 -18 L 14 -9 Z"
        fill={p.light}
        stroke={p.deep}
        strokeWidth="1.5"
      />

      {/* Helmet & glowing visor */}
      <path
        d="M -11 -36 L 11 -36 L 13 -22 L 0 -17 L -13 -22 Z"
        fill={isHitFlash ? '#FFFFFF' : p.main}
        stroke={p.deep}
        strokeWidth="1.6"
      />
      {/* Horn / Crest */}
      <polygon points="-11,-33 -17,-46 -6,-36" fill="#FACC15" />
      <polygon points="11,-33 17,-46 6,-36" fill="#FACC15" />
      {/* Visor */}
      <polygon points="-7,-29 9,-29 6,-23 -5,-23" fill="#0F172A" />
      <polygon points="-3,-27 8,-27 6,-24 -2,-24" fill="#E0F2FE" />

      {/* Front punching/guarding arm */}
      {armPunch ? (
        <g>
          <path
            d="M 10 -12 L 38 -10 L 38 -1 L 10 -2 Z"
            fill={p.light}
            stroke={p.deep}
            strokeWidth="1.6"
          />
          <circle cx="40" cy="-5" r="7" fill={p.main} stroke="#FFFFFF" strokeWidth="1.5" />
        </g>
      ) : (
        <g>
          <path
            d="M 10 -12 L 22 -2 L 16 6 L 6 -4 Z"
            fill={p.light}
            stroke={p.deep}
            strokeWidth="1.6"
          />
          <circle cx="20" cy="-2" r="5.5" fill={p.main} stroke="#FFFFFF" strokeWidth="1.2" />
        </g>
      )}
    </g>
  );
};

export const CaptureBattleOverlay: React.FC<CaptureBattleOverlayProps> = ({
  attackerColor,
  defenderColor,
  fightBeat,
}) => {
  const atk = COLOR_PALETTE[attackerColor];
  const def = COLOR_PALETTE[defenderColor];

  const attackerPose: MechaFighterProps['pose'] =
    fightBeat === 'INTRO'
      ? 'ready'
      : fightBeat === 'CLASH_1'
        ? 'dash'
        : fightBeat === 'CLASH_2'
          ? 'leap'
          : fightBeat === 'FINISHER'
            ? 'charge'
            : 'dash';

  const defenderPose: MechaFighterProps['pose'] =
    fightBeat === 'INTRO'
      ? 'ready'
      : fightBeat === 'CLASH_1'
        ? 'hit'
        : fightBeat === 'CLASH_2'
          ? 'leap'
          : fightBeat === 'FINISHER'
            ? 'ready'
            : 'knockback';

  const isImpact = fightBeat === 'CLASH_1' || fightBeat === 'CLASH_2' || fightBeat === 'KNOCKBACK';

  return (
    <div
      className={[
        'pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible',
        isImpact ? 'animate-battle-shake' : '',
      ].join(' ')}
      aria-hidden="true"
    >
      <svg
        viewBox="-120 -95 240 190"
        className="h-[58%] w-[58%] overflow-visible drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <radialGradient id="clashFlash" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="35%" stopColor="#FEF08A" stopOpacity="0.9" />
            <stop offset="70%" stopColor={atk.light} stopOpacity="0.45" />
            <stop offset="100%" stopColor={atk.main} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Battle arena floor ring */}
        <ellipse
          cx="0"
          cy="44"
          rx="76"
          ry="18"
          fill="rgba(8, 18, 32, 0.45)"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />

        {/* Attacker (Left) */}
        <g transform="translate(-44, 0)">
          <MechaFighter color={attackerColor} facing="right" pose={attackerPose} />
        </g>

        {/* Defender (Right) */}
        <g transform="translate(44, 0)">
          <MechaFighter color={defenderColor} facing="left" pose={defenderPose} />
        </g>

        {/* Dynamic energy slash arcs during Clash 1 & Clash 2 */}
        {(fightBeat === 'CLASH_1' || fightBeat === 'CLASH_2') && (
          <g>
            <path
              d="M -28 -28 Q 10 -46 34 -4 Q 8 -26 -24 -10 Z"
              fill={atk.light}
              opacity="0.9"
            />
            <path
              d="M 28 18 Q -8 34 -30 -4 Q -4 14 24 4 Z"
              fill={def.light}
              opacity="0.85"
            />
          </g>
        )}

        {/* Finisher energy vortex on attacker fist */}
        {fightBeat === 'FINISHER' && (
          <g transform="translate(8, -6)">
            <g className="animate-battle-vortex">
              <circle r="24" fill="url(#clashFlash)" />
              <path
                d="M -20 0 A 20 20 0 0 1 16 -12 M 20 0 A 20 20 0 0 1 -16 12"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
          </g>
        )}

        {/* Impact burst & flying sparks */}
        {isImpact && (
          <g key={fightBeat} className="animate-battle-spark" style={{ transformOrigin: '0px -8px' }}>
            <circle cx="0" cy="-8" r="32" fill="url(#clashFlash)" />
            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const x1 = Math.cos(rad) * 10;
              const y1 = -8 + Math.sin(rad) * 10;
              const x2 = Math.cos(rad) * 44;
              const y2 = -8 + Math.sin(rad) * 44;
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={deg % 72 === 0 ? '#FFFFFF' : '#FACC15'}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
};
