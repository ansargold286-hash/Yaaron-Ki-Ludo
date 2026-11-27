import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, LockOpen, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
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
import {
  APP_VERSION,
  ComputerRuleMode,
  getBoardRotationForBottomColor,
  getCornerColorsForRotation,
  PlayerColor,
  rotateBoardPoint,
  SAFE_TRACK_INDICES,
  TokenStyle,
  TURN_ORDER,
} from './game/ludoConfig';
import {
  ensureDevicePlayerId,
  getDeviceNetworkInfo,
  LanMessage,
  localWifiManager,
  SeatIdentity,
} from './game/localWifiSync';
import {
  applyTokenMove,
  chooseBotMove,
  createInitialTokens,
  getMaxProgressForColor,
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
type PlayMode = 'COMPUTER' | 'PASS_N_PLAY' | 'WIFI_FRIENDS';
type PassPlayStyle = 'INDIVIDUAL' | 'PARTNER';
type MenuStep =
  | 'MAIN_MODE'
  | 'PASS_STYLE'
  | 'PASS_PLAYERS'
  | 'COMPUTER_RULE'
  | 'PASS_TOKENS'
  | 'WIFI_IDS';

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
  playerId: '',
  profileSet: false,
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
    const loadedName = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Player';
    const loadedId = typeof parsed.playerId === 'string' ? parsed.playerId.trim() : '';
    const loadedProfileSet =
      typeof parsed.profileSet === 'boolean'
        ? parsed.profileSet
        : Boolean(loadedId && loadedName.trim() !== 'Player');
    return {
      name: loadedName,
      playerId: loadedId,
      profileSet: loadedProfileSet,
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
  const [computerRuleMode, setComputerRuleMode] = useState<ComputerRuleMode>('NORMAL');
  const [blockedHomeColors, setBlockedHomeColors] = useState<PlayerColor[]>([]);
  const [breakingBlockColors, setBreakingBlockColors] = useState<PlayerColor[]>([]);
  const [showBlockHint, setShowBlockHint] = useState(false);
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
  const [wifiFriendIds, setWifiFriendIds] = useState<string[]>(['', '', '']);
  const [wifiDiscoveredPeers, setWifiDiscoveredPeers] = useState<
    Record<string, { name: string; ip: string }>
  >({});
  const [wifiConnectedIds, setWifiConnectedIds] = useState<string[]>([]);
  const [wifiLocalIp, setWifiLocalIp] = useState<string>('');
  const [wifiManualHostIp, setWifiManualHostIp] = useState<string>('');
  const [wifiSessionBump, setWifiSessionBump] = useState<number>(0);
  const [wifiStatusText, setWifiStatusText] = useState<string>('');
  const [wifiLocalColor, setWifiLocalColor] = useState<PlayerColor | null>(null);
  const [wifiSeatIdentities, setWifiSeatIdentities] = useState<
    Partial<Record<PlayerColor, SeatIdentity>>
  >({});

  const timersRef = useRef<number[]>([]);
  const gameSessionRef = useRef(0);
  const emojiSeqRef = useRef(0);
  const recordedWinSessionRef = useRef(-1);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const computerRuleModeRef = useRef<ComputerRuleMode>(computerRuleMode);
  computerRuleModeRef.current = computerRuleMode;
  const blockedHomeColorsRef = useRef<PlayerColor[]>(blockedHomeColors);
  blockedHomeColorsRef.current = blockedHomeColors;
  const lanMatchIdRef = useRef<string>('');
  const lanSeqRef = useRef<number>(0);
  const processedLanSeqRef = useRef<Set<number>>(new Set());
  const lanActionCooldownRef = useRef<number>(0);
  const wifiPeersRef = useRef<Record<string, { name: string; ip: string }>>({});
  const wifiMessageHandlerRef = useRef<(msg: LanMessage) => void>(() => {});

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

  // Hide mobile browser top status/address bar automatically when running outside native Android APK
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.()) return;

    const isMobileViewport =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
    if (!isMobileViewport) return;

    const requestImmersive = () => {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          void document.documentElement
            .requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions)
            .catch(() => {});
        }
      } catch {
        // Ignore fullscreen rejection on restricted environments
      }
    };

    window.addEventListener('pointerdown', requestImmersive, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', requestImmersive);
    };
  }, []);

  const isPartnerMode = playMode === 'PASS_N_PLAY' && passPlayStyle === 'PARTNER';

  const activeWifiFriendSlots = useMemo(
    () => wifiFriendIds.slice(0, Math.max(1, selectedPlayerCount - 1)).map((id) => id.trim()),
    [selectedPlayerCount, wifiFriendIds]
  );

  const wifiValidTargetIds = useMemo(
    () =>
      Array.from(
        new Set(
          activeWifiFriendSlots.filter(
            (id) => id.length >= 4 && id !== profile.playerId
          )
        )
      ),
    [activeWifiFriendSlots, profile.playerId]
  );

  const wifiParticipantIds = useMemo(
    () =>
      Array.from(
        new Set(
          [profile.playerId, ...wifiValidTargetIds].filter((id) => id.length >= 4)
        )
      ).sort(),
    [profile.playerId, wifiValidTargetIds]
  );

  const wifiHostPlayerId = wifiParticipantIds[0] || profile.playerId || '';
  const wifiIsHost = Boolean(profile.playerId && wifiHostPlayerId === profile.playerId);

  useEffect(() => {
    if (gameState !== 'GAME_OVER' || !winner) return;
    if (recordedWinSessionRef.current === gameSessionRef.current) return;
    recordedWinSessionRef.current = gameSessionRef.current;

    const didUserWin =
      playMode === 'WIFI_FRIENDS'
        ? winner === wifiLocalColor
        : isPartnerMode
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
      void localWifiManager.stop();
    };
  }, [clearAllTimers]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const isHumanPlayer = useCallback(
    (color: PlayerColor) => {
      if (playMode === 'PASS_N_PLAY') return true;
      if (playMode === 'WIFI_FRIENDS') return color === wifiLocalColor;
      return color === 'red';
    },
    [playMode, wifiLocalColor]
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
      gameSessionRef.current += 1;
      hasRolledFirstSixRef.current = { red: false, blue: false, green: false, yellow: false };
      yardNoSixStreakRef.current = { red: 0, blue: 0, green: 0, yellow: 0 };
      generalNoSixStreakRef.current = { red: 0, blue: 0, green: 0, yellow: 0 };
      knockedOutHousesRef.current = { red: false, blue: false, green: false, yellow: false };
      pendingPostKnockoutHomeRef.current = false;
      const players = overridePlayers ?? activePlayers;
      const effectiveMode = overridePlayMode ?? playMode;
      const effectiveRule = effectiveMode === 'COMPUTER' ? computerRuleModeRef.current : 'NORMAL';
      const initialBlocked =
        effectiveMode === 'COMPUTER' && effectiveRule === 'BLOCK' ? [...players] : [];
      if (overridePlayMode) setPlayMode(overridePlayMode);
      if (overridePassStyle) setPassPlayStyle(overridePassStyle);
      setActivePlayers(players);
      blockedHomeColorsRef.current = initialBlocked;
      setBlockedHomeColors(initialBlocked);
      setBreakingBlockColors([]);
      setShowBlockHint(false);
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
    [activePlayers, clearAllTimers, playMode]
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

      const maxProgress = getMaxProgressForColor(player, blockedHomeColorsRef.current);
      const validRemainingIds = getValidTokenIdsForRolls(
        nextTokens,
        player,
        remainingRolls,
        maxProgress
      );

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
          const wasHomeBlocked = blockedHomeColorsRef.current.includes(player);
          if (wasHomeBlocked) {
            const nextBlocked = blockedHomeColorsRef.current.filter((c) => c !== player);
            blockedHomeColorsRef.current = nextBlocked;
            setBlockedHomeColors(nextBlocked);
          }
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
                if (wasHomeBlocked) {
                  soundEngine.playBlockBreak();
                  setBreakingBlockColors((prev) =>
                    prev.includes(player) ? prev : [...prev, player]
                  );
                  schedule(() => {
                    if (gameSessionRef.current !== sessionId) return;
                    setBreakingBlockColors((prev) => prev.filter((c) => c !== player));
                  }, 1250);
                }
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
      currentPendingRolls: number[],
      forcedRollValue?: number
    ) => {
      if (gameState !== 'PLAYING') return;
      const sessionId = gameSessionRef.current;

      setTokenChooser(null);
      setTurnPhase('ROLLING');
      soundEngine.playDiceRoll();

      const finalRoll =
        typeof forcedRollValue === 'number'
          ? forcedRollValue
          : rollSmartDice({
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

        const maxProgress = getMaxProgressForColor(player, blockedHomeColorsRef.current);
        const validIds = getValidTokenIdsForRolls(
          currentTokens,
          player,
          nextPending,
          maxProgress
        );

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

  // Automatic turn trigger for AI bot players (ONLY in COMPUTER mode)
  useEffect(() => {
    if (gameState !== 'PLAYING' || showExitConfirm) return;
    if (playMode !== 'COMPUTER') return;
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
      const isHomeBlocked = blockedHomeColors.includes(activePlayer);
      const shouldRollBeforeMoving =
        canRollAgain &&
        shouldBotRollAgain(
          tokens,
          activePlayer,
          pendingRolls,
          consecutiveSixes,
          isPartnerMode,
          isHomeBlocked
        );

      if (shouldRollBeforeMoving) {
        const id = schedule(() => {
          if (gameSessionRef.current !== sessionId) return;
          performRoll(activePlayer, tokens, consecutiveSixes, pendingRolls);
        }, 480);
        return () => window.clearTimeout(id);
      }

      const bestMove = chooseBotMove(
        tokens,
        activePlayer,
        pendingRolls,
        isPartnerMode,
        isHomeBlocked
      );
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
    blockedHomeColors,
    canRollAgain,
    consecutiveSixes,
    executeTokenMove,
    gameState,
    isHumanPlayer,
    isPartnerMode,
    pendingRolls,
    playMode,
    performRoll,
    schedule,
    showExitConfirm,
    tokens,
    turnPhase,
  ]);

  const dispatchTokenMove = useCallback(
    (tokenId: string, rollValue: number) => {
      if (playMode === 'WIFI_FRIENDS') {
        const now = Date.now();
        if (now - lanActionCooldownRef.current < 160) return;
        lanActionCooldownRef.current = now;

        if (wifiIsHost) {
          const seq = ++lanSeqRef.current;
          processedLanSeqRef.current.add(seq);
          void localWifiManager.send(
            {
              type: 'MOVE_EXEC',
              matchId: lanMatchIdRef.current,
              seq,
              playerColor: activePlayer,
              tokenId,
              rollValue,
            },
            profile.playerId,
            wifiHostPlayerId
          );
          executeTokenMove(
            tokenId,
            rollValue,
            activePlayer,
            tokens,
            pendingRolls,
            canRollAgain,
            gameSessionRef.current
          );
        } else {
          void localWifiManager.send(
            {
              type: 'MOVE_INTENT',
              playerColor: activePlayer,
              playerId: profile.playerId,
              tokenId,
              rollValue,
            },
            profile.playerId,
            wifiHostPlayerId
          );
        }
        return;
      }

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
      pendingRolls,
      playMode,
      profile.playerId,
      tokens,
      wifiHostPlayerId,
      wifiIsHost,
    ]
  );

  // Auto-move when a human house has ONLY ONE active token on the track eligible to move
  // (and no extra roll pending). When 2+ tokens have valid moves, keep manual choice active.
  useEffect(() => {
    if (gameState !== 'PLAYING' || showExitConfirm) return;
    if (!isHumanPlayer(activePlayer)) return;
    if (turnPhase !== 'WAIT_MOVE' || tokenChooser) return;

    const maxProgress = getMaxProgressForColor(activePlayer, blockedHomeColors);
    const autoTarget = getSingleAutoMoveTarget(
      tokens,
      activePlayer,
      pendingRolls,
      canRollAgain,
      maxProgress
    );
    if (!autoTarget) return;

    const sessionId = gameSessionRef.current;
    const id = schedule(() => {
      if (gameSessionRef.current !== sessionId) return;
      dispatchTokenMove(autoTarget.tokenId, autoTarget.rollValue);
    }, 260);

    return () => window.clearTimeout(id);
  }, [
    activePlayer,
    blockedHomeColors,
    canRollAgain,
    dispatchTokenMove,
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
    const maxProgress = getMaxProgressForColor(activePlayer, blockedHomeColors);
    return getValidTokenIdsForRolls(tokens, activePlayer, pendingRolls, maxProgress);
  }, [activePlayer, blockedHomeColors, gameState, pendingRolls, tokens, turnPhase]);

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
    if (playMode === 'WIFI_FRIENDS') {
      const now = Date.now();
      if (now - lanActionCooldownRef.current < 180) return;
      lanActionCooldownRef.current = now;

      if (wifiIsHost) {
        const finalRoll = rollSmartDice({
          tokens,
          color: activePlayer,
          hasRolledFirstSix: hasRolledFirstSixRef.current[activePlayer],
          yardNoSixStreak: yardNoSixStreakRef.current[activePlayer],
          generalNoSixStreak: generalNoSixStreakRef.current[activePlayer],
          currentSixes: consecutiveSixes,
          currentPendingCount: pendingRolls.length,
        });
        const seq = ++lanSeqRef.current;
        processedLanSeqRef.current.add(seq);
        void localWifiManager.send(
          {
            type: 'DICE_RESULT',
            matchId: lanMatchIdRef.current,
            seq,
            playerColor: activePlayer,
            rollValue: finalRoll,
          },
          profile.playerId,
          wifiHostPlayerId
        );
        performRoll(activePlayer, tokens, consecutiveSixes, pendingRolls, finalRoll);
      } else {
        void localWifiManager.send(
          {
            type: 'ROLL_INTENT',
            playerColor: activePlayer,
            playerId: profile.playerId,
          },
          profile.playerId,
          wifiHostPlayerId
        );
      }
      return;
    }

    performRoll(activePlayer, tokens, consecutiveSixes, pendingRolls);
  }, [
    activePlayer,
    canHumanRollNow,
    consecutiveSixes,
    pendingRolls,
    performRoll,
    playMode,
    profile.playerId,
    tokens,
    wifiHostPlayerId,
    wifiIsHost,
  ]);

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

      const maxProgress = getMaxProgressForColor(activePlayer, blockedHomeColors);
      const validRolls = getValidRollsForToken(clickedToken, pendingRolls, maxProgress);
      if (validRolls.length === 0) return;

      if (validRolls.length === 1) {
        setTokenChooser(null);
        dispatchTokenMove(tokenId, validRolls[0]);
        return;
      }

      setTokenChooser((prev) =>
        prev?.tokenId === tokenId ? null : { tokenId, options: validRolls }
      );
    },
    [
      activePlayer,
      blockedHomeColors,
      dispatchTokenMove,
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
      dispatchTokenMove(tokenId, rollValue);
    },
    [
      activePlayer,
      dispatchTokenMove,
      gameState,
      isHumanPlayer,
      showExitConfirm,
      turnPhase,
    ]
  );

  // Keep fresh message handler for local Wi-Fi / Hotspot LAN transport
  wifiMessageHandlerRef.current = (msg: LanMessage) => {
    if (msg.type === 'HELLO') {
      wifiPeersRef.current = {
        ...wifiPeersRef.current,
        [msg.playerId]: {
          name: msg.playerName || 'Friend',
          ip: wifiPeersRef.current[msg.playerId]?.ip || 'LAN',
        },
      };
      setWifiDiscoveredPeers({ ...wifiPeersRef.current });
      setWifiConnectedIds((prev) =>
        prev.includes(msg.playerId) ? prev : [...prev, msg.playerId]
      );
      if (wifiIsHost) {
        const rosterPeers: SeatIdentity[] = [
          { playerId: profile.playerId, name: profile.name },
          ...Object.entries(wifiPeersRef.current).map(([pid, info]) => ({
            playerId: pid,
            name: info.name,
          })),
        ];
        void localWifiManager.send(
          { type: 'ROSTER', peers: rosterPeers },
          profile.playerId,
          wifiHostPlayerId
        );
      }
      return;
    }

    if (msg.type === 'ROSTER') {
      const mergedPeers = { ...wifiPeersRef.current };
      const connectedBatch: string[] = [];
      msg.peers.forEach((p) => {
        if (!p.playerId || p.playerId === profile.playerId) return;
        mergedPeers[p.playerId] = {
          name: p.name || 'Friend',
          ip: mergedPeers[p.playerId]?.ip || 'LAN',
        };
        connectedBatch.push(p.playerId);
      });
      wifiPeersRef.current = mergedPeers;
      setWifiDiscoveredPeers(mergedPeers);
      setWifiConnectedIds((prev) => Array.from(new Set([...prev, ...connectedBatch])));
      return;
    }

    if (msg.type === 'START_MATCH_REQUEST') {
      if (!wifiIsHost || gameState !== 'TITLE_MENU') return;
      const resolvedSeats: Partial<Record<PlayerColor, SeatIdentity>> = {};
      msg.players.forEach((color, idx) => {
        const seat = msg.seatAssignments[color];
        if (!seat) return;
        resolvedSeats[color] = {
          playerId: seat.playerId,
          name:
            seat.playerId === profile.playerId
              ? profile.name
              : wifiDiscoveredPeers[seat.playerId]?.name || seat.name || `Friend ${idx + 1}`,
        };
      });

      lanMatchIdRef.current = msg.matchId;
      lanSeqRef.current = 0;
      processedLanSeqRef.current.clear();
      setSelectedPlayerCount(msg.playerCount);
      setWifiSeatIdentities(resolvedSeats);
      const localEntry = Object.entries(resolvedSeats).find(
        ([, seat]) => seat?.playerId === profile.playerId
      );
      setWifiLocalColor((localEntry?.[0] as PlayerColor | undefined) ?? 'red');
      setTokenStyle(msg.tokenStyle);
      setWifiStatusText('');
      setActiveMatchStake(0);

      void localWifiManager.send(
        {
          type: 'MATCH_START',
          matchId: msg.matchId,
          playerCount: msg.playerCount,
          players: msg.players,
          seatAssignments: resolvedSeats,
          tokenStyle: msg.tokenStyle,
        },
        profile.playerId,
        wifiHostPlayerId
      );

      soundEngine.playRelease();
      resetGame('PLAYING', msg.players, 'WIFI_FRIENDS', 'INDIVIDUAL');
      return;
    }

    if (msg.type === 'MATCH_START') {
      lanMatchIdRef.current = msg.matchId;
      lanSeqRef.current = 0;
      processedLanSeqRef.current.clear();
      setSelectedPlayerCount(msg.playerCount);
      setWifiSeatIdentities(msg.seatAssignments);
      const localEntry = Object.entries(msg.seatAssignments).find(
        ([, seat]) => seat?.playerId === profile.playerId
      );
      setWifiLocalColor((localEntry?.[0] as PlayerColor | undefined) ?? 'red');
      setTokenStyle(msg.tokenStyle);
      setWifiStatusText('');
      setActiveMatchStake(0);
      soundEngine.playRelease();
      resetGame('PLAYING', msg.players, 'WIFI_FRIENDS', 'INDIVIDUAL');
      return;
    }

    if (msg.type === 'ROLL_INTENT') {
      if (gameState !== 'PLAYING' || playMode !== 'WIFI_FRIENDS' || !wifiIsHost) return;
      if (msg.playerColor !== activePlayer) return;
      if (turnPhase !== 'WAIT_ROLL' && !(turnPhase === 'WAIT_MOVE' && canRollAgain)) return;
      const expectedId = wifiSeatIdentities[msg.playerColor]?.playerId;
      if (expectedId && msg.playerId !== expectedId) return;

      const finalRoll = rollSmartDice({
        tokens,
        color: msg.playerColor,
        hasRolledFirstSix: hasRolledFirstSixRef.current[msg.playerColor],
        yardNoSixStreak: yardNoSixStreakRef.current[msg.playerColor],
        generalNoSixStreak: generalNoSixStreakRef.current[msg.playerColor],
        currentSixes: consecutiveSixes,
        currentPendingCount: pendingRolls.length,
      });
      const seq = ++lanSeqRef.current;
      processedLanSeqRef.current.add(seq);
      void localWifiManager.send(
        {
          type: 'DICE_RESULT',
          matchId: lanMatchIdRef.current,
          seq,
          playerColor: msg.playerColor,
          rollValue: finalRoll,
        },
        profile.playerId,
        wifiHostPlayerId
      );
      performRoll(msg.playerColor, tokens, consecutiveSixes, pendingRolls, finalRoll);
      return;
    }

    if (msg.type === 'DICE_RESULT') {
      if (gameState !== 'PLAYING' || playMode !== 'WIFI_FRIENDS') return;
      if (msg.matchId !== lanMatchIdRef.current) return;
      if (processedLanSeqRef.current.has(msg.seq)) return;
      processedLanSeqRef.current.add(msg.seq);
      performRoll(msg.playerColor, tokens, consecutiveSixes, pendingRolls, msg.rollValue);
      return;
    }

    if (msg.type === 'MOVE_INTENT') {
      if (gameState !== 'PLAYING' || playMode !== 'WIFI_FRIENDS' || !wifiIsHost) return;
      if (msg.playerColor !== activePlayer || turnPhase !== 'WAIT_MOVE') return;
      const expectedId = wifiSeatIdentities[msg.playerColor]?.playerId;
      if (expectedId && msg.playerId !== expectedId) return;
      if (!pendingRolls.includes(msg.rollValue)) return;
      const targetTok = tokens.find((t) => t.id === msg.tokenId);
      if (!targetTok || targetTok.color !== msg.playerColor) return;

      const seq = ++lanSeqRef.current;
      processedLanSeqRef.current.add(seq);
      void localWifiManager.send(
        {
          type: 'MOVE_EXEC',
          matchId: lanMatchIdRef.current,
          seq,
          playerColor: msg.playerColor,
          tokenId: msg.tokenId,
          rollValue: msg.rollValue,
        },
        profile.playerId,
        wifiHostPlayerId
      );
      executeTokenMove(
        msg.tokenId,
        msg.rollValue,
        msg.playerColor,
        tokens,
        pendingRolls,
        canRollAgain,
        gameSessionRef.current
      );
      return;
    }

    if (msg.type === 'MOVE_EXEC') {
      if (gameState !== 'PLAYING' || playMode !== 'WIFI_FRIENDS') return;
      if (msg.matchId !== lanMatchIdRef.current) return;
      if (processedLanSeqRef.current.has(msg.seq)) return;
      processedLanSeqRef.current.add(msg.seq);
      executeTokenMove(
        msg.tokenId,
        msg.rollValue,
        msg.playerColor,
        tokens,
        pendingRolls,
        canRollAgain,
        gameSessionRef.current
      );
      return;
    }

    if (msg.type === 'REMATCH_REQUEST') {
      if (playMode !== 'WIFI_FRIENDS' || !wifiIsHost) return;
      const newMatchId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      lanMatchIdRef.current = newMatchId;
      lanSeqRef.current = 0;
      processedLanSeqRef.current.clear();
      void localWifiManager.send(
        { type: 'REMATCH', matchId: newMatchId },
        profile.playerId,
        wifiHostPlayerId
      );
      resetGame('PLAYING');
      return;
    }

    if (msg.type === 'REMATCH') {
      if (playMode !== 'WIFI_FRIENDS') return;
      lanMatchIdRef.current = msg.matchId;
      lanSeqRef.current = 0;
      processedLanSeqRef.current.clear();
      resetGame('PLAYING');
      return;
    }

    if (msg.type === 'EXIT_MATCH') {
      if (playMode === 'WIFI_FRIENDS' && gameState !== 'TITLE_MENU') {
        if (wifiIsHost) {
          void localWifiManager.send(
            { type: 'EXIT_MATCH', playerId: msg.playerId },
            profile.playerId,
            wifiHostPlayerId
          );
        }
        setWifiStatusText(`Player ${msg.playerId} left the match.`);
        resetGame('TITLE_MENU');
      }
    }
  };

  const wifiTargetKey = wifiValidTargetIds.join(',');
  const shouldRunLan =
    (gameState === 'TITLE_MENU' && menuStep === 'WIFI_IDS') ||
    (gameState !== 'TITLE_MENU' && playMode === 'WIFI_FRIENDS');

  // Start/maintain server-free local Wi-Fi / hotspot session when in WIFI_IDS or active WIFI_FRIENDS match
  useEffect(() => {
    if (!shouldRunLan) {
      void localWifiManager.stop();
      return;
    }

    let cancelled = false;

    const bootLan = async () => {
      let myId = profileRef.current.playerId;
      if (!myId) {
        const info = await ensureDevicePlayerId();
        if (cancelled) return;
        myId = info.playerId;
        setProfile((prev) => ({ ...prev, playerId: myId }));
        if (info.localIp) setWifiLocalIp(info.localIp);
      } else {
        const net = await getDeviceNetworkInfo();
        if (!cancelled && net.localIp) {
          setWifiLocalIp(net.localIp);
        }
      }

      const targets = wifiTargetKey ? wifiTargetKey.split(',') : [];
      const participants = Array.from(new Set([myId, ...targets])).sort();
      const computedHostId = participants[0] || myId;
      const amHost = computedHostId === myId;

      setWifiStatusText(
        targets.length === 0
          ? 'Enter your friend Player IDs on the same Wi-Fi or Hotspot.'
          : amHost
            ? 'Hosting over local Wi-Fi/Hotspot — waiting for friends...'
            : `Looking for Host (${computedHostId}) on Wi-Fi/Hotspot...`
      );

      try {
        const started = await localWifiManager.start(
          {
            playerId: myId,
            playerName: profileRef.current.name,
            hostPlayerId: computedHostId,
            isHost: amHost,
            targetIds: targets,
            manualHostIp: wifiManualHostIp.trim() || undefined,
          },
          {
            onPeerDiscovered: (peer) => {
              if (cancelled || !peer.playerId) return;
              wifiPeersRef.current = {
                ...wifiPeersRef.current,
                [peer.playerId]: { name: peer.playerName || 'Friend', ip: peer.ip },
              };
              setWifiDiscoveredPeers({ ...wifiPeersRef.current });
              setWifiConnectedIds((prev) =>
                prev.includes(peer.playerId) ? prev : [...prev, peer.playerId]
              );
            },
            onPeerDisconnected: (pid) => {
              if (cancelled) return;
              setWifiConnectedIds((prev) => prev.filter((id) => id !== pid));
            },
            onHostConnected: (hostIp) => {
              if (cancelled) return;
              if (computedHostId && computedHostId !== myId) {
                setWifiConnectedIds((prev) =>
                  prev.includes(computedHostId) ? prev : [...prev, computedHostId]
                );
              }
              setWifiStatusText(`Connected (${hostIp})! Any player can tap Start Match.`);
            },
            onMessage: (msg) => {
              if (!cancelled) {
                wifiMessageHandlerRef.current(msg);
              }
            },
            onError: (errMsg) => {
              if (!cancelled && errMsg) {
                setWifiStatusText(errMsg);
              }
            },
          }
        );

        if (!cancelled && started.localIp) {
          setWifiLocalIp(started.localIp);
        }
      } catch {
        if (!cancelled) {
          setWifiStatusText('Turn on Wi-Fi or connect phones to the same Hotspot.');
        }
      }
    };

    void bootLan();

    return () => {
      cancelled = true;
    };
  }, [
    shouldRunLan,
    profile.playerId,
    wifiManualHostIp,
    wifiSessionBump,
    wifiTargetKey,
  ]);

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

  const boardRotationDeg = useMemo(
    () =>
      playMode === 'WIFI_FRIENDS' && wifiLocalColor
        ? getBoardRotationForBottomColor(wifiLocalColor)
        : 0,
    [playMode, wifiLocalColor]
  );

  const cornerColors = useMemo(
    () => getCornerColorsForRotation(boardRotationDeg),
    [boardRotationDeg]
  );

  const cameraTransform = useMemo(() => {
    if (celebrationState && celebrationState.stage !== 'ZOOM_OUT') {
      return 'perspective(900px) rotateX(20deg) scale(2.15) translate3d(0%, 0%, 0)';
    }

    if (!battleState || battleState.stage === 'ZOOM_OUT') {
      return undefined;
    }
    const rotatedClash = rotateBoardPoint(
      battleState.clashPoint.x,
      battleState.clashPoint.y,
      boardRotationDeg
    );
    const nx = (rotatedClash.x + 0.68) / 16.36;
    const ny = (rotatedClash.y + 0.68) / 16.36;
    const tx = ((0.5 - nx) * 100).toFixed(2);
    const ty = ((0.5 - ny) * 100).toFixed(2);

    if (battleState.stage === 'RETREAT') {
      return 'perspective(950px) rotateX(10deg) scale(1.12) translate3d(0%, 0%, 0)';
    }

    return `perspective(900px) rotateX(20deg) scale(2.15) translate3d(${tx}%, ${ty}%, 0)`;
  }, [battleState, boardRotationDeg, celebrationState]);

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
          computerRuleMode={computerRuleMode}
          tokenStyle={tokenStyle}
          stakeAmount={stakeAmount}
          muted={muted}
          profile={profile}
          wifiFriendIds={wifiFriendIds}
          wifiConnectedIds={wifiConnectedIds}
          wifiDiscoveredPeers={wifiDiscoveredPeers}
          wifiLocalIp={wifiLocalIp}
          wifiHostPlayerId={wifiHostPlayerId}
          wifiManualHostIp={wifiManualHostIp}
          wifiIsHost={wifiIsHost}
          wifiStatusText={wifiStatusText}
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
          onOpenWifiFriends={() => {
            soundEngine.playHop(1);
            setPlayMode('WIFI_FRIENDS');
            setPassPlayStyle('INDIVIDUAL');
            setSelectedPlayerCount(2);
            setWifiStatusText('');
            setMenuStep('PASS_PLAYERS');
          }}
          onChangeMenuStep={setMenuStep}
          onChangePassStyle={setPassPlayStyle}
          onSelectPlayerCount={setSelectedPlayerCount}
          onSelectTokenStyle={setTokenStyle}
          onChangeStake={setStakeAmount}
          onConfirmPlayerCount={async () => {
            if (playMode === 'COMPUTER') {
              soundEngine.playHop(1);
              setMenuStep('COMPUTER_RULE');
              return;
            }
            soundEngine.playHop(1);
            if (playMode === 'WIFI_FRIENDS') {
              if (!profileRef.current.playerId) {
                const info = await ensureDevicePlayerId();
                setProfile((prev) => ({ ...prev, playerId: info.playerId }));
                if (info.localIp) setWifiLocalIp(info.localIp);
              }
              setMenuStep('WIFI_IDS');
              return;
            }
            setMenuStep('PASS_TOKENS');
          }}
          onBackFromPlayers={() =>
            setMenuStep(
              playMode === 'COMPUTER' || playMode === 'WIFI_FRIENDS' ? 'MAIN_MODE' : 'PASS_STYLE'
            )
          }
          onChangeComputerRuleMode={setComputerRuleMode}
          onConfirmComputerRule={() =>
            startMatch('COMPUTER', 'INDIVIDUAL', selectedPlayerCount)
          }
          onBackFromComputerRule={() => setMenuStep('PASS_PLAYERS')}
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
          onChangeWifiFriendId={(index, value) => {
            setWifiFriendIds((prev) => {
              const next = [...prev];
              next[index] = value;
              return next;
            });
          }}
          onChangeWifiManualIp={setWifiManualHostIp}
          onReconnectWifi={() => {
            setWifiSessionBump((n) => n + 1);
          }}
          onConfirmWifiStart={() => {
            const needed = selectedPlayerCount - 1;
            const entered = wifiFriendIds.slice(0, needed).map((id) => id.trim());
            if (entered.some((id) => id.length < 4)) {
              setWifiStatusText(`Please enter all ${needed} friend Player ID(s).`);
              return;
            }
            if (entered.includes(profile.playerId) || new Set(entered).size !== entered.length) {
              setWifiStatusText('Each player must have a unique Player ID.');
              return;
            }
            const missingPeers = entered.filter(
              (id) => !wifiConnectedIds.includes(id) && !wifiDiscoveredPeers[id]
            );
            if (missingPeers.length > 0) {
              setWifiStatusText(
                `Waiting for friend ID(s): ${missingPeers.join(', ')} on same Wi-Fi/Hotspot.`
              );
              setWifiSessionBump((n) => n + 1);
              return;
            }

            const players = getPlayersForSetup(selectedPlayerCount);
            const seatAssignments: Partial<Record<PlayerColor, SeatIdentity>> = {};
            wifiParticipantIds.forEach((pid, idx) => {
              const color = players[idx];
              if (!color) return;
              seatAssignments[color] = {
                playerId: pid,
                name:
                  pid === profile.playerId
                    ? profile.name
                    : wifiDiscoveredPeers[pid]?.name || `Friend ${idx + 1}`,
              };
            });

            const matchId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

            if (!wifiIsHost) {
              setWifiStatusText('Starting match on connected devices...');
              void localWifiManager.send(
                {
                  type: 'START_MATCH_REQUEST',
                  matchId,
                  requesterId: profile.playerId,
                  playerCount: selectedPlayerCount,
                  players,
                  seatAssignments,
                  tokenStyle,
                },
                profile.playerId,
                wifiHostPlayerId
              );
              return;
            }

            lanMatchIdRef.current = matchId;
            lanSeqRef.current = 0;
            processedLanSeqRef.current.clear();

            const mySeatEntry = Object.entries(seatAssignments).find(
              ([, seat]) => seat?.playerId === profile.playerId
            );
            setWifiSeatIdentities(seatAssignments);
            setWifiLocalColor((mySeatEntry?.[0] as PlayerColor | undefined) ?? 'red');

            void localWifiManager.send(
              {
                type: 'MATCH_START',
                matchId,
                playerCount: selectedPlayerCount,
                players,
                seatAssignments,
                tokenStyle,
              },
              profile.playerId,
              wifiHostPlayerId
            );

            soundEngine.playRelease();
            setActiveMatchStake(0);
            resetGame('PLAYING', players, 'WIFI_FRIENDS', 'INDIVIDUAL');
          }}
          onBackFromWifiIds={() => setMenuStep('PASS_PLAYERS')}
          onToggleMute={toggleMute}
          onSaveProfile={async (name) => {
            const info = await ensureDevicePlayerId();
            if (info.localIp) setWifiLocalIp(info.localIp);
            setProfile((prev) => ({
              ...prev,
              name,
              playerId: info.playerId,
              profileSet: true,
            }));
          }}
          onClaimBonusCoins={(amount) => {
            soundEngine.playCoinGain();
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
              className="fixed top-[max(10px,env(safe-area-inset-top))] right-[max(10px,env(safe-area-inset-right))] z-30 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-white/90 bg-gradient-to-b from-[#EF4444] to-[#C81D23] text-white shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            >
              <X className="h-4 w-4 stroke-[2.75]" />
            </button>
          )}

          {/* Centered Game Arena sized to preserve exact screenshot proportions across viewports */}
          <div className="relative z-10 mt-4 sm:mt-6 flex w-[min(92vw,60dvh,490px)] flex-col items-center gap-[clamp(10px,2dvh,16px)]">
            {/* Top Dice Row: Rotated per device so local home sits at Bottom-Left */}
            <div
              className="relative flex w-full items-center justify-between px-[1%] transition-opacity duration-250"
              style={{ opacity: isCameraZoomed ? 0.12 : 1 }}
            >
              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes(cornerColors.topLeft) ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color={cornerColors.topLeft}
                  value={diceValues[cornerColors.topLeft]}
                  isActive={gameState === 'PLAYING' && activePlayer === cornerColors.topLeft}
                  isHumanTurn={
                    gameState === 'PLAYING' &&
                    activePlayer === cornerColors.topLeft &&
                    isHumanPlayer(cornerColors.topLeft)
                  }
                  isRolling={activePlayer === cornerColors.topLeft && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === cornerColors.topLeft && canHumanRollNow}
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
                    onClick={() => {
                      if (playMode === 'WIFI_FRIENDS') {
                        if (wifiIsHost) {
                          const newMatchId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
                          lanMatchIdRef.current = newMatchId;
                          lanSeqRef.current = 0;
                          processedLanSeqRef.current.clear();
                          void localWifiManager.send(
                            { type: 'REMATCH', matchId: newMatchId },
                            profile.playerId,
                            wifiHostPlayerId
                          );
                        } else {
                          void localWifiManager.send(
                            { type: 'REMATCH_REQUEST', playerId: profile.playerId },
                            profile.playerId,
                            wifiHostPlayerId
                          );
                          return;
                        }
                      }
                      resetGame('PLAYING');
                    }}
                    aria-label="Restart match"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/35 text-white/85 transition-colors hover:bg-slate-950/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  {playMode === 'WIFI_FRIENDS' && wifiLocalColor && (
                    <span className="rounded-full bg-slate-950/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#FEF08A]">
                      You: {wifiLocalColor}
                    </span>
                  )}
                  {playMode === 'COMPUTER' && computerRuleMode === 'BLOCK' && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playHop(1);
                        setShowBlockHint((v) => !v);
                      }}
                      aria-label="Block rule status"
                      className={[
                        'flex h-9 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-extrabold shadow-md transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300',
                        blockedHomeColors.includes('red')
                          ? 'border-amber-300/90 bg-gradient-to-b from-[#DC2626] to-[#991B1B] text-[#FEF08A]'
                          : 'border-emerald-300/90 bg-gradient-to-b from-[#22C55E] to-[#15803D] text-white',
                      ].join(' ')}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {blockedHomeColors.includes('red') ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Block</span>
                        </>
                      ) : (
                        <>
                          <LockOpen className="h-3.5 w-3.5" />
                          <span>Open</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes(cornerColors.topRight) ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color={cornerColors.topRight}
                  value={diceValues[cornerColors.topRight]}
                  isActive={gameState === 'PLAYING' && activePlayer === cornerColors.topRight}
                  isHumanTurn={
                    gameState === 'PLAYING' &&
                    activePlayer === cornerColors.topRight &&
                    isHumanPlayer(cornerColors.topRight)
                  }
                  isRolling={activePlayer === cornerColors.topRight && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === cornerColors.topRight && canHumanRollNow}
                  onRoll={handleHumanRoll}
                />
              </div>
            </div>

            {gameState === 'PLAYING' &&
              playMode === 'COMPUTER' &&
              computerRuleMode === 'BLOCK' &&
              showBlockHint && (
                <div
                  className="pointer-events-auto -mt-1.5 rounded-full border border-[#FACC15]/70 bg-slate-950/85 px-3 py-1 text-center text-[11px] font-bold text-[#FEF08A] shadow-lg"
                  role="status"
                >
                  {blockedHomeColors.includes('red')
                    ? 'Block active: Capture 1 opponent token to open your home path!'
                    : 'Block broken! Your home path is now open.'}
                </div>
              )}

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
                boardRotationDeg={boardRotationDeg}
                cameraTransform={cameraTransform}
                hiddenTokenIds={hiddenBoardTokenIds}
                retreatingTokenIds={
                  battleState?.stage === 'RETREAT' ? battleState.capturedTokenIds : undefined
                }
                retreatStepMs={battleState?.retreatStepMs}
                houseEmojis={houseEmojis}
                blockedColors={
                  playMode === 'COMPUTER' && computerRuleMode === 'BLOCK'
                    ? blockedHomeColors
                    : undefined
                }
                breakingBlockColors={breakingBlockColors}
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

            {/* Bottom Dice Row: Local Player's Corner at Bottom-Left & Next Counter-Clockwise Corner at Bottom-Right */}
            <div
              className="flex w-full items-center justify-between px-[1%] transition-opacity duration-250"
              style={{ opacity: isCameraZoomed ? 0.12 : 1 }}
            >
              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes(cornerColors.bottomLeft) ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color={cornerColors.bottomLeft}
                  value={diceValues[cornerColors.bottomLeft]}
                  isActive={gameState === 'PLAYING' && activePlayer === cornerColors.bottomLeft}
                  isHumanTurn={
                    gameState === 'PLAYING' &&
                    activePlayer === cornerColors.bottomLeft &&
                    isHumanPlayer(cornerColors.bottomLeft)
                  }
                  isRolling={activePlayer === cornerColors.bottomLeft && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === cornerColors.bottomLeft && canHumanRollNow}
                  onRoll={handleHumanRoll}
                />
              </div>
              <div
                className="transition-opacity duration-200"
                style={{
                  opacity: !activePlayers.includes(cornerColors.bottomRight) ? 0.35 : 1,
                }}
              >
                <CornerDice
                  color={cornerColors.bottomRight}
                  value={diceValues[cornerColors.bottomRight]}
                  isActive={gameState === 'PLAYING' && activePlayer === cornerColors.bottomRight}
                  isHumanTurn={
                    gameState === 'PLAYING' &&
                    activePlayer === cornerColors.bottomRight &&
                    isHumanPlayer(cornerColors.bottomRight)
                  }
                  isRolling={activePlayer === cornerColors.bottomRight && turnPhase === 'ROLLING'}
                  canRoll={activePlayer === cornerColors.bottomRight && canHumanRollNow}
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
                Yaaron Ki Ludo · {APP_VERSION}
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
                  if (playMode === 'WIFI_FRIENDS') {
                    void localWifiManager.send(
                      { type: 'EXIT_MATCH', playerId: profile.playerId },
                      profile.playerId,
                      wifiHostPlayerId
                    );
                  }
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
          winnerName={playMode === 'WIFI_FRIENDS' ? wifiSeatIdentities[winner]?.name : undefined}
          isPartnerMode={isPartnerMode}
          playMode={playMode}
          stats={stats}
          coinSettlement={playMode === 'COMPUTER' ? coinSettlement : null}
          canAffordReplay={playMode === 'COMPUTER' ? profile.coins >= activeMatchStake : true}
          onPlayAgain={() => {
            if (playMode === 'WIFI_FRIENDS') {
              if (wifiIsHost) {
                const newMatchId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
                lanMatchIdRef.current = newMatchId;
                lanSeqRef.current = 0;
                processedLanSeqRef.current.clear();
                void localWifiManager.send(
                  { type: 'REMATCH', matchId: newMatchId },
                  profile.playerId,
                  wifiHostPlayerId
                );
                resetGame('PLAYING');
              } else {
                void localWifiManager.send(
                  { type: 'REMATCH_REQUEST', playerId: profile.playerId },
                  profile.playerId,
                  wifiHostPlayerId
                );
              }
              return;
            }
            if (playMode !== 'COMPUTER' || profile.coins >= activeMatchStake) {
              resetGame('PLAYING');
            } else {
              resetGame('TITLE_MENU');
              setMenuStep('PASS_PLAYERS');
            }
          }}
          onGoHome={() => {
            if (playMode === 'WIFI_FRIENDS') {
              void localWifiManager.send(
                { type: 'EXIT_MATCH', playerId: profile.playerId },
                profile.playerId,
                wifiHostPlayerId
              );
            }
            resetGame('TITLE_MENU');
          }}
        />
      )}
    </main>
  );
}
