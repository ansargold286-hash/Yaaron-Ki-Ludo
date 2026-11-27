import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { BattleFightBeat, CaptureBattleOverlay } from './components/CaptureBattleOverlay';
import { CityBackdrop } from './components/CityBackdrop';
import { CornerDice } from './components/CornerDice';
import {
  CoinSettlementInfo,
  GrandVictoryCelebration,
} from './components/GrandVictoryCelebration';
import { HomeCelebrationOverlay } from './components/HomeCelebrationOverlay';
import { HomeScreen, PlayerProfileStats } from './components/HomeScreen';
import { HouseEmojiEntry, HouseEmojiType } from './components/HouseYardEmoji';
import { LoadingScreen } from './components/LoadingScreen';
import { LudoBoard } from './components/LudoBoard';
import { PlayerColor, SAFE_TRACK_INDICES, TokenStyle, TURN_ORDER } from './game/ludoConfig';
import {
  applyTokenMove,
  chooseBotMove,
  createInitialTokens,
  getOuterTrackIndex,
  getSingleAutoMoveTarget,
  getTokenGridCenter,
  getValidRollsForToken,
  getValidTokenIdsForRolls,
  hasPlayerWon,
  hasTeamWon,
  rollSmartDice,
  shouldBotRollAgain,
  TokenState,
} from './game/ludoEngine';
import { soundEngine } from './game/soundEngine';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type TurnPhase = 'WAIT_ROLL' | 'ROLLING' | 'WAIT_MOVE' | 'ANIMATING';
type PlayMode = 'COMPUTER' | 'PASS_N_PLAY';
type PassPlayStyle = 'INDIVIDUAL' | 'PARTNER';
type MenuStep = 'MAIN_MODE' | 'PASS_STYLE' | 'PASS_PLAYERS' | 'PASS_TOKENS';

interface BattleState {
  stage: 'ZOOM_IN' | 'FIGHT' | 'RETREAT' | 'ZOOM_OUT';
  attackerColor: PlayerColor;
  defenderColor: PlayerColor;
  attackerTokenId: string;
  capturedTokenIds: string[];
  clashPoint: { x: number; y: number };
  fightBeat: BattleFightBeat;
  retreatStepMs: number;
}

interface CelebrationState {
  stage: 'ZOOM_IN' | 'DANCE' | 'ZOOM_OUT';
  color: PlayerColor;
}

const INITIAL_DICE: Record<PlayerColor, number> = {
  red: 1,
  blue: 6,
  green: 6,
  yellow: 6,
};

function getPlayersForSetup(count: 2 | 3 | 4): PlayerColor[] {
  if (count === 2) return ['red', 'green'];
  if (count === 3) return ['red', 'blue', 'green'];
  return TURN_ORDER;
}

const PROFILE_STORAGE_KEY = 'ludo_classic_profile_v1';

const DEFAULT_PROFILE: PlayerProfileStats = {
  name: 'Player',
  stars: 0,
  coins: 1000,
  matchesPlayed: 0,
  matchesWon: 0,
  totalCaptures: 0,
};

function loadInitialProfile(): PlayerProfileStats {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfileStats>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Player',
      stars: typeof parsed.stars === 'number' ? parsed.stars : 0,
      coins: typeof parsed.coins === 'number' ? parsed.coins : 1000,
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
      matchesWon: typeof parsed.matchesWon === 'number' ? parsed.matchesWon : 0,
      totalCaptures: typeof parsed.totalCaptures === 'number' ? parsed.totalCaptures : 0,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export default function App() {
  const [isBootLoading, setIsBootLoading] = useState(true);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [menuStep, setMenuStep] = useState<MenuStep>('MAIN_MODE');
  const [playMode, setPlayMode] = useState<PlayMode>('COMPUTER');
  const [passPlayStyle, setPassPlayStyle] = useState<PassPlayStyle>('INDIVIDUAL');
  const [selectedPlayerCount, setSelectedPlayerCount] = useState<2 | 3 | 4>(4);
  const [tokenStyle, setTokenStyle] = useState<TokenStyle>('CLASSIC');
  const [stakeAmount, setStakeAmount] = useState<number>(10);
  const [activeMatchStake, setActiveMatchStake] = useState<number>(10);
  const [coinSettlement, setCoinSettlement] = useState<CoinSettlementInfo | null>(null);
  const [activePlayers, setActivePlayers] = useState<PlayerColor[]>(TURN_ORDER);
  const [tokens, setTokens] = useState<TokenState[]>(() => createInitialTokens(TURN_ORDER));
  const [activePlayer, setActivePlayer] = useState<PlayerColor>('red');
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('WAIT_ROLL');
  const [diceValues, setDiceValues] = useState<Record<PlayerColor, number>>(INITIAL_DICE);
  const [pendingRolls, setPendingRolls] = useState<number[]>([]);
  const [canRollAgain, setCanRollAgain] = useState(false);
  const [tokenChooser, setTokenChooser] = useState<{ tokenId: string; options: number[] } | null>(
    null
  );
  const [consecutiveSixes, setConsecutiveSixes] = useState(0);
  const [winner, setWinner] = useState<PlayerColor | null>(null);
  const [muted, setMuted] = useState(false);
  const [stats, setStats] = useState({ turns: 0, captures: 0 });
  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [celebrationState, setCelebrationState] = useState<CelebrationState | null>(null);
  const [houseEmojis, setHouseEmojis] = useState<Partial<Record<PlayerColor, HouseEmojiEntry>>>({});
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [profile, setProfile] = useState<PlayerProfileStats>(loadInitialProfile);

  const timersRef = useRef<number[]>([]);
  const gameSessionRef = useRef(0);
  const emojiSeqRef = useRef(0);
  const recordedWinSessionRef = useRef(-1);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const hasRolledFirstSixRef = useRef<Record<PlayerColor, boolean>>({
    red: false,
    blue: false,
    green: false,
    yellow: false,
  });
  const yardNoSixStreakRef = useRef<Record<PlayerColor, number>>({
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
  });
  const generalNoSixStreakRef = useRef<Record<PlayerColor, number>>({
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
  });
  const knockedOutHousesRef = useRef<Record<PlayerColor, boolean>>({
    red: false,
    blue: false,
    green: false,
    yellow: false,
  });
  const pendingPostKnockoutHomeRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage write failures
    }
  }, [profile]);

  const isPartnerMode = playMode === 'PASS_N_PLAY' && passPlayStyle === 'PARTNER';

  useEffect(() => {
    if (gameState !== 'GAME_OVER' || !winner) return;
    if (recordedWinSessionRef.current === gameSessionRef.current) return;
    recordedWinSessionRef.current = gameSessionRef.current;

    const didUserWin = isPartnerMode
      ? winner === 'red' || winner === 'green'
      : winner === 'red';

    if (playMode !== 'COMPUTER' || activeMatchStake <= 0) {
      setCoinSettlement(null);
      setProfile((prev) => ({
        ...prev,
        matchesPlayed: prev.matchesPlayed + 1,
        matchesWon: prev.matchesWon + (didUserWin ? 1 : 0),
        stars: prev.stars + (didUserWin ? 1 : 0),
        totalCaptures: prev.totalCaptures + stats.captures,
      }));
      return;
    }

    const fromCoins = profileRef.current.coins;
    const totalPot = activeMatchStake * activePlayers.length;
    const opponentShares = Math.max(1, activePlayers.length - 1);
    const rawDelta = didUserWin
      ? activeMatchStake * opponentShares
      : -Math.min(fromCoins, activeMatchStake);
    const toCoins = Math.max(0, fromCoins + rawDelta);

    setCoinSettlement({
      from: fromCoins,
      to: toCoins,
      delta: toCoins - fromCoins,
      stake: activeMatchStake,
      totalPot,
      didUserWin,
    });

    if (rawDelta > 0) {
      soundEngine.playCoinGain();
    } else if (rawDelta < 0) {
      soundEngine.playCoinLoss();
    }

    setProfile((prev) => ({
      ...prev,
      matchesPlayed: prev.matchesPlayed + 1,
      matchesWon: prev.matchesWon + (didUserWin ? 1 : 0),
      stars: prev.stars + (didUserWin ? 1 : 0),
      coins: Math.max(0, prev.coins + rawDelta),
      totalCaptures: prev.totalCaptures + stats.captures,
    }));
  }, [activeMatchStake, activePlayers.length, gameState, isPartnerMode, playMode, stats.captures, winner]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const triggerHouseEmoji = useCallback(
    (color: PlayerColor, type: HouseEmojiType, durationMs = 2300) => {
      const entryId = ++emojiSeqRef.current;
      setHouseEmojis((prev) => ({
        ...prev,
        [color]: { type, id: entryId },
      }));
      schedule(() => {
        setHouseEmojis((prev) => {
          if (prev[color]?.id !== entryId) return prev;
          const next = { ...prev };
          delete next[color];
          return next;
        });
      }, durationMs);
    },
    [schedule]
  );

  useEffect(() => {
    return () => {
      clearAllTimers();
      soundEngine.stopHeartbeat();
      soundEngine.stopDholBeat();
    };
  }, [clearAllTimers]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  }, []);

  const isHumanPlayer = useCallback(
    (color: PlayerColor) => playMode === 'PASS_N_PLAY' || color === 'red',
    [playMode]
  );

  const resetGame = useCallback(
    (
      nextState: GameState,
      overridePlayers?: PlayerColor[],
      overridePlayMode?: PlayMode,
      overridePassStyle?: PassPlayStyle
    ) => {
      clearAllTimers();
      soundEngine.stopHeartbeat();
      soundEngine.stopDholBeat();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      gameSessionRef.current += 1;
      hasRolledFirstSixRef.current = { red: false, blue: false, green: false, yellow: false };
      yardNoSixStreakRef.current = { red: 0, blue: 0, green: 0, yellow: 0 };
      generalNoSixStreakRef.current = { red: 0, blue: 0, green: 0, yellow: 0 };
      knockedOutHousesRef.current = { red: false, blue: false, green: false, yellow: false };
      pendingPostKnockoutHomeRef.current = false;
      const players = overridePlayers ?? activePlayers;
      if (overridePlayMode) setPlayMode(overridePlayMode);
      if (overridePassStyle) setPassPlayStyle(overridePassStyle);
      setActivePlayers(players);
      setTokens(createInitialTokens(players));
      setActivePlayer(players[0]);
      setTurnPhase('WAIT_ROLL');
      setDiceValues({ ...INITIAL_DICE });
      setPendingRolls([]);
      setCanRollAgain(false);
      setTokenChooser(null);
      setConsecutiveSixes(0);
      setWinner(null);
      setCoinSettlement(null);
      setStats({ turns: 0, captures: 0 });
      setBattleState(null);
      setCelebrationState(null);
      setHouseEmojis({});
      setShowExitConfirm(false);
      if (nextState === 'TITLE_MENU') {
        setMenuStep('MAIN_MODE');
      }
      setGameState(nextState);
    },
    [activePlayers, clearAllTimers]
  );

  const startMatch = useCallback(
    (mode: PlayMode, style: PassPlayStyle, playerCount: 2 | 3 | 4, stakeOverride?: number) => {
      soundEngine.playRelease();
      const chosenStake = mode === 'COMPUTER' ? (stakeOverride ?? stakeAmount) : 0;
      setActiveMatchStake(Math.max(0, chosenStake));
      const players =
        style === 'PARTNER' ? TURN_ORDER : getPlayersForSetup(playerCount);
      resetGame('PLAYING', players, mode, style);
    },
    [resetGame, stakeAmount]
  );

  const advanceTurn = useCallback(
    (current: PlayerColor, currentTokens: TokenState[]) => {
      soundEngine.stopHeartbeat();
      const idx = activePlayers.indexOf(current);
      let next = activePlayers[(idx + 1) % activePlayers.length];
      for (let offset = 1; offset <= activePlayers.length; offset++) {
        const candidate = activePlayers[(idx + offset) % activePlayers.length];
        if (!hasPlayerWon(currentTokens, candidate)) {
          next = candidate;
          break;
        }
      }
      setPendingRolls([]);
      setCanRollAgain(false);
      setTokenChooser(null);
      setConsecutiveSixes(0);
      setActivePlayer(next);
      setTurnPhase('WAIT_ROLL');
    },
    [activePlayers]
  );

  const finalizeAfterMove = useCallback(
    (
      nextTokens: TokenState[],
      player: PlayerColor,
      remainingRolls: number[],
      nextCanRollAgain: boolean
    ) => {
      if (hasTeamWon(nextTokens, player, isPartnerMode)) {
        if (knockedOutHousesRef.current[player] || pendingPostKnockoutHomeRef.current) {
          knockedOutHousesRef.current[player] = false;
          pendingPostKnockoutHomeRef.current = false;
          triggerHouseEmoji(player, 'HAPPY', 2600);
          soundEngine.playEmojiHappy();
        }
        soundEngine.stopHeartbeat();
        soundEngine.playVictory();
        soundEngine.startDholBeat(true);
        setPendingRolls([]);
        setCanRollAgain(false);
        setWinner(player);
        setGameState('GAME_OVER');
        return;
      }

      if (hasPlayerWon(nextTokens, player)) {
        advanceTurn(player, nextTokens);
        return;
      }

      const validRemainingIds = getValidTokenIdsForRolls(nextTokens, player, remainingRolls);

      if (remainingRolls.length > 0 && validRemainingIds.length > 0) {
        setCanRollAgain(nextCanRollAgain);
        setTurnPhase('WAIT_MOVE');
        return;
      }

      if (nextCanRollAgain) {
        setCanRollAgain(true);
        setTurnPhase(remainingRolls.length > 0 ? 'WAIT_MOVE' : 'WAIT_ROLL');
        return;
      }

      if (remainingRolls.length > 0) {
        soundEngine.playTurnPass();
      }
      advanceTurn(player, nextTokens);
    },
    [advanceTurn, isPartnerMode, triggerHouseEmoji]
  );

  const executeTokenMove = useCallback(
    (
      tokenId: string,
      rollValue: number,
      player: PlayerColor,
      currentTokens: TokenState[],
      currentPendingRolls: number[],
      currentCanRollAgain: boolean,
      sessionId: number
    ) => {
      const moving = currentTokens.find((t) => t.id === tokenId);
      if (!moving) return;

      const removeIdx = currentPendingRolls.indexOf(rollValue);
      const remainingRolls =
        removeIdx >= 0
          ? currentPendingRolls.filter((_, idx) => idx !== removeIdx)
          : [];

      setPendingRolls(remainingRolls);
      setTokenChooser(null);
      setTurnPhase('ANIMATING');

      const steps = moving.progress === -1 ? 1 : rollValue;
      let workingTokens = currentTokens;

      const runStep = (step: number) => {
        if (gameSessionRef.current !== sessionId) return;

        if (step < steps) {
          if (moving.progress === -1) {
            soundEngine.playRelease();
            workingTokens = workingTokens.map((t) =>
              t.id === tokenId ? { ...t, progress: 0 } : t
            );
          } else {
            soundEngine.playHop(step);
            workingTokens = workingTokens.map((t) =>
              t.id === tokenId ? { ...t, progress: t.progress + 1 } : t
            );
          }
          setTokens(workingTokens);
          schedule(() => runStep(step + 1), 140);
          return;
        }

        // Final resolution after last hop (captures, home, bonus roll)
        const resolution = applyTokenMove(currentTokens, tokenId, rollValue, isPartnerMode);
        const earnedExtraRoll = resolution.capturedTokenIds.length > 0 || resolution.reachedHome;
        const nextCanRollAgain = currentCanRollAgain || earnedExtraRoll;

        if (resolution.capturedTokenIds.length > 0) {
          const capturedIdSet = new Set(resolution.capturedTokenIds);
          const attackerLanded = workingTokens.find((t) => t.id === tokenId)!;
          const victimTokens = workingTokens.filter((t) => capturedIdSet.has(t.id));
          const firstVictim = victimTokens[0]!;
          const victimColors = Array.from(new Set(victimTokens.map((t) => t.color)));
          victimColors.forEach((c) => {
            knockedOutHousesRef.current[c] = true;
          });
          pendingPostKnockoutHomeRef.current = true;
          const clashPoint = getTokenGridCenter(attackerLanded);

          const maxVictimProgress = Math.max(...victimTokens.map((t) => t.progress));
          const retreatStepMs = Math.max(
            20,
            Math.min(52, Math.floor(640 / Math.max(1, maxVictimProgress + 1)))
          );

          // Keep victim(s) on clash tile while camera zooms in & battle plays
          setTokens(workingTokens);
          soundEngine.playBattleIntro();
          setBattleState({
            stage: 'ZOOM_IN',
            attackerColor: player,
            defenderColor: firstVictim.color,
            attackerTokenId: tokenId,
            capturedTokenIds: resolution.capturedTokenIds,
            clashPoint,
            fightBeat: 'INTRO',
            retreatStepMs,
          });

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            setBattleState((prev) => (prev ? { ...prev, stage: 'FIGHT', fightBeat: 'INTRO' } : null));
          }, 240);

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            soundEngine.playBattleStrike(0);
            setBattleState((prev) => (prev ? { ...prev, fightBeat: 'CLASH_1' } : null));
          }, 430);

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            soundEngine.playBattleStrike(1);
            setBattleState((prev) => (prev ? { ...prev, fightBeat: 'CLASH_2' } : null));
          }, 790);

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            soundEngine.playCapture();
            setBattleState((prev) => (prev ? { ...prev, fightBeat: 'FINISHER' } : null));
          }, 1140);

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            soundEngine.playBattleKnockback();
            setBattleState((prev) => (prev ? { ...prev, fightBeat: 'KNOCKBACK' } : null));
          }, 1390);

          // Knockback finishes -> losing token immediately moves in reverse along its path back to its yard
          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            setBattleState((prev) => (prev ? { ...prev, stage: 'RETREAT' } : null));

            let retreatTokens = workingTokens;
            let reverseTick = 0;

            const stepBack = () => {
              if (gameSessionRef.current !== sessionId) return;

              let anyRemaining = false;
              retreatTokens = retreatTokens.map((t) => {
                if (!capturedIdSet.has(t.id) || t.progress < 0) return t;
                anyRemaining = true;
                return { ...t, progress: t.progress - 1 };
              });

              if (anyRemaining) {
                soundEngine.playReverseRetreatStep(reverseTick);
                reverseTick += 1;
                setTokens(retreatTokens);
                schedule(stepBack, retreatStepMs);
                return;
              }

              // Reached home yard -> smoothly zoom camera back to normal board view
              // Show crying emoji inside knocked-out house & cool sunglasses emoji inside capturing house
              setBattleState((prev) => (prev ? { ...prev, stage: 'ZOOM_OUT' } : null));
              setStats((prev) => ({
                ...prev,
                captures: prev.captures + resolution.capturedTokenIds.length,
              }));

              victimColors.forEach((vColor) => {
                triggerHouseEmoji(vColor, 'CRY', 2400);
              });
              soundEngine.playEmojiCry();

              schedule(() => {
                if (gameSessionRef.current !== sessionId) return;
                triggerHouseEmoji(player, 'COOL', 2400);
                soundEngine.playEmojiCool();
              }, 260);

              schedule(() => {
                if (gameSessionRef.current !== sessionId) return;
                setBattleState(null);
                finalizeAfterMove(retreatTokens, player, remainingRolls, nextCanRollAgain);
              }, 350);
            };

            schedule(stepBack, 110);
          }, 1720);

          return;
        }

        const previousHomeCount = currentTokens.filter(
          (t) => t.color === player && t.progress === 56
        ).length;
        const isPostKnockoutHome =
          resolution.reachedHome &&
          (knockedOutHousesRef.current[player] || pendingPostKnockoutHomeRef.current);

        setTokens(resolution.updatedTokens);

        const landedToken = resolution.updatedTokens.find((t) => t.id === tokenId);
        const landedOuterIndex = landedToken
          ? getOuterTrackIndex(player, landedToken.progress)
          : null;

        if (resolution.releasedFromYard) {
          soundEngine.playYardExitVoice();
        } else if (landedOuterIndex !== null && SAFE_TRACK_INDICES.has(landedOuterIndex)) {
          soundEngine.playSafeSpot();
        }

        if (resolution.reachedHome && previousHomeCount === 0) {
          if (isPostKnockoutHome) {
            knockedOutHousesRef.current[player] = false;
            pendingPostKnockoutHomeRef.current = false;
          }
          soundEngine.playHome();
          soundEngine.startDholBeat(true);
          setCelebrationState({ stage: 'ZOOM_IN', color: player });

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            setCelebrationState((prev) => (prev ? { ...prev, stage: 'DANCE' } : null));
          }, 240);

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            setCelebrationState((prev) => (prev ? { ...prev, stage: 'ZOOM_OUT' } : null));
            if (isPostKnockoutHome) {
              triggerHouseEmoji(player, 'HAPPY', 2400);
            }
          }, 2980);

          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            soundEngine.stopDholBeat();
            if (isPostKnockoutHome) {
              soundEngine.playHouseDholHit();
              soundEngine.playEmojiHappy();
            }
            setCelebrationState(null);
            finalizeAfterMove(resolution.updatedTokens, player, remainingRolls, nextCanRollAgain);
          }, 3340);

          return;
        }

        if (resolution.reachedHome) {
          soundEngine.playHome();
          if (isPostKnockoutHome) {
            knockedOutHousesRef.current[player] = false;
            pendingPostKnockoutHomeRef.current = false;
            triggerHouseEmoji(player, 'HAPPY', 2400);
            soundEngine.playHouseDholHit();
            schedule(() => {
              if (gameSessionRef.current !== sessionId) return;
              soundEngine.playEmojiHappy();
            }, 180);
          }
        }

        if (hasTeamWon(resolution.updatedTokens, player, isPartnerMode)) {
          if (knockedOutHousesRef.current[player] || pendingPostKnockoutHomeRef.current) {
            knockedOutHousesRef.current[player] = false;
            pendingPostKnockoutHomeRef.current = false;
            triggerHouseEmoji(player, 'HAPPY', 2600);
            soundEngine.playEmojiHappy();
          }
          soundEngine.stopHeartbeat();
          soundEngine.playVictory();
          soundEngine.startDholBeat(true);
          setPendingRolls([]);
          setCanRollAgain(false);
          setWinner(player);
          setGameState('GAME_OVER');
          return;
        }

        schedule(() => {
          if (gameSessionRef.current !== sessionId) return;
          finalizeAfterMove(resolution.updatedTokens, player, remainingRolls, nextCanRollAgain);
        }, 260);
      };

      runStep(0);
    },
    [finalizeAfterMove, isPartnerMode, schedule, triggerHouseEmoji]
  );

  const performRoll = useCallback(
    (
      player: PlayerColor,
      currentTokens: TokenState[],
      currentSixes: number,
      currentPendingRolls: number[]
    ) => {
      if (gameState !== 'PLAYING') return;
      const sessionId = gameSessionRef.current;

      setTokenChooser(null);
      setTurnPhase('ROLLING');
      soundEngine.playDiceRoll();

      const finalRoll = rollSmartDice({
        tokens: currentTokens,
        color: player,
        hasRolledFirstSix: hasRolledFirstSixRef.current[player],
        yardNoSixStreak: yardNoSixStreakRef.current[player],
        generalNoSixStreak: generalNoSixStreakRef.current[player],
        currentSixes,
        currentPendingCount: currentPendingRolls.length,
      });

      if (finalRoll === 6) {
        hasRolledFirstSixRef.current[player] = true;
        yardNoSixStreakRef.current[player] = 0;
        generalNoSixStreakRef.current[player] = 0;
      } else {
        generalNoSixStreakRef.current[player] += 1;
        if (currentSixes === 0 && currentPendingRolls.length === 0) {
          const playerTokens = currentTokens.filter((t) => t.color === player);
          const onTrackCount = playerTokens.filter(
            (t) => t.progress >= 0 && t.progress < 56
          ).length;
          const yardCount = playerTokens.filter((t) => t.progress === -1).length;
          if (onTrackCount === 0 && yardCount > 0) {
            yardNoSixStreakRef.current[player] += 1;
          } else {
            yardNoSixStreakRef.current[player] = 0;
          }
        }
      }

      let ticks = 0;

      const spin = () => {
        if (gameSessionRef.current !== sessionId) return;
        ticks += 1;

        if (ticks < 6) {
          const previewFace = ((finalRoll + ticks) % 6) + 1;
          setDiceValues((prev) => ({ ...prev, [player]: previewFace }));
          schedule(spin, 58);
          return;
        }

        setDiceValues((prev) => ({ ...prev, [player]: finalRoll }));
        setStats((prev) => ({ ...prev, turns: prev.turns + 1 }));

        const nextSixes = finalRoll === 6 ? currentSixes + 1 : 0;
        setConsecutiveSixes(nextSixes);

        // Two consecutive 6s -> start suspenseful heartbeat; broken streak -> stop heartbeat
        if (nextSixes === 2) {
          soundEngine.startHeartbeat();
        } else if (nextSixes < 2) {
          soundEngine.stopHeartbeat();
        }

        // Classic 3 consecutive sixes forfeit rule: cancel all three 6s and pass turn immediately
        if (nextSixes >= 3) {
          soundEngine.stopHeartbeat();
          soundEngine.playTripleSixForfeit();
          setPendingRolls([]);
          setCanRollAgain(false);
          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            advanceTurn(player, currentTokens);
          }, 540);
          return;
        }

        const nextPending = [...currentPendingRolls, finalRoll];
        const nextCanRollAgain = finalRoll === 6;
        setPendingRolls(nextPending);
        setCanRollAgain(nextCanRollAgain);

        const validIds = getValidTokenIdsForRolls(currentTokens, player, nextPending);

        if (finalRoll !== 6) {
          const playerTokens = currentTokens.filter((t) => t.color === player);
          const onTrackCount = playerTokens.filter(
            (t) => t.progress >= 0 && t.progress < 56
          ).length;
          const yardCount = playerTokens.filter((t) => t.progress === -1).length;
          if (onTrackCount === 0 && yardCount > 0) {
            schedule(() => {
              if (gameSessionRef.current !== sessionId) return;
              triggerHouseEmoji(player, 'ANGRY', 2100);
              soundEngine.playEmojiAngry();
            }, 170);
          }
        }

        if (validIds.length === 0 && !nextCanRollAgain) {
          soundEngine.playTurnPass();
          setPendingRolls([]);
          schedule(() => {
            if (gameSessionRef.current !== sessionId) return;
            advanceTurn(player, currentTokens);
          }, 540);
          return;
        }

        setTurnPhase('WAIT_MOVE');
      };

      spin();
    },
    [advanceTurn, gameState, schedule, triggerHouseEmoji]
  );

  // Automatic turn trigger for AI bot players (accumulating 6s + choosing best move)
  useEffect(() => {
    if (gameState !== 'PLAYING' || showExitConfirm) return;
    if (isHumanPlayer(activePlayer)) return;

    const sessionId = gameSessionRef.current;

    if (turnPhase === 'WAIT_ROLL') {
      const id = schedule(() => {
        if (gameSessionRef.current !== sessionId) return;
        performRoll(activePlayer, tokens, consecutiveSixes, pendingRolls);
      }, 460);
      return () => window.clearTimeout(id);
    }

    if (turnPhase === 'WAIT_MOVE') {
      const shouldRollBeforeMoving =
        canRollAgain &&
        shouldBotRollAgain(tokens, activePlayer, pendingRolls, consecutiveSixes, isPartnerMode);

      if (shouldRollBeforeMoving) {
        const id = schedule(() => {
          if (gameSessionRef.current !== sessionId) return;
          performRoll(activePlayer, tokens, consecutiveSixes, pendingRolls);
        }, 480);
        return () => window.clearTimeout(id);
      }

      const bestMove = chooseBotMove(tokens, activePlayer, pendingRolls, isPartnerMode);
      if (bestMove) {
        const id = schedule(() => {
          if (gameSessionRef.current !== sessionId) return;
          executeTokenMove(
            bestMove.tokenId,
            bestMove.rollValue,
            activePlayer,
            tokens,
            pendingRolls,
            canRollAgain,
            sessionId
          );
        }, 380);
        return () => window.clearTimeout(id);
      }
    }
  }, [
    activePlayer,
    canRollAgain,
    consecutiveSixes,
    executeTokenMove,
    gameState,
    isHumanPlayer,
    isPartnerMode,
    pendingRolls,
    performRoll,
    schedule,
    showExitConfirm,
    tokens,
    turnPhase,
  ]);

  // Auto-move when a human house has ONLY ONE active token on the track eligible to move
  // (and no extra roll pending). When 2+ tokens have valid moves, keep manual choice active.
  useEffect(() => {
    if (gameState !== 'PLAYING' || showExitConfirm) return;
    if (!isHumanPlayer(activePlayer)) return;
    if (turnPhase !== 'WAIT_MOVE' || tokenChooser) return;

    const autoTarget = getSingleAutoMoveTarget(tokens, activePlayer, pendingRolls, canRollAgain);
    if (!autoTarget) return;

    const sessionId = gameSessionRef.current;
    const id = schedule(() => {
      if (gameSessionRef.current !== sessionId) return;
      executeTokenMove(
        autoTarget.tokenId,
        autoTarget.rollValue,
        activePlayer,
        tokens,
        pendingRolls,
        canRollAgain,
        sessionId
      );
    }, 260);

    return () => window.clearTimeout(id);
  }, [
    activePlayer,
    canRollAgain,
    executeTokenMove,
    gameState,
    isHumanPlayer,
    pendingRolls,
    schedule,
    showExitConfirm,
    tokenChooser,
    tokens,
    turnPhase,
  ]);

  const validTokenIds = useMemo(() => {
    if (gameState !== 'PLAYING' || turnPhase !== 'WAIT_MOVE') return [];
    return getValidTokenIdsForRolls(tokens, activePlayer, pendingRolls);
  }, [activePlayer, gameState, pendingRolls, tokens, turnPhase]);

  const canHumanRollNow = useMemo(() => {
    return (
      gameState === 'PLAYING' &&
      !showExitConfirm &&
      isHumanPlayer(activePlayer) &&
      (turnPhase === 'WAIT_ROLL' || (turnPhase === 'WAIT_MOVE' && canRollAgain))
    );
  }, [activePlayer, canRollAgain, gameState, isHumanPlayer, showExitConfirm, turnPhase]);

  const handleHumanRoll = useCallback(() => {
    if (!canHumanRollNow) return;
    performRoll(activePlayer, tokens, consecutiveSixes, pendingRolls);
  }, [activePlayer, canHumanRollNow, consecutiveSixes, pendingRolls, performRoll, tokens]);

  const handleTokenClick = useCallback(
    (tokenId: string) => {
      if (
        gameState !== 'PLAYING' ||
        showExitConfirm ||
        !isHumanPlayer(activePlayer) ||
        turnPhase !== 'WAIT_MOVE'
      ) {
        return;
      }
      const clickedToken = tokens.find((t) => t.id === tokenId);
      if (!clickedToken || clickedToken.color !== activePlayer) return;

      const validRolls = getValidRollsForToken(clickedToken, pendingRolls);
      if (validRolls.length === 0) return;

      if (validRolls.length === 1) {
        setTokenChooser(null);
        executeTokenMove(
          tokenId,
          validRolls[0],
          activePlayer,
          tokens,
          pendingRolls,
          canRollAgain,
          gameSessionRef.current
        );
        return;
      }

      setTokenChooser((prev) =>
        prev?.tokenId === tokenId ? null : { tokenId, options: validRolls }
      );
    },
    [
      activePlayer,
      canRollAgain,
      executeTokenMove,
      gameState,
      isHumanPlayer,
      pendingRolls,
      showExitConfirm,
      tokens,
      turnPhase,
    ]
  );

  const handlePickChooserRoll = useCallback(
    (tokenId: string, rollValue: number) => {
      if (
        gameState !== 'PLAYING' ||
        showExitConfirm ||
        !isHumanPlayer(activePlayer) ||
        turnPhase !== 'WAIT_MOVE'
      ) {
        return;
      }
      setTokenChooser(null);
      executeTokenMove(
        tokenId,
        rollValue,
        activePlayer,
        tokens,
        pendingRolls,
        canRollAgain,
        gameSessionRef.current
      );
    },
    [
      activePlayer,
      canRollAgain,
      executeTokenMove,
      gameState,
      isHumanPlayer,
      pendingRolls,
      showExitConfirm,
      tokens,
      turnPhase,
    ]
  );

  // Keyboard shortcuts: Space/Enter to roll active human dice, Escape to close mini chooser
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && tokenChooser) {
        setTokenChooser(null);
        return;
      }
      if ((e.code === 'Space' || e.code === 'Enter') && canHumanRollNow && !tokenChooser) {
        e.preventDefault();
        handleHumanRoll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canHumanRollNow, handleHumanRoll, tokenChooser]);

  const cameraTransform = useMemo(() => {
    if (celebrationState && celebrationState.stage !== 'ZOOM_OUT') {
      return 'perspective(900px) rotateX(20deg) scale(2.15) translate3d(0%, 0%, 0)';
    }

    if (!battleState || battleState.stage === 'ZOOM_OUT') {
      return undefined;
    }
    const nx = (battleState.clashPoint.x + 0.68) / 16.36;
    const ny = (battleState.clashPoint.y + 0.68) / 16.36;
    const tx = ((0.5 - nx) * 100).toFixed(2);
    const ty = ((0.5 - ny) * 100).toFixed(2);

    if (battleState.stage === 'RETREAT') {
      return 'perspective(950px) rotateX(10deg) scale(1.12) translate3d(0%, 0%, 0)';
    }

    return `perspective(900px) rotateX(20deg) scale(2.15) translate3d(${tx}%, ${ty}%, 0)`;
  }, [battleState, celebrationState]);

  const hiddenBoardTokenIds = useMemo(() => {
    if (battleState && battleState.stage === 'FIGHT') {
      return [battleState.attackerTokenId, ...battleState.capturedTokenIds];
    }
    if (celebrationState && celebrationState.stage === 'DANCE') {
      return tokens.filter((t) => t.color === celebrationState.color).map((t) => t.id);
    }
    return undefined;
  }, [battleState, celebrationState, tokens]);

  const isCameraZoomed = Boolean(
    (battleState && battleState.stage !== 'ZOOM_OUT') ||
      (celebrationState && celebrationState.stage !== 'ZOOM_OUT')
  );

  return (
    <main className="relative flex h-dvh w-screen items-center justify-center overflow-hidden">
      <CityBackdrop />

      {isBootLoading && <LoadingScreen onComplete={() => setIsBootLoading(false)} />}

      {/* Home Screen */}
      {gameState === 'TITLE_MENU' && (
        <HomeScreen
          menuStep={menuStep}
          playMode={playMode}
          passPlayStyle={passPlayStyle}
          selectedPlayerCount={selectedPlayerCount}
          tokenStyle={tokenStyle}
          stakeAmount={stakeAmount}
          muted={muted}
          profile={profile}
          onSelectComputer={() => {
            soundEngine.playHop(1);
            setPlayMode('COMPUTER');
            setPassPlayStyle('INDIVIDUAL');
            setSelectedPlayerCount(4);
            setMenuStep('PASS_PLAYERS');
          }}
          onOpenPassNPlay={() => {
            soundEngine.playHop(1);
            setPlayMode('PASS_N_PLAY');
            setSelectedPlayerCount(4);
            setMenuStep('PASS_STYLE');
          }}
          onChangeMenuStep={setMenuStep}
          onChangePassStyle={setPassPlayStyle}
          onSelectPlayerCount={setSelectedPlayerCount}
          onSelectTokenStyle={setTokenStyle}
          onChangeStake={setStakeAmount}
          onConfirmPlayerCount={() => {
            if (playMode === 'COMPUTER') {
              startMatch('COMPUTER', 'INDIVIDUAL', selectedPlayerCount);
            } else {
              soundEngine.playHop(1);
              setMenuStep('PASS_TOKENS');
            }
          }}
          onBackFromPlayers={() =>
            setMenuStep(playMode === 'COMPUTER' ? 'MAIN_MODE' : 'PASS_STYLE')
          }
          onConfirmTokenStyle={() =>
            startMatch(
              'PASS_N_PLAY',
              passPlayStyle,
              passPlayStyle === 'PARTNER' ? 4 : selectedPlayerCount
            )
          }
          onBackFromTokens={() =>
            setMenuStep(passPlayStyle === 'PARTNER' ? 'PASS_STYLE' : 'PASS_PLAYERS')
          }
          onToggleMute={toggleMute}
          onUpdateName={(name) => setProfile((prev) => ({ ...prev, name }))}
          onClaimBonusCoins={(amount) => {
            soundEngine.playRelease();
            setProfile((prev) => ({ ...prev, coins: prev.coins + amount }));
          }}
          onPlayClickSound={(step = 0) => soundEngine.playHop(step)}
        />
      )}

      {/* Active Game Screen */}
      {gameState !== 'TITLE_MENU' && (
        <>
          {/* Dramatic arena dim vignette during close-up battle or home celebration */}
          <div
            className="pointer-events-none fixed inset-0 z-10 bg-slate-950/60 transition-opacity duration-300"
            style={{ opacity: isCameraZoomed ? 1 : 0 }}
            aria-hidden="true"
          />

          {/* Compact Red Close (X) Button in Top Corner of Active Game Screen */}
          {gameState === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              aria-label="Exit to home screen"
              className="fixed top-2.5 right-2.5 z-30 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-white/90 bg-gradient-to-b from-[#EF4444] to-[#C81D23] text-white shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            >
              <X className="h-4 w-4 stroke-[2.75]" />
            </button>
          )}

          {/* Centered Game Arena sized to preserve exact screenshot proportions across viewports */}
          <div className="relative z-10 mt-6 flex w-[min(92vw,60dvh,490px)] flex-col items-center gap-[clamp(10px,2dvh,16px)]">
            {/* Top Dice Row: Blue (Top-Left, Player 2) & Green (Top-Right, Player 3) */}
            <div
              className="relative flex w-full items-center justify-between px-[1%] transition-opacity duration-250"
              style={{ opacity: isCameraZoomed ? 0.12 : 1 }}
            >
              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes('blue') ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color="blue"
                  value={diceValues.blue}
                  isActive={gameState === 'PLAYING' && activePlayer === 'blue'}
                  isHumanTurn={
                    gameState === 'PLAYING' && activePlayer === 'blue' && isHumanPlayer('blue')
                  }
                  isRolling={activePlayer === 'blue' && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === 'blue' && canHumanRollNow}
                  onRoll={handleHumanRoll}
                />
              </div>

              {/* Subtle center micro-controls tucked between top dice during gameplay */}
              {gameState === 'PLAYING' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/35 text-white/85 transition-colors hover:bg-slate-950/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGame('PLAYING')}
                    aria-label="Restart match"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/35 text-white/85 transition-colors hover:bg-slate-950/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes('green') ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color="green"
                  value={diceValues.green}
                  isActive={gameState === 'PLAYING' && activePlayer === 'green'}
                  isHumanTurn={
                    gameState === 'PLAYING' && activePlayer === 'green' && isHumanPlayer('green')
                  }
                  isRolling={activePlayer === 'green' && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === 'green' && canHumanRollNow}
                  onRoll={handleHumanRoll}
                />
              </div>
            </div>

            {/* Center Ludo Board */}
            <div className="relative w-full">
              <LudoBoard
                tokens={tokens}
                validTokenIds={validTokenIds}
                activePlayer={activePlayer}
                isHumanTurn={gameState === 'PLAYING' && isHumanPlayer(activePlayer)}
                onTokenClick={handleTokenClick}
                activePlayers={activePlayers}
                isPartnerMode={isPartnerMode}
                tokenStyle={playMode === 'COMPUTER' ? 'CLASSIC' : tokenStyle}
                cameraTransform={cameraTransform}
                hiddenTokenIds={hiddenBoardTokenIds}
                retreatingTokenIds={
                  battleState?.stage === 'RETREAT' ? battleState.capturedTokenIds : undefined
                }
                retreatStepMs={battleState?.retreatStepMs}
                houseEmojis={houseEmojis}
                pendingChooser={tokenChooser}
                onPickChooserRoll={handlePickChooserRoll}
                onDismissChooser={() => setTokenChooser(null)}
              />

              {/* Close-up capture battle overlay anchored at the zoomed center clash point */}
              {battleState && battleState.stage === 'FIGHT' && (
                <CaptureBattleOverlay
                  attackerColor={battleState.attackerColor}
                  defenderColor={battleState.defenderColor}
                  fightBeat={battleState.fightBeat}
                />
              )}

              {/* Close-up Jhoomar dance celebration when a player's first token reaches home */}
              {celebrationState && celebrationState.stage === 'DANCE' && (
                <HomeCelebrationOverlay color={celebrationState.color} />
              )}
            </div>

            {/* Bottom Dice Row: Red (Bottom-Left, Player 1) & Yellow (Bottom-Right, Player 4) */}
            <div
              className="flex w-full items-center justify-between px-[1%] transition-opacity duration-250"
              style={{ opacity: isCameraZoomed ? 0.12 : 1 }}
            >
              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes('red') ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color="red"
                  value={diceValues.red}
                  isActive={gameState === 'PLAYING' && activePlayer === 'red'}
                  isHumanTurn={
                    gameState === 'PLAYING' && activePlayer === 'red' && isHumanPlayer('red')
                  }
                  isRolling={activePlayer === 'red' && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === 'red' && canHumanRollNow}
                  onRoll={handleHumanRoll}
                />
              </div>
              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes('yellow') ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color="yellow"
                  value={diceValues.yellow}
                  isActive={gameState === 'PLAYING' && activePlayer === 'yellow'}
                  isHumanTurn={
                    gameState === 'PLAYING' && activePlayer === 'yellow' && isHumanPlayer('yellow')
                  }
                  isRolling={activePlayer === 'yellow' && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === 'yellow' && canHumanRollNow}
                  onRoll={handleHumanRoll}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Exit Confirmation Prompt (Yes / No) */}
      {showExitConfirm && gameState === 'PLAYING' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-confirm-title"
        >
          <div className="flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl border border-white/25 bg-[#16304B]/95 p-6 text-center shadow-2xl">
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-xs font-extrabold tracking-wide text-[#FACC15]">
                Yaaron Ki Ludo
              </span>
              <h2
                id="exit-confirm-title"
                className="text-xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Exit to Home?
              </h2>
            </div>
            <p className="text-sm text-slate-300">
              Return to the home page? Current match progress will end.
            </p>
            <div className="grid w-full grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  resetGame('TITLE_MENU');
                }}
                className="min-h-[44px] cursor-pointer rounded-xl border-2 border-white/80 bg-gradient-to-b from-[#EF4444] to-[#C81D23] px-4 py-2 text-sm font-bold text-white shadow-md transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[44px] cursor-pointer rounded-xl border-2 border-[#F7D348] bg-gradient-to-b from-white to-[#E6ECF2] px-4 py-2 text-sm font-bold text-slate-900 shadow-md transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-House Grand Victory Celebration */}
      {gameState === 'GAME_OVER' && winner && (
        <GrandVictoryCelebration
          winner={winner}
          isPartnerMode={isPartnerMode}
          playMode={playMode}
          stats={stats}
          coinSettlement={playMode === 'COMPUTER' ? coinSettlement : null}
          canAffordReplay={playMode === 'COMPUTER' ? profile.coins >= activeMatchStake : true}
          onPlayAgain={() => {
            if (playMode !== 'COMPUTER' || profile.coins >= activeMatchStake) {
              resetGame('PLAYING');
            } else {
              resetGame('TITLE_MENU');
              setMenuStep('PASS_PLAYERS');
            }
          }}
          onGoHome={() => resetGame('TITLE_MENU')}
        />
      )}
    </main>
  );
}
