import React from 'react';
import {
  BoardRotationDeg,
  COLOR_PALETTE,
  HOME_STRETCH_TRACKS,
  PlayerColor,
  rotateBoardPoint,
  TokenStyle,
  YARD_SLOTS,
} from '../game/ludoConfig';
import { getTokenVisualLayout, TokenState } from '../game/ludoEngine';
import { HouseEmojiEntry, HouseYardEmoji } from './HouseYardEmoji';

interface LudoBoardProps {
  tokens: TokenState[];
  validTokenIds: string[];
  activePlayer: PlayerColor;
  isHumanTurn: boolean;
  onTokenClick: (tokenId: string) => void;
  activePlayers?: PlayerColor[];
  isPartnerMode?: boolean;
  tokenStyle?: TokenStyle;
  boardRotationDeg?: BoardRotationDeg;
  cameraTransform?: string;
  hiddenTokenIds?: string[];
  retreatingTokenIds?: string[];
  retreatStepMs?: number;
  houseEmojis?: Partial<Record<PlayerColor, HouseEmojiEntry>>;
  blockedColors?: PlayerColor[];
  breakingBlockColors?: PlayerColor[];
  pendingChooser?: { tokenId: string; options: number[] } | null;
  onPickChooserRoll?: (tokenId: string, rollValue: number) => void;
  onDismissChooser?: () => void;
}

const YARD_PLAYER_META: Record<PlayerColor, { playerNum: number; team: 'A' | 'B' }> = {
  red: { playerNum: 1, team: 'A' },
  blue: { playerNum: 2, team: 'B' },
  green: { playerNum: 3, team: 'A' },
  yellow: { playerNum: 4, team: 'B' },
};

const STAR_POINTS = (cx: number, cy: number, outerR: number, innerR: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(3)},${(cy + Math.sin(angle) * r).toFixed(3)}`);
  }
  return pts.join(' ');
};

const COLORED_START_STARS: Array<{ row: number; col: number; color: PlayerColor }> = [
  { row: 6, col: 1, color: 'blue' },
  { row: 1, col: 8, color: 'green' },
  { row: 8, col: 13, color: 'yellow' },
  { row: 13, col: 6, color: 'red' },
];

const GREY_SAFE_STARS: Array<{ row: number; col: number }> = [
  { row: 2, col: 6 },
  { row: 6, col: 12 },
  { row: 12, col: 8 },
  { row: 8, col: 2 },
];

const YARDS: Array<{
  color: PlayerColor;
  x: number;
  y: number;
  innerX: number;
  innerY: number;
}> = [
  { color: 'blue', x: 0, y: 0, innerX: 0.9, innerY: 0.9 },
  { color: 'green', x: 9, y: 0, innerX: 9.9, innerY: 0.9 },
  { color: 'red', x: 0, y: 9, innerX: 0.9, innerY: 9.9 },
  { color: 'yellow', x: 9, y: 9, innerX: 9.9, innerY: 9.9 },
];

const HOME_BLOCK_GATES: Record<
  PlayerColor,
  { cx: number; cy: number; angle: number }
> = {
  red: { cx: 7.5, cy: 13.5, angle: 0 },
  blue: { cx: 1.5, cy: 7.5, angle: 90 },
  green: { cx: 7.5, cy: 1.5, angle: 180 },
  yellow: { cx: 13.5, cy: 7.5, angle: -90 },
};

export const LudoBoard: React.FC<LudoBoardProps> = ({
  tokens,
  validTokenIds,
  activePlayer,
  isHumanTurn,
  onTokenClick,
  activePlayers,
  isPartnerMode = false,
  tokenStyle = 'CLASSIC',
  boardRotationDeg = 0,
  cameraTransform,
  hiddenTokenIds,
  retreatingTokenIds,
  retreatStepMs = 35,
  houseEmojis,
  blockedColors,
  breakingBlockColors,
  pendingChooser,
  onPickChooserRoll,
  onDismissChooser,
}) => {
  const validSet = new Set(validTokenIds);
  const hiddenSet = new Set(hiddenTokenIds ?? []);
  const retreatingSet = new Set(retreatingTokenIds ?? []);
  const blockedSet = new Set(blockedColors ?? []);
  const breakingSet = new Set(breakingBlockColors ?? []);
  const activePlayerSet = activePlayers ? new Set(activePlayers) : null;

  const chooserToken = pendingChooser
    ? tokens.find((t) => t.id === pendingChooser.tokenId)
    : undefined;
  const chooserRawLayout = chooserToken ? getTokenVisualLayout(chooserToken, tokens) : null;
  const chooserLayout = chooserRawLayout
    ? rotateBoardPoint(chooserRawLayout.x, chooserRawLayout.y, boardRotationDeg)
    : null;

  // Build list of all white track cells in the 4 arms (excluding colored home stretches and center)
  const trackCells: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      const inTopYard = r < 6 && (c < 6 || c > 8);
      const inBottomYard = r > 8 && (c < 6 || c > 8);
      const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
      if (inTopYard || inBottomYard || inCenter) continue;
      trackCells.push({ row: r, col: c });
    }
  }

  // Sort tokens so valid/active tokens render above stationary ones (and top-to-bottom for 3D pawns)
  const sortedTokens = [...tokens].sort((a, b) => {
    if (tokenStyle === 'PAWN_3D') {
      const laRaw = getTokenVisualLayout(a, tokens);
      const lbRaw = getTokenVisualLayout(b, tokens);
      const la = rotateBoardPoint(laRaw.x, laRaw.y, boardRotationDeg);
      const lb = rotateBoardPoint(lbRaw.x, lbRaw.y, boardRotationDeg);
      if (Math.abs(la.y - lb.y) > 0.05) return la.y - lb.y;
    }
    const aValid = validSet.has(a.id) ? 2 : a.color === activePlayer ? 1 : 0;
    const bValid = validSet.has(b.id) ? 2 : b.color === activePlayer ? 1 : 0;
    return aValid - bValid;
  });

  return (
    <div
      className="relative aspect-square w-full"
      style={{
        filter: 'drop-shadow(0 18px 34px rgba(5, 14, 24, 0.58))',
        transform: cameraTransform ?? 'perspective(950px) rotateX(0deg) scale(1) translate3d(0, 0, 0)',
        transformOrigin: '50% 50%',
        transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <svg
        viewBox="-0.68 -0.68 16.36 16.36"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label="Ludo game board"
        onClick={pendingChooser ? onDismissChooser : undefined}
      >
        <defs>
          {/* Pearl white outer frame gradient */}
          <linearGradient id="boardOuterFrame" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#F0F3F7" />
            <stop offset="100%" stopColor="#DCE2EA" />
          </linearGradient>

          {/* Subtle recessed shadow for white track */}
          <linearGradient id="yardWhiteBox" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F4F7FA" />
          </linearGradient>

          {/* Yard & Token Gradients for each color */}
          {(['red', 'green', 'blue', 'yellow'] as PlayerColor[]).map((color) => {
            const p = COLOR_PALETTE[color];
            return (
              <React.Fragment key={color}>
                <linearGradient id={`yard-${color}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={p.light} />
                  <stop offset="50%" stopColor={p.main} />
                  <stop offset="100%" stopColor={p.dark} />
                </linearGradient>
                <linearGradient id={`tile-${color}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={p.tileTop} />
                  <stop offset="100%" stopColor={p.tileBottom} />
                </linearGradient>
                <radialGradient id={`token-${color}`} cx="38%" cy="32%" r="68%">
                  <stop offset="0%" stopColor={p.light} />
                  <stop offset="65%" stopColor={p.main} />
                  <stop offset="100%" stopColor={p.dark} />
                </radialGradient>
                <linearGradient id={`pawn3d-body-${color}`} x1="0" y1="0" x2="1" y2="0.15">
                  <stop offset="0%" stopColor={p.light} />
                  <stop offset="32%" stopColor={p.main} />
                  <stop offset="76%" stopColor={p.dark} />
                  <stop offset="100%" stopColor={p.deep} />
                </linearGradient>
                <radialGradient id={`pawn3d-head-${color}`} cx="34%" cy="28%" r="72%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
                  <stop offset="18%" stopColor={p.light} />
                  <stop offset="62%" stopColor={p.main} />
                  <stop offset="100%" stopColor={p.deep} />
                </radialGradient>
                <filter id={`glow-${color}`} x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="0" stdDeviation="0.16" floodColor="#FFFFFF" floodOpacity="0.85" />
                </filter>
              </React.Fragment>
            );
          })}

          {/* Clip path for the 15x15 inner board */}
          <clipPath id="innerBoardClip">
            <rect x="0" y="0" width="15" height="15" rx="0.44" ry="0.44" />
          </clipPath>

          {/* Soft glow for yard white container */}
          <filter id="whiteBoxGlow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0.05" stdDeviation="0.18" floodColor="#FFFFFF" floodOpacity="0.6" />
          </filter>
        </defs>

        {/* Thick glossy pearl-white outer board frame */}
        <rect
          x="-0.68"
          y="-0.68"
          width="16.36"
          height="16.36"
          rx="1.15"
          ry="1.15"
          fill="url(#boardOuterFrame)"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="0.06"
        />
        {/* Inner frame recess rim */}
        <rect
          x="-0.09"
          y="-0.09"
          width="15.18"
          height="15.18"
          rx="0.52"
          ry="0.52"
          fill="#CFD7E0"
        />

        {/* Clipped 15x15 Board Grid */}
        <g clipPath="url(#innerBoardClip)">
          {/* Base white board surface */}
          <rect x="0" y="0" width="15" height="15" fill="#FFFFFF" />

          {/* Rotated Board Perspective Layer (places local player's yard at bottom-left) */}
          <g transform={boardRotationDeg ? `rotate(${boardRotationDeg} 7.5 7.5)` : undefined}>
          {/* 4 Colored Yards */}
          {YARDS.map((yard) => {
            return (
              <g key={yard.color}>
                <rect
                  x={yard.x}
                  y={yard.y}
                  width="6"
                  height="6"
                  fill={`url(#yard-${yard.color})`}
                />
                {/* Glowing white rounded inner yard box */}
                <rect
                  x={yard.innerX}
                  y={yard.innerY}
                  width="4.2"
                  height="4.2"
                  rx="0.92"
                  ry="0.92"
                  fill="url(#yardWhiteBox)"
                  filter="url(#whiteBoxGlow)"
                />
                {/* 4 subtle recessed circular token pads inside white box */}
                {YARD_SLOTS[yard.color].map((slot, idx) => (
                  <circle
                    key={idx}
                    cx={slot.col + 0.5}
                    cy={slot.row + 0.5}
                    r="0.57"
                    fill="#ECEFF4"
                    stroke="rgba(148,163,184,0.28)"
                    strokeWidth="0.04"
                  />
                ))}
              </g>
            );
          })}

          {/* All white path cells */}
          {trackCells.map(({ row, col }) => (
            <rect
              key={`cell-${row}-${col}`}
              x={col}
              y={row}
              width="1"
              height="1"
              fill="#FFFFFF"
              stroke="#CFD6DF"
              strokeWidth="0.036"
            />
          ))}

          {/* 4 Colored Start-Star Tiles (subtle colored glow/fill + white star) */}
          {COLORED_START_STARS.map(({ row, col, color }) => {
            const p = COLOR_PALETTE[color];
            return (
              <g key={`cstar-${row}-${col}`}>
                <rect
                  x={col + 0.04}
                  y={row + 0.04}
                  width="0.92"
                  height="0.92"
                  rx="0.1"
                  fill={`url(#tile-${color})`}
                  opacity="0.88"
                />
                <rect
                  x={col + 0.08}
                  y={row + 0.08}
                  width="0.84"
                  height="0.84"
                  rx="0.08"
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="0.03"
                />
                <polygon
                  points={STAR_POINTS(col + 0.5, row + 0.51, 0.41, 0.18)}
                  fill="#FFFFFF"
                  stroke={p.dark}
                  strokeOpacity="0.22"
                  strokeWidth="0.02"
                />
              </g>
            );
          })}

          {/* 4 Grey Safe-Star Tiles */}
          {GREY_SAFE_STARS.map(({ row, col }) => (
            <polygon
              key={`gstar-${row}-${col}`}
              points={STAR_POINTS(col + 0.5, row + 0.51, 0.38, 0.17)}
              fill="#92A0B1"
            />
          ))}

          {/* 4x5 Glossy 3D Colored Home-Stretch Tiles */}
          {(['yellow', 'blue', 'red', 'green'] as PlayerColor[]).map((color) =>
            HOME_STRETCH_TRACKS[color].map(({ row, col }, idx) => (
              <g key={`home-${color}-${idx}`}>
                {/* Colored tile body with crisp white margin */}
                <rect
                  x={col + 0.055}
                  y={row + 0.055}
                  width="0.89"
                  height="0.89"
                  rx="0.09"
                  fill={`url(#tile-${color})`}
                />
                {/* Glossy top highlight edge */}
                <rect
                  x={col + 0.09}
                  y={row + 0.09}
                  width="0.82"
                  height="0.4"
                  rx="0.06"
                  fill="rgba(255,255,255,0.2)"
                />
                {/* Crisp inner bevel rim */}
                <rect
                  x={col + 0.075}
                  y={row + 0.075}
                  width="0.85"
                  height="0.85"
                  rx="0.075"
                  fill="none"
                  stroke="rgba(255,255,255,0.34)"
                  strokeWidth="0.025"
                />
              </g>
            ))
          )}

          {/* Center 3x3 Home Triangles: Top Green, Right Yellow, Bottom Red, Left Blue */}
          <g>
            <polygon points="6,6 9,6 7.5,7.5" fill="url(#tile-green)" />
            <polygon points="9,6 9,9 7.5,7.5" fill="url(#tile-yellow)" />
            <polygon points="6,9 9,9 7.5,7.5" fill="url(#tile-red)" />
            <polygon points="6,6 6,9 7.5,7.5" fill="url(#tile-blue)" />

            {/* Crisp white diagonal dividers & outer border */}
            <line x1="6" y1="6" x2="9" y2="9" stroke="#FFFFFF" strokeWidth="0.065" />
            <line x1="9" y1="6" x2="6" y2="9" stroke="#FFFFFF" strokeWidth="0.065" />
            <rect
              x="6"
              y="6"
              width="3"
              height="3"
              fill="none"
              stroke="#CFD6DF"
              strokeWidth="0.04"
            />
          </g>

          {/* Outer border lines separating yards and arms crisply */}
          <line x1="6" y1="0" x2="6" y2="15" stroke="#CFD6DF" strokeWidth="0.04" />
          <line x1="9" y1="0" x2="9" y2="15" stroke="#CFD6DF" strokeWidth="0.04" />
          <line x1="0" y1="6" x2="15" y2="6" stroke="#CFD6DF" strokeWidth="0.04" />
          <line x1="0" y1="9" x2="15" y2="9" stroke="#CFD6DF" strokeWidth="0.04" />

          {/* Block Rule Home-Path Barriers (steel/gold gate + padlock until 1 opponent capture) */}
          {(['red', 'blue', 'green', 'yellow'] as PlayerColor[]).map((color) => {
            if (activePlayerSet && !activePlayerSet.has(color)) return null;
            const gate = HOME_BLOCK_GATES[color];
            const isBlocked = blockedSet.has(color);
            const isBreaking = breakingSet.has(color);
            if (!isBlocked && !isBreaking) return null;

            return (
              <g key={`block-gate-${color}`} transform={`translate(${gate.cx}, ${gate.cy})`} pointerEvents="none">
                {isBlocked && !isBreaking && (
                  <g>
                    {/* Caution gate bar across home entrance */}
                    <g transform={`rotate(${gate.angle})`}>
                      <rect
                        x="-0.46"
                        y="0.22"
                        width="0.92"
                        height="0.18"
                        rx="0.05"
                        fill="#0F172A"
                        stroke="#FACC15"
                        strokeWidth="0.045"
                      />
                      <line x1="-0.3" y1="0.23" x2="-0.16" y2="0.39" stroke="#FACC15" strokeWidth="0.065" />
                      <line x1="0.0" y1="0.23" x2="0.14" y2="0.39" stroke="#FACC15" strokeWidth="0.065" />
                      <line x1="0.3" y1="0.23" x2="0.42" y2="0.39" stroke="#FACC15" strokeWidth="0.065" />
                    </g>
                    {/* Crisp golden-red Padlock emblem */}
                    <circle cx="0" cy="-0.04" r="0.33" fill="#0F172A" fillOpacity="0.86" stroke="#FACC15" strokeWidth="0.05" />
                    <path
                      d="M -0.11 -0.06 V -0.15 A 0.11 0.11 0 0 1 0.11 -0.15 V -0.06"
                      fill="none"
                      stroke="#FEF08A"
                      strokeWidth="0.055"
                      strokeLinecap="round"
                    />
                    <rect x="-0.15" y="-0.06" width="0.3" height="0.22" rx="0.045" fill="#FACC15" stroke="#78350F" strokeWidth="0.025" />
                    <circle cx="0" cy="0.04" r="0.036" fill="#78350F" />
                  </g>
                )}

                {isBreaking && (
                  <g>
                    {/* Expanding golden shockwave ring */}
                    <circle
                      cx="0"
                      cy="0"
                      r="0.48"
                      fill="none"
                      stroke="#FEF08A"
                      strokeWidth="0.09"
                      className="animate-block-shockwave"
                      style={{ transformOrigin: '0px 0px' }}
                    />
                    {/* Shattering left gate fragment */}
                    <g className="animate-block-break-left" style={{ transformOrigin: '0px 0px' }}>
                      <rect x="-0.44" y="-0.08" width="0.38" height="0.16" rx="0.04" fill="#EF4444" stroke="#FEF08A" strokeWidth="0.04" />
                      <polygon points="-0.22,-0.25 -0.08,-0.12 -0.28,-0.02" fill="#FACC15" />
                    </g>
                    {/* Shattering right gate fragment */}
                    <g className="animate-block-break-right" style={{ transformOrigin: '0px 0px' }}>
                      <rect x="0.06" y="-0.08" width="0.38" height="0.16" rx="0.04" fill="#0F172A" stroke="#FEF08A" strokeWidth="0.04" />
                      <polygon points="0.24,-0.24 0.34,-0.04 0.12,-0.06" fill="#4ADE80" />
                    </g>
                    {/* Floating UNLOCKED badge */}
                    <g className="animate-block-unlock-badge" style={{ transformOrigin: '0px 0px' }}>
                      <rect x="-0.68" y="-0.2" width="1.36" height="0.38" rx="0.18" fill="#16A34A" stroke="#FEF08A" strokeWidth="0.04" />
                      <text
                        x="0"
                        y="-0.01"
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#FFFFFF"
                        fontSize="0.21"
                        fontWeight="900"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        OPEN!
                      </text>
                    </g>
                  </g>
                )}
              </g>
            );
          })}
          </g>

          {/* Upright Yard Labels above each visual yard */}
          {YARDS.map((yard) => {
            const meta = YARD_PLAYER_META[yard.color];
            const isParticipating = !activePlayerSet || activePlayerSet.has(yard.color);
            const labelText = isPartnerMode
              ? `Player ${meta.playerNum} · ${meta.team}`
              : `Player ${meta.playerNum}`;
            const center = rotateBoardPoint(yard.x + 3, yard.y + 3, boardRotationDeg);

            return (
              <text
                key={`label-${yard.color}`}
                x={center.x}
                y={center.y - 2.53}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FFFFFF"
                stroke="rgba(15, 23, 42, 0.58)"
                strokeWidth="0.095"
                paintOrder="stroke"
                fontSize="0.44"
                fontWeight="800"
                letterSpacing="0.015"
                opacity={isParticipating ? 1 : 0.42}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {labelText}
              </text>
            );
          })}

          {/* Active & Stationary Game Tokens */}
          {sortedTokens.map((token) => {
            const rawLayout = getTokenVisualLayout(token, tokens);
            const rotatedPos = rotateBoardPoint(rawLayout.x, rawLayout.y, boardRotationDeg);
            const layout = { ...rawLayout, x: rotatedPos.x, y: rotatedPos.y };
            const p = COLOR_PALETTE[token.color];
            const isPlayable = isHumanTurn && validSet.has(token.id);
            const isHidden = hiddenSet.has(token.id);
            const isRetreating = retreatingSet.has(token.id);

            return (
              <g
                key={token.id}
                onClick={
                  isPlayable
                    ? (e) => {
                        e.stopPropagation();
                        onTokenClick(token.id);
                      }
                    : undefined
                }
                role={isPlayable ? 'button' : undefined}
                tabIndex={isPlayable ? 0 : undefined}
                aria-label={isPlayable ? `Move ${token.color} piece` : undefined}
                onKeyDown={
                  isPlayable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          onTokenClick(token.id);
                        }
                      }
                    : undefined
                }
                style={{
                  transform: `translate(${layout.x}px, ${layout.y}px) scale(${layout.scale})`,
                  transition: isRetreating
                    ? `transform ${retreatStepMs}ms linear, opacity 120ms ease`
                    : 'transform 145ms cubic-bezier(0.22, 1, 0.36, 1), opacity 120ms ease',
                  opacity: isHidden ? 0 : 1,
                  cursor: isPlayable ? 'pointer' : 'default',
                  outline: 'none',
                }}
              >
                {/* Retreating knockback trail ring */}
                {isRetreating && (
                  <circle
                    cx="0"
                    cy="0"
                    r="0.72"
                    fill="none"
                    stroke={p.light}
                    strokeWidth="0.12"
                    strokeOpacity="0.85"
                  />
                )}

                {/* Playable selection halo */}
                {isPlayable &&
                  (tokenStyle === 'PAWN_3D' ? (
                    <ellipse
                      cx="0"
                      cy="0.22"
                      rx="0.52"
                      ry="0.21"
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth="0.1"
                      className="animate-token-pulse"
                      style={{ transformOrigin: '0px 0.22px' }}
                    />
                  ) : (
                    <circle
                      cx="0"
                      cy="0"
                      r="0.69"
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth="0.11"
                      className="animate-token-pulse"
                      style={{ transformOrigin: '0px 0px' }}
                    />
                  ))}

                {/* Invisible expanded hit area for comfortable touch clicking (>=44px equivalent) */}
                {isPlayable && <circle cx="0" cy="0" r="0.78" fill="transparent" />}

                {tokenStyle === 'PAWN_3D' ? (
                  <g>
                    {/* Soft floor shadow */}
                    <ellipse cx="0" cy="0.31" rx="0.41" ry="0.13" fill="rgba(8, 14, 24, 0.34)" />
                    {/* Lower stepped circular base rim */}
                    <ellipse cx="0" cy="0.265" rx="0.39" ry="0.12" fill={p.deep} />
                    {/* Upper base rim collar */}
                    <ellipse
                      cx="0"
                      cy="0.225"
                      rx="0.38"
                      ry="0.115"
                      fill={`url(#pawn3d-body-${token.color})`}
                      stroke={p.deep}
                      strokeWidth="0.02"
                    />
                    {/* Glossy flared conical skirt body matching attached 3D pawns */}
                    <path
                      d="M -0.105 -0.18 C -0.11 -0.02 -0.22 0.11 -0.345 0.215 Q 0 0.31 0.345 0.215 C 0.22 0.11 0.11 -0.02 0.105 -0.18 Z"
                      fill={`url(#pawn3d-body-${token.color})`}
                      stroke={p.deep}
                      strokeWidth="0.02"
                      strokeLinejoin="round"
                    />
                    {/* Vertical left studio highlight sheen */}
                    <path
                      d="M -0.065 -0.15 C -0.075 0.01 -0.15 0.12 -0.24 0.205 L -0.13 0.22 C -0.075 0.12 -0.035 0.01 -0.025 -0.15 Z"
                      fill="rgba(255,255,255,0.28)"
                    />
                    {/* Thin raised neck collar ring */}
                    <ellipse
                      cx="0"
                      cy="-0.19"
                      rx="0.13"
                      ry="0.048"
                      fill={`url(#pawn3d-body-${token.color})`}
                      stroke={p.deep}
                      strokeWidth="0.018"
                    />
                    <ellipse cx="-0.02" cy="-0.205" rx="0.07" ry="0.018" fill="rgba(255,255,255,0.45)" />
                    {/* Glossy spherical head */}
                    <circle
                      cx="0"
                      cy="-0.355"
                      r="0.185"
                      fill={`url(#pawn3d-head-${token.color})`}
                      stroke={p.deep}
                      strokeWidth="0.018"
                    />
                    {/* Specular head glint */}
                    <ellipse
                      cx="-0.058"
                      cy="-0.42"
                      rx="0.056"
                      ry="0.034"
                      transform="rotate(-28 -0.058 -0.42)"
                      fill="rgba(255,255,255,0.62)"
                    />
                  </g>
                ) : (
                  <>
                    {/* Soft drop shadow */}
                    <circle cx="0" cy="0.08" r="0.56" fill="rgba(10, 18, 30, 0.32)" />

                    {/* 3D dark base cylinder edge */}
                    <circle cx="0" cy="0.065" r="0.55" fill={p.deep} />

                    {/* Outer colored body */}
                    <circle cx="0" cy="0" r="0.54" fill={`url(#token-${token.color})`} />

                    {/* White outer ring */}
                    <circle cx="0" cy="-0.02" r="0.415" fill="#FFFFFF" />

                    {/* Middle colored ring */}
                    <circle cx="0" cy="-0.025" r="0.32" fill={p.main} />

                    {/* White inner ring */}
                    <circle cx="0" cy="-0.03" r="0.22" fill="#FFFFFF" />

                    {/* Dark/deep recessed center button */}
                    <circle cx="0" cy="-0.01" r="0.14" fill={p.deep} />
                    <circle cx="0" cy="-0.04" r="0.105" fill={p.dark} />

                    {/* Subtle top specular highlight */}
                    <ellipse
                      cx="-0.14"
                      cy="-0.22"
                      rx="0.12"
                      ry="0.06"
                      transform="rotate(-28 -0.14 -0.22)"
                      fill="rgba(255,255,255,0.45)"
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* In-house / In-yard Animated Emojis (Cry, Cool Sunglasses, Angry, Happy) */}
          {houseEmojis &&
            YARDS.map((yard) => {
              const emoji = houseEmojis[yard.color];
              if (!emoji) return null;
              const center = rotateBoardPoint(yard.x + 3, yard.y + 3, boardRotationDeg);
              return (
                <HouseYardEmoji
                  key={`emoji-${yard.color}-${emoji.id}`}
                  color={yard.color}
                  cx={center.x}
                  cy={center.y}
                  emoji={emoji}
                />
              );
            })}
        </g>
      </svg>

      {/* Compact inline mini roll-chooser directly on/at the clicked token */}
      {pendingChooser && chooserToken && chooserLayout && pendingChooser.options.length > 1 && (
        <div
          role="group"
          aria-label="Choose number to move token"
          onClick={(e) => e.stopPropagation()}
          className="absolute z-30 flex items-center gap-1 rounded-xl border-2 border-[#F7D348] bg-white/95 p-1 shadow-[0_10px_24px_rgba(8,16,28,0.52)]"
          style={{
            left: `${((chooserLayout.x + 0.68) / 16.36) * 100}%`,
            top: `${((chooserLayout.y + 0.68) / 16.36) * 100}%`,
            transform: (() => {
              const xShift =
                chooserLayout.x < 2.2 ? '-22%' : chooserLayout.x > 12.8 ? '-78%' : '-50%';
              const yShift =
                chooserLayout.y < 2.5 ? 'translateY(14px)' : 'translateY(calc(-100% - 14px))';
              return `translateX(${xShift}) ${yShift}`;
            })(),
          }}
        >
          {pendingChooser.options.map((rollOpt) => {
            const p = COLOR_PALETTE[chooserToken.color];
            return (
              <button
                key={rollOpt}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPickChooserRoll?.(pendingChooser.tokenId, rollOpt);
                }}
                aria-label={`Move ${rollOpt} steps`}
                className="flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-gradient-to-b from-white to-slate-100 px-2 text-sm font-extrabold text-slate-900 shadow-sm transition-transform duration-100 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                style={{
                  borderBottomColor: p.main,
                  borderBottomWidth: '2.5px',
                  fontFamily: 'var(--font-display)',
                }}
              >
                {rollOpt}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
