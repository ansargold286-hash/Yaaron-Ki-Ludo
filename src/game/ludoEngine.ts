import {
  HOME_GOAL_ANCHOR,
  HOME_STRETCH_TRACKS,
  OUTER_TRACK,
  PlayerColor,
  SAFE_TRACK_INDICES,
  START_TRACK_INDEX,
  TURN_ORDER,
  YARD_SLOTS,
} from './ludoConfig';

export interface TokenState {
  id: string;
  color: PlayerColor;
  slotIndex: number; // 0..3
  /**
   * -1 = inside yard
   * 0..50 = outer 52-square track progress (51 steps total before home stretch)
   * 51..55 = 5 colored home stretch squares
   * 56 = reached center home triangle
   */
  progress: number;
}

export function createInitialTokens(activeColors: PlayerColor[] = TURN_ORDER): TokenState[] {
  const tokens: TokenState[] = [];
  for (const color of activeColors) {
    for (let slotIndex = 0; slotIndex < 4; slotIndex++) {
      tokens.push({
        id: `${color}-${slotIndex}`,
        color,
        slotIndex,
        progress: -1,
      });
    }
  }
  return tokens;
}

export function getOuterTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_TRACK_INDEX[color] + progress) % 52;
}

export function getMaxProgressForColor(
  color: PlayerColor,
  blockedColors?: ReadonlySet<PlayerColor> | readonly PlayerColor[]
): number {
  if (!blockedColors) return 56;
  const isBlocked = Array.isArray(blockedColors)
    ? blockedColors.includes(color)
    : (blockedColors as ReadonlySet<PlayerColor>).has(color);
  return isBlocked ? 50 : 56;
}

export function getValidMoveTokenIds(
  tokens: TokenState[],
  color: PlayerColor,
  diceValue: number,
  maxProgress = 56
): string[] {
  return tokens
    .filter((t) => t.color === color)
    .filter((t) => {
      if (t.progress === -1) return diceValue === 6;
      if (t.progress >= maxProgress) return false;
      return t.progress + diceValue <= maxProgress;
    })
    .map((t) => t.id);
}

export function getValidRollsForToken(
  token: TokenState,
  pendingRolls: number[],
  maxProgress = 56
): number[] {
  const seen = new Set<number>();
  const valid: number[] = [];
  for (const roll of pendingRolls) {
    if (seen.has(roll)) continue;
    const isLegal =
      token.progress === -1
        ? roll === 6
        : token.progress < maxProgress && token.progress + roll <= maxProgress;
    if (isLegal) {
      seen.add(roll);
      valid.push(roll);
    }
  }
  return valid;
}

export function getValidTokenIdsForRolls(
  tokens: TokenState[],
  color: PlayerColor,
  pendingRolls: number[],
  maxProgress = 56
): string[] {
  if (pendingRolls.length === 0) return [];
  return tokens
    .filter((t) => t.color === color && getValidRollsForToken(t, pendingRolls, maxProgress).length > 0)
    .map((t) => t.id);
}

export function getTokenGridCenter(token: TokenState): { x: number; y: number } {
  if (token.progress === -1) {
    const slot = YARD_SLOTS[token.color][token.slotIndex];
    return { x: slot.col + 0.5, y: slot.row + 0.5 };
  }
  if (token.progress >= 0 && token.progress <= 50) {
    const idx = getOuterTrackIndex(token.color, token.progress)!;
    const pt = OUTER_TRACK[idx];
    return { x: pt.col + 0.5, y: pt.row + 0.5 };
  }
  if (token.progress >= 51 && token.progress <= 55) {
    const pt = HOME_STRETCH_TRACKS[token.color][token.progress - 51];
    return { x: pt.col + 0.5, y: pt.row + 0.5 };
  }
  const goal = HOME_GOAL_ANCHOR[token.color];
  return { x: goal.col + 0.5, y: goal.row + 0.5 };
}

export function getCellKey(token: TokenState): string {
  if (token.progress === -1) return `yard-${token.color}-${token.slotIndex}`;
  if (token.progress === 56) return `goal-${token.color}`;
  const center = getTokenGridCenter(token);
  return `${center.x.toFixed(2)},${center.y.toFixed(2)}`;
}

export function getTokenVisualLayout(
  token: TokenState,
  allTokens: TokenState[]
): { x: number; y: number; scale: number } {
  const base = getTokenGridCenter(token);
  if (token.progress === -1) {
    return { x: base.x, y: base.y, scale: 1.03 };
  }

  const key = getCellKey(token);
  const siblings = allTokens.filter((t) => getCellKey(t) === key);
  const count = siblings.length;
  if (count <= 1) {
    return { x: base.x, y: base.y, scale: token.progress === 56 ? 0.64 : 0.845 };
  }

  const idx = siblings.findIndex((t) => t.id === token.id);
  const angle = (idx / count) * Math.PI * 2 - Math.PI / 4;
  const radius = token.progress === 56 ? 0.16 : count === 2 ? 0.17 : 0.21;
  const scale = token.progress === 56 ? 0.475 : count === 2 ? 0.66 : 0.556;

  return {
    x: base.x + Math.cos(angle) * radius,
    y: base.y + Math.sin(angle) * radius,
    scale,
  };
}

export interface MoveResolution {
  updatedTokens: TokenState[];
  capturedTokenIds: string[];
  reachedHome: boolean;
  releasedFromYard: boolean;
  bonusRoll: boolean;
}

export function getTeamPartner(color: PlayerColor): PlayerColor {
  switch (color) {
    case 'red':
      return 'green';
    case 'green':
      return 'red';
    case 'blue':
      return 'yellow';
    case 'yellow':
      return 'blue';
  }
}

export function areTeammates(
  a: PlayerColor,
  b: PlayerColor,
  isPartnerMode: boolean
): boolean {
  if (a === b) return true;
  if (!isPartnerMode) return false;
  return getTeamPartner(a) === b;
}

export function applyTokenMove(
  tokens: TokenState[],
  tokenId: string,
  diceValue: number,
  isPartnerMode = false
): MoveResolution {
  const moving = tokens.find((t) => t.id === tokenId);
  if (!moving) {
    return {
      updatedTokens: tokens,
      capturedTokenIds: [],
      reachedHome: false,
      releasedFromYard: false,
      bonusRoll: false,
    };
  }

  const releasedFromYard = moving.progress === -1;
  const nextProgress = releasedFromYard ? 0 : moving.progress + diceValue;
  const reachedHome = nextProgress === 56;
  const landedOuterIndex = getOuterTrackIndex(moving.color, nextProgress);

  const capturedTokenIds: string[] = [];

  if (landedOuterIndex !== null && !SAFE_TRACK_INDICES.has(landedOuterIndex)) {
    for (const candidate of tokens) {
      if (areTeammates(candidate.color, moving.color, isPartnerMode)) continue;
      const candIdx = getOuterTrackIndex(candidate.color, candidate.progress);
      if (candIdx === landedOuterIndex) {
        capturedTokenIds.push(candidate.id);
      }
    }
  }

  const updatedTokens = tokens.map((t) => {
    if (t.id === moving.id) {
      return { ...t, progress: nextProgress };
    }
    if (capturedTokenIds.includes(t.id)) {
      return { ...t, progress: -1 };
    }
    return t;
  });

  const bonusRoll = diceValue === 6 || capturedTokenIds.length > 0 || reachedHome;

  return {
    updatedTokens,
    capturedTokenIds,
    reachedHome,
    releasedFromYard,
    bonusRoll,
  };
}

export function hasPlayerWon(tokens: TokenState[], color: PlayerColor): boolean {
  const playerTokens = tokens.filter((t) => t.color === color);
  return playerTokens.length > 0 && playerTokens.every((t) => t.progress === 56);
}

export function hasTeamWon(
  tokens: TokenState[],
  color: PlayerColor,
  isPartnerMode: boolean
): boolean {
  if (!isPartnerMode) return hasPlayerWon(tokens, color);
  return hasPlayerWon(tokens, color) && hasPlayerWon(tokens, getTeamPartner(color));
}

function computeSquareThreat(
  tokens: TokenState[],
  color: PlayerColor,
  progress: number,
  isPartnerMode = false
): number {
  if (progress < 0 || progress >= 51) return 0;
  const trackIdx = getOuterTrackIndex(color, progress);
  if (trackIdx === null || SAFE_TRACK_INDICES.has(trackIdx)) return 0;

  let threat = 0;
  for (const opp of tokens) {
    if (areTeammates(opp.color, color, isPartnerMode)) continue;
    if (opp.progress < 0 || opp.progress > 50) continue;
    const oppIdx = getOuterTrackIndex(opp.color, opp.progress);
    if (oppIdx === null) continue;

    const forwardDist = (trackIdx - oppIdx + 52) % 52;
    if (forwardDist >= 1 && forwardDist <= 6 && opp.progress + forwardDist <= 50) {
      // High direct capture risk on next opponent roll (1..6)
      threat += 1.0;
    } else if (forwardDist >= 7 && forwardDist <= 11 && opp.progress + forwardDist <= 50) {
      // Secondary 6 + k combo risk
      threat += 0.25;
    }
  }

  return threat;
}

function evaluateSingleBotMove(
  tokens: TokenState[],
  token: TokenState,
  roll: number,
  isPartnerMode = false,
  isHomeBlocked = false
): number {
  const color = token.color;
  const nextProgress = token.progress === -1 ? 0 : token.progress + roll;
  const currentTrackIdx = getOuterTrackIndex(color, token.progress);
  const nextTrackIdx = getOuterTrackIndex(color, nextProgress);

  const threatBefore = computeSquareThreat(tokens, color, token.progress, isPartnerMode);
  const threatAfter = computeSquareThreat(tokens, color, nextProgress, isPartnerMode);

  let score = 0;

  // 1. Exact finish into home triangle
  if (nextProgress === 56) {
    score += 155;
  }

  // 2. Capture opponent(s) on non-safe outer tile (extra urgency when home path is blocked)
  let capturedTargets: TokenState[] = [];
  if (nextTrackIdx !== null && !SAFE_TRACK_INDICES.has(nextTrackIdx)) {
    capturedTargets = tokens.filter(
      (other) =>
        !areTeammates(other.color, color, isPartnerMode) &&
        getOuterTrackIndex(other.color, other.progress) === nextTrackIdx
    );
    if (capturedTargets.length > 0) {
      const victimValue = capturedTargets.reduce(
        (sum, v) => sum + 115 + Math.max(0, v.progress) * 1.35,
        0
      );
      score += victimValue + (isHomeBlocked ? 150 : 0);
    }
  }

  // 3. Smart yard release on 6 (higher urgency when few/no tokens are active)
  const myTokens = tokens.filter((t) => t.color === color);
  const activeCount = myTokens.filter((t) => t.progress >= 0 && t.progress < 56).length;
  if (token.progress === -1 && roll === 6) {
    score += activeCount === 0 ? 130 : activeCount === 1 ? 84 : 68;
  }

  // 4. Enter safe home stretch (completely immune to capture)
  if (token.progress <= 50 && nextProgress >= 51 && nextProgress < 56) {
    score += 78 + threatBefore * 28;
  }

  // 5. Land on safe star square (strong strategic shelter)
  if (nextTrackIdx !== null && SAFE_TRACK_INDICES.has(nextTrackIdx)) {
    score += 46 + threatBefore * 22;
  }

  // 6. Stack with own/partner token on safe or track spot (or avoid crowding unnecessarily)
  if (nextTrackIdx !== null) {
    const friendlyOnDest = tokens.some(
      (t) =>
        t.id !== token.id &&
        areTeammates(t.color, color, isPartnerMode) &&
        getOuterTrackIndex(t.color, t.progress) === nextTrackIdx
    );
    if (friendlyOnDest && SAFE_TRACK_INDICES.has(nextTrackIdx)) {
      score += 6;
    }
  }

  // 7. Threat avoidance & escaping endangered squares
  const progressAtRiskWeight = 18 + Math.max(0, token.progress) * 0.65;
  score += (threatBefore - threatAfter) * progressAtRiskWeight;
  if (threatAfter > 0 && capturedTargets.length === 0) {
    score -= threatAfter * (12 + nextProgress * 0.45);
  }

  // 8. Protect safe tokens: avoid leaving a safe star unless capturing, escaping clutter, or entering home
  if (currentTrackIdx !== null && SAFE_TRACK_INDICES.has(currentTrackIdx)) {
    if (capturedTargets.length === 0 && nextProgress < 51) {
      score -= threatAfter > 0 ? 34 : 16;
    }
  }

  // 9. Hunting / stalking bonus: position 1..6 steps behind an exposed opponent token
  if (nextTrackIdx !== null && capturedTargets.length === 0) {
    for (const opp of tokens) {
      if (areTeammates(opp.color, color, isPartnerMode)) continue;
      if (opp.progress < 4 || opp.progress > 50) continue;
      const oppIdx = getOuterTrackIndex(opp.color, opp.progress);
      if (oppIdx === null || SAFE_TRACK_INDICES.has(oppIdx)) continue;
      const huntDist = (oppIdx - nextTrackIdx + 52) % 52;
      if (huntDist >= 1 && huntDist <= 6 && opp.progress + huntDist <= 50) {
        score += 11 + opp.progress * 0.25;
      }
    }
  }

  // 10. Advance furthest viable pawn naturally, with slight preference for exact steps
  score += nextProgress * 0.55 + roll * 0.15;

  return score;
}

export function chooseBotTokenId(
  tokens: TokenState[],
  color: PlayerColor,
  diceValue: number,
  isPartnerMode = false
): string | null {
  const validIds = getValidMoveTokenIds(tokens, color, diceValue);
  if (validIds.length === 0) return null;
  if (validIds.length === 1) return validIds[0];

  let bestId = validIds[0];
  let bestScore = -Infinity;

  for (const id of validIds) {
    const token = tokens.find((t) => t.id === id)!;
    const score = evaluateSingleBotMove(tokens, token, diceValue, isPartnerMode);
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }

  return bestId;
}

export function chooseBotMove(
  tokens: TokenState[],
  color: PlayerColor,
  pendingRolls: number[],
  isPartnerMode = false,
  isHomeBlocked = false
): { tokenId: string; rollValue: number } | null {
  const maxProgress = isHomeBlocked ? 50 : 56;
  const playerTokens = tokens.filter((t) => t.color === color);
  let bestMove: { tokenId: string; rollValue: number } | null = null;
  let bestScore = -Infinity;

  for (const token of playerTokens) {
    const validRolls = getValidRollsForToken(token, pendingRolls, maxProgress);
    for (const roll of validRolls) {
      let score = evaluateSingleBotMove(tokens, token, roll, isPartnerMode, isHomeBlocked);

      // 2-ply lookahead across remaining pending rolls when holding multiple rolls (e.g. [6, 3])
      if (pendingRolls.length > 1) {
        const removeIdx = pendingRolls.indexOf(roll);
        const remainingRolls = pendingRolls.filter((_, idx) => idx !== removeIdx);
        const simResolution = applyTokenMove(tokens, token.id, roll, isPartnerMode);
        const followUpBlocked = isHomeBlocked && simResolution.capturedTokenIds.length === 0;
        const followUpMax = followUpBlocked ? 50 : 56;
        const followUpCandidates = simResolution.updatedTokens.filter((t) => t.color === color);

        let bestFollowUp = 0;
        for (const nextToken of followUpCandidates) {
          for (const nextRoll of getValidRollsForToken(nextToken, remainingRolls, followUpMax)) {
            const followScore = evaluateSingleBotMove(
              simResolution.updatedTokens,
              nextToken,
              nextRoll,
              isPartnerMode,
              followUpBlocked
            );
            if (followScore > bestFollowUp) {
              bestFollowUp = followScore;
            }
          }
        }
        score += bestFollowUp * 0.48;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMove = { tokenId: token.id, rollValue: roll };
      }
    }
  }

  return bestMove;
}

export function shouldBotRollAgain(
  tokens: TokenState[],
  color: PlayerColor,
  pendingRolls: number[],
  consecutiveSixes: number,
  isPartnerMode = false,
  isHomeBlocked = false
): boolean {
  const maxProgress = isHomeBlocked ? 50 : 56;
  const validIds = getValidTokenIdsForRolls(tokens, color, pendingRolls, maxProgress);
  if (validIds.length === 0) return true;

  // After 1 six (0% triple-6 forfeit risk), almost always roll again to build [6, x] combos,
  // unless an immediate winning/home move finishes the game anyway.
  if (consecutiveSixes <= 1) {
    return true;
  }

  // On 2 consecutive sixes, rolling a 3rd six forfeits everything.
  // A thoughtful human keeps a strong move (capture / home / escaping danger) instead of risking forfeit.
  const best = chooseBotMove(tokens, color, pendingRolls, isPartnerMode, isHomeBlocked);
  if (best) {
    const bestToken = tokens.find((t) => t.id === best.tokenId);
    if (bestToken) {
      const score = evaluateSingleBotMove(
        tokens,
        bestToken,
        best.rollValue,
        isPartnerMode,
        isHomeBlocked
      );
      if (score >= 95) return false;
    }
  }

  return Math.random() < 0.22;
}

export function rollSmartDice(params: {
  tokens: TokenState[];
  color: PlayerColor;
  hasRolledFirstSix: boolean;
  yardNoSixStreak: number;
  generalNoSixStreak?: number;
  currentSixes: number;
  currentPendingCount: number;
}): number {
  const {
    tokens,
    color,
    hasRolledFirstSix,
    yardNoSixStreak,
    generalNoSixStreak = 0,
    currentSixes,
    currentPendingCount,
  } = params;

  // Protect triple-6 forfeit fairness when already on a 2-six streak
  if (currentSixes >= 2) {
    return Math.floor(Math.random() * 6) + 1;
  }

  // Slight ~2% boost on follow-up roll after a single 6 too
  if (currentSixes > 0 || currentPendingCount > 0) {
    if (Math.random() < 0.187) return 6;
    return Math.floor(Math.random() * 5) + 1;
  }

  const playerTokens = tokens.filter((t) => t.color === color);
  const yardCount = playerTokens.filter((t) => t.progress === -1).length;
  const onTrackCount = playerTokens.filter(
    (t) => t.progress >= 0 && t.progress < 56
  ).length;

  // 1. Faster first 6 for every house
  if (!hasRolledFirstSix && yardCount > 0 && onTrackCount === 0) {
    if (yardNoSixStreak >= 2) return 6;
    const chanceOfSix = yardNoSixStreak === 1 ? 0.56 : 0.36;
    if (Math.random() < chanceOfSix) return 6;
    return Math.floor(Math.random() * 5) + 1;
  }

  // 2. Quicker 6 when all remaining tokens are inside the home yard
  if (onTrackCount === 0 && yardCount > 0) {
    if (yardNoSixStreak >= 2) return 6;
    const chanceOfSix = yardNoSixStreak === 1 ? 0.4 : 0.24;
    if (Math.random() < chanceOfSix) return 6;
    return Math.floor(Math.random() * 5) + 1;
  }

  // 3. ~2% overall six boost (~18.8% base, nudged smoothly around the 5th roll after ~4 non-sixes)
  const sixProbability =
    generalNoSixStreak >= 4 ? 0.3 : generalNoSixStreak === 3 ? 0.22 : 0.188;
  if (Math.random() < sixProbability) return 6;
  return Math.floor(Math.random() * 5) + 1;
}

export function getSingleAutoMoveTarget(
  tokens: TokenState[],
  color: PlayerColor,
  pendingRolls: number[],
  canRollAgain: boolean,
  maxProgress = 56
): { tokenId: string; rollValue: number } | null {
  if (canRollAgain || pendingRolls.length === 0) return null;

  const validIds = getValidTokenIdsForRolls(tokens, color, pendingRolls, maxProgress);
  if (validIds.length !== 1) return null;

  const onlyToken = tokens.find((t) => t.id === validIds[0]);
  if (!onlyToken || onlyToken.progress < 0) return null;

  const validRolls = getValidRollsForToken(onlyToken, pendingRolls, maxProgress);
  if (validRolls.length !== 1) return null;

  return { tokenId: onlyToken.id, rollValue: validRolls[0] };
}
