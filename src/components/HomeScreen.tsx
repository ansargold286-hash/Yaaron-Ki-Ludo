import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Crown,
  Plus,
  Settings,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { APP_VERSION, ComputerRuleMode, TokenStyle } from '../game/ludoConfig';
import { CoinPlusModal } from './CoinPlusModal';
import { PassPlayFlowScreens } from './PassPlayFlowScreens';

type PassPlayStyle = 'INDIVIDUAL' | 'PARTNER';
type MenuStep =
  | 'MAIN_MODE'
  | 'PASS_STYLE'
  | 'PASS_PLAYERS'
  | 'COMPUTER_RULE'
  | 'PASS_TOKENS'
  | 'WIFI_IDS';
type PlayMode = 'COMPUTER' | 'PASS_N_PLAY' | 'WIFI_FRIENDS';
type HomeModal = 'SETTINGS' | 'RANKINGS' | 'MORE' | 'COINS' | 'SPIN_ROLLER' | 'PROFILE' | null;

export interface PlayerProfileStats {
  name: string;
  playerId: string;
  profileSet?: boolean;
  stars: number;
  coins: number;
  matchesPlayed: number;
  matchesWon: number;
  totalCaptures: number;
}

interface HomeScreenProps {
  menuStep: MenuStep;
  playMode: PlayMode;
  passPlayStyle: PassPlayStyle;
  selectedPlayerCount: 2 | 3 | 4;
  computerRuleMode: ComputerRuleMode;
  tokenStyle: TokenStyle;
  stakeAmount: number;
  muted: boolean;
  profile: PlayerProfileStats;
  wifiFriendIds: string[];
  wifiConnectedIds: string[];
  wifiDiscoveredPeers: Record<string, { name: string; ip: string }>;
  wifiLocalIp: string;
  wifiHostPlayerId: string;
  wifiManualHostIp: string;
  wifiIsHost: boolean;
  wifiStatusText: string;
  onSelectComputer: () => void;
  onOpenPassNPlay: () => void;
  onOpenWifiFriends: () => void;
  onChangeMenuStep: (step: MenuStep) => void;
  onChangePassStyle: (style: PassPlayStyle) => void;
  onSelectPlayerCount: (count: 2 | 3 | 4) => void;
  onSelectTokenStyle: (style: TokenStyle) => void;
  onChangeStake: (stake: number) => void;
  onConfirmPlayerCount: () => void;
  onBackFromPlayers: () => void;
  onChangeComputerRuleMode: (mode: ComputerRuleMode) => void;
  onConfirmComputerRule: () => void;
  onBackFromComputerRule: () => void;
  onConfirmTokenStyle: () => void;
  onBackFromTokens: () => void;
  onChangeWifiFriendId: (index: number, value: string) => void;
  onChangeWifiManualIp: (ip: string) => void;
  onReconnectWifi: () => void;
  onConfirmWifiStart: () => void;
  onBackFromWifiIds: () => void;
  onToggleMute: () => void;
  onSaveProfile: (name: string) => Promise<void>;
  onClaimBonusCoins: (amount: number) => void;
  onPlayClickSound: (step?: number) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  menuStep,
  playMode,
  passPlayStyle,
  selectedPlayerCount,
  computerRuleMode,
  tokenStyle,
  stakeAmount,
  muted,
  profile,
  wifiFriendIds,
  wifiConnectedIds,
  wifiDiscoveredPeers,
  wifiLocalIp,
  wifiHostPlayerId,
  wifiManualHostIp,
  wifiIsHost,
  wifiStatusText,
  onSelectComputer,
  onOpenPassNPlay,
  onOpenWifiFriends,
  onChangeMenuStep,
  onChangePassStyle,
  onSelectPlayerCount,
  onSelectTokenStyle,
  onChangeStake,
  onConfirmPlayerCount,
  onBackFromPlayers,
  onChangeComputerRuleMode,
  onConfirmComputerRule,
  onBackFromComputerRule,
  onConfirmTokenStyle,
  onBackFromTokens,
  onChangeWifiFriendId,
  onChangeWifiManualIp,
  onReconnectWifi,
  onConfirmWifiStart,
  onBackFromWifiIds,
  onToggleMute,
  onSaveProfile,
  onClaimBonusCoins,
  onPlayClickSound,
}) => {
  const [activeModal, setActiveModal] = useState<HomeModal>(null);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [nameError, setNameError] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const openModal = (modal: HomeModal) => {
    onPlayClickSound(1);
    if (modal === 'PROFILE' || modal === 'SETTINGS') {
      setNameDraft(profile.profileSet ? profile.name : profile.name === 'Player' ? '' : profile.name);
      setNameError('');
      setSavedFlash(false);
      setCopiedId(false);
    }
    setActiveModal(modal);
  };

  const handleCopyPlayerId = async () => {
    if (!profile.playerId) return;
    try {
      await navigator.clipboard?.writeText(profile.playerId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section
      aria-label="Yaaron Ki Ludo Home Screen"
      className="relative z-20 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, #1A7BFF 0%, #0944B5 38%, #03226B 74%, #011342 100%)',
      }}
    >
      {menuStep !== 'MAIN_MODE' ? (
        <PassPlayFlowScreens
          step={menuStep}
          playMode={playMode}
          passPlayStyle={passPlayStyle}
          selectedPlayerCount={selectedPlayerCount}
          computerRuleMode={computerRuleMode}
          tokenStyle={tokenStyle}
          stakeAmount={stakeAmount}
          profile={profile}
          wifiFriendIds={wifiFriendIds}
          wifiConnectedIds={wifiConnectedIds}
          wifiDiscoveredPeers={wifiDiscoveredPeers}
          wifiLocalIp={wifiLocalIp}
          wifiHostPlayerId={wifiHostPlayerId}
          wifiManualHostIp={wifiManualHostIp}
          wifiIsHost={wifiIsHost}
          wifiStatusText={wifiStatusText}
          onChangePassStyle={onChangePassStyle}
          onNextFromStyle={() => {
            onPlayClickSound(1);
            if (passPlayStyle === 'PARTNER') {
              onSelectPlayerCount(4);
              onChangeMenuStep('PASS_TOKENS');
            } else {
              onChangeMenuStep('PASS_PLAYERS');
            }
          }}
          onBackToHome={() => onChangeMenuStep('MAIN_MODE')}
          onSelectPlayerCount={onSelectPlayerCount}
          onChangeStake={onChangeStake}
          onConfirmPlayerCount={onConfirmPlayerCount}
          onBackFromPlayers={onBackFromPlayers}
          onChangeComputerRuleMode={onChangeComputerRuleMode}
          onConfirmComputerRule={onConfirmComputerRule}
          onBackFromComputerRule={onBackFromComputerRule}
          onSelectTokenStyle={onSelectTokenStyle}
          onConfirmTokenStyle={onConfirmTokenStyle}
          onBackFromTokens={onBackFromTokens}
          onChangeWifiFriendId={onChangeWifiFriendId}
          onChangeWifiManualIp={onChangeWifiManualIp}
          onReconnectWifi={onReconnectWifi}
          onConfirmWifiStart={onConfirmWifiStart}
          onBackFromWifiIds={onBackFromWifiIds}
          onOpenProfile={() => openModal('PROFILE')}
          onOpenCoins={() => openModal('COINS')}
          onPlayClickSound={onPlayClickSound}
        />
      ) : (
        <>
      {/* Royal Blue Sunburst Rays & Bokeh Atmosphere */}
      <svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="homeCenterBurst" cx="50%" cy="32%" r="58%">
            <stop offset="0%" stopColor="#6CE5FF" stopOpacity="0.65" />
            <stop offset="35%" stopColor="#1D7BFF" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#021547" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rayGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93E7FF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sunburst rays radiating behind LUDO crown */}
        <g transform="translate(215, 290)" opacity="0.55">
          {Array.from({ length: 16 }).map((_, idx) => {
            const angle = idx * 22.5;
            return (
              <polygon
                key={idx}
                points="0,0 -22,-360 22,-360"
                fill="url(#rayGrad)"
                transform={`rotate(${angle})`}
              />
            );
          })}
        </g>

        <rect width="430" height="932" fill="url(#homeCenterBurst)" />

        {/* Subtle Embossed Left & Right Royal Crowns */}
        <g transform="translate(36, 148) rotate(-10)" opacity="0.13" fill="#7DD3FC">
          <path d="M 0 32 L -4 8 L 12 20 L 24 2 L 36 20 L 52 8 L 48 32 Z" />
          <rect x="2" y="34" width="44" height="7" rx="3" />
        </g>
        <g transform="translate(350, 148) rotate(10)" opacity="0.13" fill="#7DD3FC">
          <path d="M 0 32 L -4 8 L 12 20 L 24 2 L 36 20 L 52 8 L 48 32 Z" />
          <rect x="2" y="34" width="44" height="7" rx="3" />
        </g>

        {/* Soft sparkling bokeh particles */}
        {[
          [66, 226, 2.6, 0.7],
          [110, 200, 1.8, 0.5],
          [342, 212, 2.4, 0.65],
          [382, 254, 1.9, 0.55],
          [42, 312, 2.1, 0.45],
          [392, 336, 2.3, 0.5],
          [154, 128, 1.7, 0.5],
          [282, 118, 2.0, 0.55],
          [88, 466, 2.2, 0.4],
          [348, 472, 2.2, 0.4],
        ].map(([cx, cy, r, op], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill="#BAE6FD" opacity={op} />
        ))}
      </svg>

      {/* Main Responsive Vertical Mobile-First Container */}
      <div className="relative z-10 flex h-full w-full max-w-[440px] flex-col justify-between pt-[max(6px,env(safe-area-inset-top))] pb-0">
        {/* TOP HUD BAR: Player Avatar Pill (Left) + Coins Pill (Right) */}
        <header className="flex w-full items-center justify-between gap-1.5 px-2.5 pt-0.5">
          {/* Left Profile Pill */}
          <button
            type="button"
            onClick={() => openModal('PROFILE')}
            aria-label={`Player profile: ${profile.name}, ${profile.stars} stars`}
            className="group relative flex shrink-0 origin-left scale-[0.9] sm:scale-100 cursor-pointer items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full"
          >
            {/* Dark gold-rimmed capsule */}
            <div className="ml-5 flex h-[36px] min-w-[92px] flex-col justify-center rounded-r-full border-[1.8px] border-[#F5B82E] bg-gradient-to-b from-[#0C1D4A] to-[#050E26] pl-6.5 pr-3 text-left shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:brightness-110">
              <span
                className="max-w-[74px] truncate text-[12.5px] font-bold leading-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {profile.name}
              </span>
              <span className="flex items-center gap-1 text-[11px] font-bold leading-tight text-white tabular-nums">
                <Star className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" />
                <span>{profile.stars}</span>
              </span>
            </div>

            {/* Gold-framed circular avatar overlapping left */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2">
              {/* Tiny crown perched above avatar */}
              <svg
                viewBox="0 0 28 18"
                className="absolute -top-2 left-1/2 z-20 h-3 w-4.5 -translate-x-1/2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
                aria-hidden="true"
              >
                <path
                  d="M3 15 L1 4 L9 10 L14 1 L19 10 L27 4 L25 15 Z"
                  fill="#FACC15"
                  stroke="#92400E"
                  strokeWidth="1.2"
                />
              </svg>
              <div
                className="relative flex h-[42px] w-[42px] items-center justify-center rounded-full border-[2.2px] border-[#FACC15] shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #3B82F6 0%, #1D4ED8 60%, #1E3A8A 100%)',
                }}
              >
                {/* Crisp white/silver user silhouette */}
                <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
                  <defs>
                    <linearGradient id="avatarSil" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="100%" stopColor="#CBD5E1" />
                    </linearGradient>
                  </defs>
                  <circle cx="20" cy="14" r="7" fill="url(#avatarSil)" />
                  <path
                    d="M 7 35 C 7 26.5 13 23 20 23 C 27 23 33 26.5 33 35 Z"
                    fill="url(#avatarSil)"
                  />
                </svg>
              </div>
            </div>
          </button>

          {/* Top-center Game Name & Version */}
          <div className="pointer-events-none flex min-w-0 flex-1 flex-col items-center select-none px-0.5 text-center">
            <span
              className="w-full truncate text-[11px] sm:text-[11.5px] font-extrabold leading-[1.08] tracking-wide text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Yaaron Ki Ludo
            </span>
            <span className="text-[8.5px] font-extrabold tracking-widest text-sky-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {APP_VERSION}
            </span>
          </div>

          {/* Right Coin Pill */}
          <div className="relative flex shrink-0 origin-right scale-[0.9] sm:scale-100 items-center">
            <button
              type="button"
              onClick={() => openModal('COINS')}
              aria-label={`Coins balance ${profile.coins}, tap plus for profile or spin roller`}
              className="group relative flex cursor-pointer items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full"
            >
              {/* Gold coin emblem on left */}
              <div
                className="z-10 flex h-[32px] w-[32px] items-center justify-center rounded-full border-[2px] border-[#FEF08A] text-[16px] font-black text-[#78350F] shadow-[0_3px_10px_rgba(0,0,0,0.45)]"
                style={{
                  background: 'linear-gradient(145deg, #FEF08A 0%, #FACC15 48%, #D97706 100%)',
                }}
              >
                $
              </div>
              {/* Coin count bar */}
              <div className="-ml-3.5 mr-3.5 flex h-[30px] min-w-[74px] items-center justify-center rounded-full border-[1.8px] border-[#F5B82E] bg-gradient-to-b from-[#0C1D4A] to-[#050E26] pl-4 pr-5 shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
                <span
                  className="text-[13.5px] font-extrabold tracking-wide text-white tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {profile.coins}
                </span>
              </div>
              {/* Glossy green + circle on right */}
              <span
                className="absolute right-0 z-10 flex h-[30px] w-[30px] items-center justify-center rounded-full border-[2px] border-[#DCFCE7] text-white shadow-[0_3px_10px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
                style={{
                  background: 'linear-gradient(180deg, #5BEA50 0%, #16A32A 65%, #0F741C 100%)',
                }}
              >
                <Plus className="h-4 w-4 stroke-[3.2]" />
              </span>
            </button>
          </div>
        </header>

        {/* HERO ILLUSTRATION: Royal Crown + 3D LUDO Logo + Curved Board + 4 Pawns + 2 Tilted Dice + Ribbon */}
        <div className="relative mx-auto flex w-full max-w-[400px] shrink-0 flex-col items-center px-2">
          <svg
            viewBox="0 0 420 296"
            className="max-h-[25dvh] sm:max-h-[28dvh] w-full drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)] overflow-visible"
            aria-label="Yaaron Ki Ludo Hero Emblem"
          >
            <defs>
              {/* Gold Crown & Logo Gradients */}
              <linearGradient id="heroGoldText" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF79A" />
                <stop offset="45%" stopColor="#FFD21E" />
                <stop offset="100%" stopColor="#EA8C00" />
              </linearGradient>
              <linearGradient id="crownMetal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF49A" />
                <stop offset="48%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="ribbonBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE14D" />
                <stop offset="55%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id="boardRimBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>

              {/* 3D Pawn Gradients */}
              <radialGradient id="pawnRed" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FF7A7A" />
                <stop offset="45%" stopColor="#E11D24" />
                <stop offset="100%" stopColor="#7F0B10" />
              </radialGradient>
              <radialGradient id="pawnBlue" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#7CC4FF" />
                <stop offset="45%" stopColor="#1D6CEB" />
                <stop offset="100%" stopColor="#0C2E7A" />
              </radialGradient>
              <radialGradient id="pawnGreen" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#7AF58B" />
                <stop offset="45%" stopColor="#13A538" />
                <stop offset="100%" stopColor="#074F19" />
              </radialGradient>
              <radialGradient id="pawnYellow" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFF394" />
                <stop offset="45%" stopColor="#F2B705" />
                <stop offset="100%" stopColor="#925F00" />
              </radialGradient>

              {/* 3D Dice Faces */}
              <linearGradient id="dieFaceTop" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E2E8F0" />
              </linearGradient>
              <linearGradient id="dieFaceSide" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
            </defs>

            {/* Perspective Curved 3D Ludo Board Disc at base */}
            <g transform="translate(210, 212)">
              {/* Outer bright cyan rim glow */}
              <ellipse cx="0" cy="4" rx="205" ry="52" fill="#38BDF8" opacity="0.4" />
              <ellipse
                cx="0"
                cy="3"
                rx="202"
                ry="48"
                fill="url(#boardRimBlue)"
                stroke="#93C5FD"
                strokeWidth="2.5"
              />
              {/* Inner white perspective board surface */}
              <ellipse cx="0" cy="0" rx="192" ry="42" fill="#F8FAFC" />

              {/* Colored perspective quadrants on curved disc */}
              <clipPath id="heroBoardClip">
                <ellipse cx="0" cy="0" rx="192" ry="42" />
              </clipPath>
              <g clipPath="url(#heroBoardClip)">
                {/* Red left yard */}
                <polygon points="-200,-42 -60,-42 -96,44 -200,44" fill="#DC2626" opacity="0.92" />
                <polygon points="-170,-28 -86,-28 -110,28 -178,28" fill="#FFFFFF" opacity="0.95" />
                {/* Yellow right yard */}
                <polygon points="60,-42 200,-42 200,44 96,44" fill="#EAB308" opacity="0.92" />
                <polygon points="86,-28 170,-28 178,28 110,28" fill="#FFFFFF" opacity="0.95" />
                {/* Blue lower-left & Green center-ish colored home strips */}
                <polygon points="-60,-42 0,-42 0,44 -96,44" fill="#E2E8F0" />
                <polygon points="-48,-24 -12,-24 -28,28 -72,28" fill="#1D6CEB" opacity="0.88" />
                <polygon points="0,-42 60,-42 96,44 0,44" fill="#E2E8F0" />
                <polygon points="12,-24 48,-24 72,28 28,28" fill="#16A34A" opacity="0.88" />
                {/* Perspective grid lines */}
                <g stroke="#94A3B8" strokeWidth="1" opacity="0.65">
                  <line x1="-195" y1="-14" x2="195" y2="-14" />
                  <line x1="-195" y1="6" x2="195" y2="6" />
                  <line x1="-195" y1="24" x2="195" y2="24" />
                  <line x1="-60" y1="-44" x2="-98" y2="45" />
                  <line x1="-22" y1="-44" x2="-38" y2="45" />
                  <line x1="22" y1="-44" x2="38" y2="45" />
                  <line x1="60" y1="-44" x2="98" y2="45" />
                </g>
              </g>
            </g>

            {/* Royal Crown Perched Above LUDO */}
            <g transform="translate(210, 38) rotate(-2)">
              {/* Crown soft golden glow */}
              <ellipse cx="0" cy="4" rx="54" ry="22" fill="#FEF08A" opacity="0.35" />
              {/* Back spikes */}
              <path
                d="M -38 14 L -48 -18 L -22 -2 L -16 -24 L 0 -4 L 16 -24 L 22 -2 L 48 -18 L 38 14 Z"
                fill="#B45309"
                stroke="#78350F"
                strokeWidth="2"
              />
              {/* Main front golden crown prongs */}
              <path
                d="M -36 16 L -48 -16 L -20 2 L 0 -26 L 20 2 L 48 -16 L 36 16 Z"
                fill="url(#crownMetal)"
                stroke="#78350F"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Crown base band */}
              <rect
                x="-38"
                y="13"
                width="76"
                height="12"
                rx="5"
                fill="url(#crownMetal)"
                stroke="#78350F"
                strokeWidth="2"
              />
              {/* Ruby gems & pearls */}
              <circle cx="-48" cy="-16" r="4.2" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />
              <circle cx="0" cy="-26" r="5" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />
              <circle cx="48" cy="-16" r="4.2" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />
              <circle cx="-20" cy="19" r="3.6" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
              <circle cx="0" cy="19" r="4.4" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.2" />
              <circle cx="20" cy="19" r="3.6" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
            </g>

            {/* Giant 3D Gold "LUDO" Wordmark */}
            <g transform="translate(210, 118)">
              {/* Deep dark-blue 3D extrusion layers */}
              {[10, 8, 6, 4].map((offset) => (
                <text
                  key={offset}
                  x="0"
                  y={offset}
                  textAnchor="middle"
                  fill="#04184E"
                  stroke="#04184E"
                  strokeWidth="12"
                  strokeLinejoin="round"
                  fontSize="82"
                  fontWeight="900"
                  letterSpacing="-2"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  LUDO
                </text>
              ))}
              {/* Crisp bright white outer outline */}
              <text
                x="0"
                y="0"
                textAnchor="middle"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="9"
                strokeLinejoin="round"
                fontSize="82"
                fontWeight="900"
                letterSpacing="-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LUDO
              </text>
              {/* Gold metallic bevel stroke + radiant yellow-gold fill */}
              <text
                x="0"
                y="0"
                textAnchor="middle"
                fill="url(#heroGoldText)"
                stroke="#B45309"
                strokeWidth="2"
                strokeLinejoin="round"
                fontSize="82"
                fontWeight="900"
                letterSpacing="-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LUDO
              </text>
            </g>

            {/* 4 Glossy 3D Ludo Pawns Standing on the Curved Board */}
            {/* Far-Left Red Pawn */}
            <g transform="translate(68, 174)">
              <ellipse cx="0" cy="36" rx="26" ry="7" fill="rgba(0,0,0,0.35)" />
              <ellipse cx="0" cy="30" rx="22" ry="7.5" fill="url(#pawnRed)" stroke="#7F0B10" strokeWidth="1.5" />
              <path
                d="M -18 28 C -14 8 -10 -4 -6 -10 L 6 -10 C 10 -4 14 8 18 28 Z"
                fill="url(#pawnRed)"
                stroke="#7F0B10"
                strokeWidth="1.5"
              />
              <ellipse cx="0" cy="-10" rx="10" ry="3.5" fill="#FCA5A5" opacity="0.6" />
              <circle cx="0" cy="-21" r="14.5" fill="url(#pawnRed)" stroke="#7F0B10" strokeWidth="1.5" />
              <ellipse cx="-4.5" cy="-26" rx="4.5" ry="2.8" transform="rotate(-25 -4.5 -26)" fill="rgba(255,255,255,0.65)" />
            </g>

            {/* Mid-Left Blue Pawn */}
            <g transform="translate(122, 180) scale(0.84)">
              <ellipse cx="0" cy="36" rx="25" ry="7" fill="rgba(0,0,0,0.35)" />
              <ellipse cx="0" cy="30" rx="21" ry="7.5" fill="url(#pawnBlue)" stroke="#0C2E7A" strokeWidth="1.5" />
              <path
                d="M -17 28 C -13 8 -10 -4 -6 -10 L 6 -10 C 10 -4 14 8 17 28 Z"
                fill="url(#pawnBlue)"
                stroke="#0C2E7A"
                strokeWidth="1.5"
              />
              <circle cx="0" cy="-21" r="14" fill="url(#pawnBlue)" stroke="#0C2E7A" strokeWidth="1.5" />
              <ellipse cx="-4.5" cy="-26" rx="4.5" ry="2.6" transform="rotate(-25 -4.5 -26)" fill="rgba(255,255,255,0.65)" />
            </g>

            {/* Mid-Right Green Pawn */}
            <g transform="translate(298, 180) scale(0.84)">
              <ellipse cx="0" cy="36" rx="25" ry="7" fill="rgba(0,0,0,0.35)" />
              <ellipse cx="0" cy="30" rx="21" ry="7.5" fill="url(#pawnGreen)" stroke="#074F19" strokeWidth="1.5" />
              <path
                d="M -17 28 C -13 8 -10 -4 -6 -10 L 6 -10 C 10 -4 14 8 17 28 Z"
                fill="url(#pawnGreen)"
                stroke="#074F19"
                strokeWidth="1.5"
              />
              <circle cx="0" cy="-21" r="14" fill="url(#pawnGreen)" stroke="#074F19" strokeWidth="1.5" />
              <ellipse cx="-4.5" cy="-26" rx="4.5" ry="2.6" transform="rotate(-25 -4.5 -26)" fill="rgba(255,255,255,0.65)" />
            </g>

            {/* Far-Right Yellow Pawn */}
            <g transform="translate(352, 174)">
              <ellipse cx="0" cy="36" rx="26" ry="7" fill="rgba(0,0,0,0.35)" />
              <ellipse cx="0" cy="30" rx="22" ry="7.5" fill="url(#pawnYellow)" stroke="#925F00" strokeWidth="1.5" />
              <path
                d="M -18 28 C -14 8 -10 -4 -6 -10 L 6 -10 C 10 -4 14 8 18 28 Z"
                fill="url(#pawnYellow)"
                stroke="#925F00"
                strokeWidth="1.5"
              />
              <circle cx="0" cy="-21" r="14.5" fill="url(#pawnYellow)" stroke="#925F00" strokeWidth="1.5" />
              <ellipse cx="-4.5" cy="-26" rx="4.5" ry="2.8" transform="rotate(-25 -4.5 -26)" fill="rgba(255,255,255,0.75)" />
            </g>

            {/* Center Pair of Tilted 3D White Dice */}
            {/* Left Die */}
            <g transform="translate(182, 180) rotate(-14)">
              <ellipse cx="0" cy="34" rx="28" ry="8" fill="rgba(0,0,0,0.34)" />
              {/* 3D Isometric Cube Faces */}
              <path
                d="M -22 -14 L 4 -24 L 28 -10 L 2 0 Z"
                fill="url(#dieFaceTop)"
                stroke="#E2E8F0"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M -22 -14 L 2 0 L 2 28 L -22 14 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M 2 0 L 28 -10 L 28 18 L 2 28 Z"
                fill="url(#dieFaceSide)"
                stroke="#94A3B8"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Pips on top (3) */}
              <circle cx="-7" cy="-12" r="2.6" fill="#1E293B" />
              <circle cx="3" cy="-12" r="2.6" fill="#1E293B" />
              <circle cx="13" cy="-12" r="2.6" fill="#1E293B" />
              {/* Pips on front-left (2) */}
              <circle cx="-14" cy="1" r="2.6" fill="#0F172A" />
              <circle cx="-6" cy="13" r="2.6" fill="#0F172A" />
              {/* Pips on front-right (4) */}
              <circle cx="9" cy="6" r="2.3" fill="#334155" />
              <circle cx="21" cy="1" r="2.3" fill="#334155" />
              <circle cx="9" cy="17" r="2.3" fill="#334155" />
              <circle cx="21" cy="12" r="2.3" fill="#334155" />
            </g>

            {/* Right Die */}
            <g transform="translate(234, 184) rotate(13)">
              <ellipse cx="0" cy="34" rx="28" ry="8" fill="rgba(0,0,0,0.34)" />
              <path
                d="M -24 -12 L 2 -23 L 26 -11 L 0 0 Z"
                fill="url(#dieFaceTop)"
                stroke="#E2E8F0"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M -24 -12 L 0 0 L 0 28 L -24 16 Z"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M 0 0 L 26 -11 L 26 17 L 0 28 Z"
                fill="url(#dieFaceSide)"
                stroke="#94A3B8"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Pips on top (4) */}
              <circle cx="-6" cy="-13" r="2.4" fill="#1E293B" />
              <circle cx="6" cy="-15" r="2.4" fill="#1E293B" />
              <circle cx="-1" cy="-8" r="2.4" fill="#1E293B" />
              <circle cx="11" cy="-10" r="2.4" fill="#1E293B" />
              {/* Pips on front-left (5) */}
              <circle cx="-17" cy="-1" r="2.3" fill="#0F172A" />
              <circle cx="-6" cy="4" r="2.3" fill="#0F172A" />
              <circle cx="-12" cy="8" r="2.3" fill="#0F172A" />
              <circle cx="-17" cy="13" r="2.3" fill="#0F172A" />
              <circle cx="-6" cy="18" r="2.3" fill="#0F172A" />
              {/* Pips on right (1) */}
              <circle cx="13" cy="8" r="3" fill="#1E293B" />
            </g>

            {/* Golden Folded Ribbon: "Select a Mode to Begin Playing" */}
            <g transform="translate(210, 256)">
              {/* Ribbon back tails */}
              <polygon points="-148,-4 -124,-10 -124,18 -148,22 -140,9" fill="#B45309" />
              <polygon points="148,-4 124,-10 124,18 148,22 140,9" fill="#B45309" />
              {/* Main curved golden ribbon */}
              <path
                d="M -132 -14 Q 0 -22 132 -14 L 128 16 Q 0 8 -128 16 Z"
                fill="url(#ribbonBody)"
                stroke="#FEF08A"
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fill="#111827"
                fontSize="16"
                fontWeight="800"
                letterSpacing="-0.2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Select a Mode to Begin Playing
              </text>
            </g>
          </svg>
        </div>

        {/* THREE GLOSSY GOLDEN-FRAMED MODE BUTTONS: COMPUTER, PASS N PLAY & PLAY WITH FRIENDS */}
        <div className="mx-auto flex w-full max-w-[392px] flex-col gap-2 sm:gap-2.5 px-4">
          {/* COMPUTER BUTTON (Glossy Red + Gold Border) */}
          <button
            type="button"
            onClick={onSelectComputer}
            className="group relative w-full cursor-pointer rounded-[22px] p-[3px] shadow-[0_10px_22px_rgba(0,0,0,0.48),0_0_20px_rgba(250,204,21,0.3)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            style={{
              background:
                'linear-gradient(180deg, #FFF7B2 0%, #FACC15 38%, #D97706 72%, #FEF08A 100%)',
            }}
          >
            <div
              className="relative flex min-h-[58px] sm:min-h-[68px] w-full items-center overflow-hidden rounded-[19px] px-3.5 py-1.5"
              style={{
                background:
                  'linear-gradient(180deg, #FF5339 0%, #DF1D18 52%, #A40808 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -4px 8px rgba(70,0,0,0.45)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-x-2 top-1 h-[44%] rounded-t-[15px]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.03) 100%)',
                }}
                aria-hidden="true"
              />

              <div className="relative z-10 flex w-[54px] shrink-0 items-center justify-center">
                <svg viewBox="0 0 64 56" className="h-10 w-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]" aria-hidden="true">
                  <line x1="32" y1="7" x2="32" y2="14" stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round" />
                  <circle cx="32" cy="5.5" r="3.2" fill="#F8FAFC" />
                  <rect x="8" y="13" width="48" height="33" rx="6" fill="none" stroke="#FFFFFF" strokeWidth="3.8" />
                  <rect x="19" y="19" width="26" height="19" rx="5" fill="#FFFFFF" />
                  <circle cx="26.5" cy="27" r="2.6" fill="#C81D23" />
                  <circle cx="37.5" cy="27" r="2.6" fill="#C81D23" />
                  <path d="M 27.5 32.5 Q 32 35.5 36.5 32.5" fill="none" stroke="#C81D23" strokeWidth="2.2" strokeLinecap="round" />
                  <rect x="28" y="46" width="8" height="4" fill="#FFFFFF" />
                  <rect x="19" y="50" width="26" height="4" rx="2" fill="#FFFFFF" />
                </svg>
              </div>

              <div
                className="relative z-10 mx-2 h-10 w-[1.5px] shrink-0 bg-gradient-to-b from-transparent via-[#FDE68A]/75 to-transparent"
                aria-hidden="true"
              />

              <div className="relative z-10 flex flex-1 flex-col items-center text-center">
                <span
                  className="text-[20px] sm:text-[22px] font-black leading-none tracking-wide text-white drop-shadow-[0_2px_3px_rgba(60,0,0,0.75)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  COMPUTER
                </span>
                <span className="mt-0.5 text-[11px] sm:text-[12px] font-bold leading-[1.15] text-[#FDE047] drop-shadow-[0_1px_2px_rgba(60,0,0,0.8)]">
                  Battle 3 Smart AI Opponents
                </span>
              </div>

              <div
                className="relative z-10 ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[2px] border-[#FEF08A] text-[#451A03] shadow-[0_3px_8px_rgba(0,0,0,0.4)] transition-transform duration-150 group-hover:translate-x-0.5"
                style={{
                  background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #CA8A04 100%)',
                }}
              >
                <ChevronRight className="h-4.5 w-4.5 stroke-[3.2]" />
              </div>
            </div>
          </button>

          {/* PASS N PLAY BUTTON (Glossy Green + Gold Border) */}
          <button
            type="button"
            onClick={onOpenPassNPlay}
            className="group relative w-full cursor-pointer rounded-[22px] p-[3px] shadow-[0_10px_22px_rgba(0,0,0,0.48),0_0_20px_rgba(250,204,21,0.3)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            style={{
              background:
                'linear-gradient(180deg, #FFF7B2 0%, #FACC15 38%, #D97706 72%, #FEF08A 100%)',
            }}
          >
            <div
              className="relative flex min-h-[58px] sm:min-h-[68px] w-full items-center overflow-hidden rounded-[19px] px-3.5 py-1.5"
              style={{
                background:
                  'linear-gradient(180deg, #3CE34C 0%, #10A524 52%, #056A13 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -4px 8px rgba(0,45,10,0.45)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-x-2 top-1 h-[44%] rounded-t-[15px]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.03) 100%)',
                }}
                aria-hidden="true"
              />

              <div className="relative z-10 flex w-[54px] shrink-0 items-center justify-center">
                <svg viewBox="0 0 64 54" className="h-10 w-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.38)]" aria-hidden="true">
                  <circle cx="24" cy="17" r="9.5" fill="#FFFFFF" />
                  <path d="M 6 47 C 6 33.5 14 29 24 29 C 34 29 42 33.5 42 47 Z" fill="#FFFFFF" />
                  <circle cx="46" cy="21" r="7.5" fill="#F1F5F9" />
                  <path d="M 34 47 C 34 36.5 39 32.5 46 32.5 C 53 32.5 58 36.5 58 47 Z" fill="#F1F5F9" />
                </svg>
              </div>

              <div
                className="relative z-10 mx-2 h-10 w-[1.5px] shrink-0 bg-gradient-to-b from-transparent via-[#FDE68A]/75 to-transparent"
                aria-hidden="true"
              />

              <div className="relative z-10 flex flex-1 flex-col items-center text-center">
                <span
                  className="text-[19.5px] sm:text-[21.5px] font-black leading-none tracking-wide text-white drop-shadow-[0_2px_3px_rgba(0,45,10,0.75)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  PASS N PLAY
                </span>
                <span className="mt-0.5 text-[11px] sm:text-[12px] font-bold leading-[1.15] text-[#FDE047] drop-shadow-[0_1px_2px_rgba(0,45,10,0.8)]">
                  Play with Friends on this Device
                </span>
              </div>

              <div
                className="relative z-10 ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[2px] border-[#FEF08A] text-[#451A03] shadow-[0_3px_8px_rgba(0,0,0,0.4)] transition-transform duration-150 group-hover:translate-x-0.5"
                style={{
                  background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #CA8A04 100%)',
                }}
              >
                <ChevronRight className="h-4.5 w-4.5 stroke-[3.2]" />
              </div>
            </div>
          </button>

          {/* PLAY WITH FRIENDS BUTTON (Glossy Royal Blue + Gold Border — Local Wi-Fi / Hotspot) */}
          <button
            type="button"
            onClick={onOpenWifiFriends}
            className="group relative w-full cursor-pointer rounded-[22px] p-[3px] shadow-[0_10px_22px_rgba(0,0,0,0.48),0_0_20px_rgba(250,204,21,0.3)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            style={{
              background:
                'linear-gradient(180deg, #FFF7B2 0%, #FACC15 38%, #D97706 72%, #FEF08A 100%)',
            }}
          >
            <div
              className="relative flex min-h-[58px] sm:min-h-[68px] w-full items-center overflow-hidden rounded-[19px] px-3.5 py-1.5"
              style={{
                background:
                  'linear-gradient(180deg, #3B82F6 0%, #1D4ED8 52%, #0F256E 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -4px 8px rgba(0,15,65,0.5)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-x-2 top-1 h-[44%] rounded-t-[15px]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.03) 100%)',
                }}
                aria-hidden="true"
              />

              <div className="relative z-10 flex w-[54px] shrink-0 items-center justify-center text-white">
                <Wifi className="h-9 w-9 stroke-[2.5] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
              </div>

              <div
                className="relative z-10 mx-2 h-10 w-[1.5px] shrink-0 bg-gradient-to-b from-transparent via-[#FDE68A]/75 to-transparent"
                aria-hidden="true"
              />

              <div className="relative z-10 flex flex-1 flex-col items-center text-center">
                <span
                  className="text-[17.5px] sm:text-[19.5px] font-black leading-none tracking-wide text-white drop-shadow-[0_2px_3px_rgba(0,10,50,0.75)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  PLAY WITH FRIENDS
                </span>
                <span className="mt-0.5 text-[11px] sm:text-[12px] font-bold leading-[1.15] text-[#FDE047] drop-shadow-[0_1px_2px_rgba(0,10,50,0.8)]">
                  Local Wi-Fi / Hotspot · 2–4 Phones
                </span>
              </div>

              <div
                className="relative z-10 ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[2px] border-[#FEF08A] text-[#451A03] shadow-[0_3px_8px_rgba(0,0,0,0.4)] transition-transform duration-150 group-hover:translate-x-0.5"
                style={{
                  background: 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #CA8A04 100%)',
                }}
              >
                <ChevronRight className="h-4.5 w-4.5 stroke-[3.2]" />
              </div>
            </div>
          </button>
        </div>

        {/* BOTTOM NAVIGATION ARC WITH 3 CIRCULAR MEDALLIONS: Settings · Rankings · More */}
        <nav
          aria-label="Home navigation"
          className="relative mt-1 flex w-full shrink-0 items-end justify-around px-5 pb-[max(8px,env(safe-area-inset-bottom))] pt-2.5"
        >
          {/* Sweeping Golden Horizon Arc behind the 3 circular buttons */}
          <svg
            viewBox="0 0 430 96"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[74px] sm:h-[84px] w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bottomGoldArc" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#D97706" />
                <stop offset="25%" stopColor="#FACC15" />
                <stop offset="50%" stopColor="#FFF59D" />
                <stop offset="75%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id="bottomNavyBase" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#072870" />
                <stop offset="100%" stopColor="#021036" />
              </linearGradient>
            </defs>
            <path d="M 0 38 Q 215 -8 430 38 L 430 96 L 0 96 Z" fill="url(#bottomNavyBase)" />
            <path
              d="M 0 38 Q 215 -8 430 38"
              fill="none"
              stroke="url(#bottomGoldArc)"
              strokeWidth="4.5"
            />
          </svg>

          {/* Left: Settings */}
          <button
            type="button"
            onClick={() => openModal('SETTINGS')}
            className="group relative z-10 flex cursor-pointer flex-col items-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
          >
            <div
              className="flex h-[50px] w-[50px] sm:h-[58px] sm:w-[58px] items-center justify-center rounded-full border-[3px] border-[#FACC15] shadow-[0_6px_16px_rgba(0,0,0,0.55)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
              style={{
                background: 'radial-gradient(circle at 35% 28%, #1E293B 0%, #090E1C 80%)',
              }}
            >
              <Settings className="h-6 w-6 sm:h-7 sm:w-7 text-[#FACC15] fill-[#F59E0B]/30 stroke-[2.1]" />
            </div>
            <span className="text-[11.5px] sm:text-[12.5px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              Settings
            </span>
          </button>

          {/* Center: Rankings (Raised & Glowing) */}
          <button
            type="button"
            onClick={() => openModal('RANKINGS')}
            className="group relative z-10 -translate-y-1.5 flex cursor-pointer flex-col items-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
          >
            <div
              className="flex h-[60px] w-[60px] sm:h-[70px] sm:w-[70px] items-center justify-center rounded-full border-[3.5px] border-[#FEF08A] shadow-[0_0_24px_rgba(250,204,21,0.55),0_8px_20px_rgba(0,0,0,0.6)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
              style={{
                background: 'radial-gradient(circle at 40% 30%, #1D4ED8 0%, #091742 75%)',
              }}
            >
              <svg viewBox="0 0 64 64" className="h-10 w-10 sm:h-12 sm:w-12" aria-hidden="true">
                <path
                  d="M 16 42 C 11 34 11 22 18 16 M 48 42 C 53 34 53 22 46 16"
                  fill="none"
                  stroke="#FACC15"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="3 3"
                />
                <path
                  d="M 22 20 C 15 20 15 30 22 30 M 42 20 C 49 20 49 30 42 30"
                  fill="none"
                  stroke="#FDE047"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M 21 15 L 43 15 L 40 31 C 39 36 35 38 32 38 C 29 38 25 36 24 31 Z"
                  fill="#FACC15"
                  stroke="#FEF08A"
                  strokeWidth="1.4"
                />
                <rect x="29.5" y="38" width="5" height="6" fill="#F59E0B" />
                <rect x="23" y="44" width="18" height="5" rx="2" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
              </svg>
            </div>
            <span className="text-[12px] sm:text-[13px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              Rankings
            </span>
          </button>

          {/* Right: More */}
          <button
            type="button"
            onClick={() => openModal('MORE')}
            className="group relative z-10 flex cursor-pointer flex-col items-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
          >
            <div
              className="flex h-[50px] w-[50px] sm:h-[58px] sm:w-[58px] items-center justify-center gap-1.5 rounded-full border-[3px] border-[#FACC15] shadow-[0_6px_16px_rgba(0,0,0,0.55)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
              style={{
                background: 'radial-gradient(circle at 35% 28%, #1E293B 0%, #090E1C 80%)',
              }}
            >
              <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#FDE047]" />
              <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#FDE047]" />
              <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#FDE047]" />
            </div>
            <span className="text-[11.5px] sm:text-[12.5px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              More
            </span>
          </button>
        </nav>
      </div>
        </>
      )}

      {/* PLUS BUTTON CHOICE & SPIN ROLLER MODAL */}
      {(activeModal === 'COINS' || activeModal === 'SPIN_ROLLER') && (
        <CoinPlusModal
          mode={activeModal === 'SPIN_ROLLER' ? 'SPIN_ROLLER' : 'CHOICE'}
          coins={profile.coins}
          isProfileSet={Boolean(profile.profileSet)}
          onSelectProfileSetup={() => openModal('PROFILE')}
          onOpenSpinRoller={() => openModal('SPIN_ROLLER')}
          onWinSpinCoins={(amount) => onClaimBonusCoins(amount)}
          onPlayClickSound={onPlayClickSound}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* HOME HUD & BOTTOM NAV MODALS (Settings, Rankings, More, Profile) */}
      {activeModal && activeModal !== 'COINS' && activeModal !== 'SPIN_ROLLER' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Home menu dialog"
        >
          <div className="relative w-full max-w-[340px] rounded-3xl border-2 border-[#FACC15] bg-gradient-to-b from-[#0E285E] to-[#061436] p-6 text-white shadow-[0_24px_56px_rgba(0,0,0,0.75)]">
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close dialog"
              className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-slate-900/60 text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <X className="h-4 w-4" />
            </button>

            {(activeModal === 'SETTINGS' || activeModal === 'PROFILE') && (
              <div className="flex flex-col gap-3.5">
                <div className="text-center">
                  <p className="text-xs font-extrabold tracking-wide text-sky-200">
                    Yaaron Ki Ludo · {APP_VERSION}
                  </p>
                  <h2
                    className="text-xl font-extrabold text-[#FDE047]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeModal === 'PROFILE' ? 'Player Profile' : 'Settings'}
                  </h2>
                </div>

                <div>
                  <label
                    htmlFor="player-name-input"
                    className="mb-1.5 block text-xs font-bold text-sky-200"
                  >
                    Player Name
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="player-name-input"
                      type="text"
                      maxLength={16}
                      placeholder="Enter your name"
                      value={nameDraft}
                      onChange={(e) => {
                        setNameDraft(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      className="min-h-[42px] flex-1 rounded-xl border border-white/25 bg-slate-950/60 px-3 text-sm font-semibold text-white placeholder:text-slate-400 focus:border-[#FACC15] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmedName = nameDraft.trim();
                        if (!trimmedName) {
                          setNameError('Enter your name first to save & unlock Spin.');
                          onPlayClickSound(0);
                          return;
                        }
                        setNameError('');
                        void onSaveProfile(trimmedName).then(() => {
                          setSavedFlash(true);
                          window.setTimeout(() => setSavedFlash(false), 2000);
                        });
                        onPlayClickSound(2);
                      }}
                      className="cursor-pointer rounded-xl border border-[#FEF08A] bg-gradient-to-b from-[#FACC15] to-[#D97706] px-3.5 text-xs font-extrabold text-slate-950 transition-transform active:scale-95"
                    >
                      {savedFlash ? 'Saved!' : 'Save'}
                    </button>
                  </div>
                  {nameError && (
                    <p className="mt-1.5 text-[11px] font-bold text-rose-300">
                      {nameError}
                    </p>
                  )}
                  {savedFlash && (
                    <p className="mt-1.5 text-[11px] font-bold text-emerald-300">
                      Profile saved! Spin Roller is now unlocked.
                    </p>
                  )}
                </div>

                {/* Automatic Per-Device Player ID */}
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FACC15]/45 bg-slate-950/55 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                      Device Player ID
                    </span>
                    <span
                      className="block truncate text-sm font-extrabold text-[#FDE047] tabular-nums"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {profile.playerId ? profile.playerId : 'Tap Save to generate'}
                    </span>
                  </div>
                  {profile.playerId && (
                    <button
                      type="button"
                      onClick={handleCopyPlayerId}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-sky-300/40 bg-blue-900/70 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-800"
                    >
                      {copiedId ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-sky-200" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {activeModal === 'SETTINGS' && (
                  <div className="flex items-center justify-between rounded-2xl border border-white/15 bg-slate-950/45 px-4 py-3">
                    <span className="flex items-center gap-2.5 text-sm font-bold">
                      {muted ? (
                        <VolumeX className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-emerald-400" />
                      )}
                      Sound FX
                    </span>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className={[
                        'min-w-[68px] cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors',
                        muted
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-500 text-slate-950',
                      ].join(' ')}
                    >
                      {muted ? 'OFF' : 'ON'}
                    </button>
                  </div>
                )}

                {activeModal === 'PROFILE' && (
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="rounded-2xl border border-white/15 bg-slate-950/45 p-3">
                      <span className="block text-[11px] font-semibold text-sky-200">Stars</span>
                      <span className="mt-0.5 flex items-center justify-center gap-1 text-lg font-extrabold text-[#FDE047] tabular-nums">
                        <Crown className="h-4 w-4" />
                        {profile.stars}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/15 bg-slate-950/45 p-3">
                      <span className="block text-[11px] font-semibold text-sky-200">Coins</span>
                      <span className="mt-0.5 block text-lg font-extrabold text-emerald-300 tabular-nums">
                        {profile.coins}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeModal === 'RANKINGS' && (
              <div className="flex flex-col gap-3.5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#FACC15] bg-blue-900/70">
                  <Trophy className="h-6 w-6 text-[#FACC15]" />
                </div>
                <p className="text-xs font-extrabold tracking-wide text-sky-200">
                  Yaaron Ki Ludo · {APP_VERSION}
                </p>
                <h2
                  className="text-xl font-extrabold text-[#FDE047]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Rankings &amp; Career
                </h2>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-white/15 bg-slate-950/45 p-3">
                    <span className="block text-[11px] text-sky-200">Matches Played</span>
                    <span className="text-lg font-extrabold tabular-nums">
                      {profile.matchesPlayed}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-slate-950/45 p-3">
                    <span className="block text-[11px] text-sky-200">Matches Won</span>
                    <span className="text-lg font-extrabold text-[#FDE047] tabular-nums">
                      {profile.matchesWon}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-slate-950/45 p-3">
                    <span className="block text-[11px] text-sky-200">Total Captures</span>
                    <span className="text-lg font-extrabold text-rose-300 tabular-nums">
                      {profile.totalCaptures}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-slate-950/45 p-3">
                    <span className="block text-[11px] text-sky-200">Stars Earned</span>
                    <span className="text-lg font-extrabold text-amber-300 tabular-nums">
                      {profile.stars}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeModal === 'MORE' && (
              <div className="flex flex-col gap-3 text-left">
                <div className="text-center">
                  <p className="text-xs font-extrabold tracking-wide text-sky-200">
                    Yaaron Ki Ludo · {APP_VERSION}
                  </p>
                  <h2
                    className="text-xl font-extrabold text-[#FDE047]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Game Rules
                  </h2>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-sky-100">
                  <li>· Roll a 6 to exit your home yard and earn a bonus roll.</li>
                  <li>· Accumulate rolls on 6s, then tap a token to choose your number.</li>
                  <li>· Three consecutive 6s forfeit all three 6s and pass the turn.</li>
                  <li>· Star tiles are safe spots; capturing an opponent grants an extra roll.</li>
                  <li>· Play With Friends syncs 2–4 phones on local Wi-Fi or hotspot using Player IDs.</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
