import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Wifi,
} from 'lucide-react';
import {
  APP_VERSION,
  COLOR_PALETTE,
  ComputerRuleMode,
  PlayerColor,
  TokenStyle,
} from '../game/ludoConfig';
import type { PlayerProfileStats } from './HomeScreen';

type PassPlayStyle = 'INDIVIDUAL' | 'PARTNER';
type PassFlowStep =
  | 'PASS_STYLE'
  | 'PASS_PLAYERS'
  | 'COMPUTER_RULE'
  | 'PASS_TOKENS'
  | 'WIFI_IDS';
type PlayMode = 'COMPUTER' | 'PASS_N_PLAY' | 'WIFI_FRIENDS';

const MIN_STAKE = 10;
const MAX_STAKE = 1000;

function getNextStake(current: number): number {
  if (current < 100) return Math.min(MAX_STAKE, current + 10);
  if (current < 500) return Math.min(MAX_STAKE, current + 50);
  return Math.min(MAX_STAKE, current + 100);
}

function getPrevStake(current: number): number {
  if (current <= 100) return Math.max(MIN_STAKE, current - 10);
  if (current <= 500) return Math.max(MIN_STAKE, current - 50);
  return Math.max(MIN_STAKE, current - 100);
}

interface PassPlayFlowScreensProps {
  step: PassFlowStep;
  playMode: PlayMode;
  passPlayStyle: PassPlayStyle;
  selectedPlayerCount: 2 | 3 | 4;
  computerRuleMode: ComputerRuleMode;
  tokenStyle: TokenStyle;
  stakeAmount: number;
  profile: PlayerProfileStats;
  wifiFriendIds: string[];
  wifiConnectedIds: string[];
  wifiDiscoveredPeers: Record<string, { name: string; ip: string }>;
  wifiLocalIp: string;
  wifiHostPlayerId: string;
  wifiManualHostIp: string;
  wifiIsHost: boolean;
  wifiStatusText: string;
  onChangePassStyle: (style: PassPlayStyle) => void;
  onNextFromStyle: () => void;
  onBackToHome: () => void;
  onSelectPlayerCount: (count: 2 | 3 | 4) => void;
  onChangeStake: (stake: number) => void;
  onConfirmPlayerCount: () => void;
  onBackFromPlayers: () => void;
  onChangeComputerRuleMode: (mode: ComputerRuleMode) => void;
  onConfirmComputerRule: () => void;
  onBackFromComputerRule: () => void;
  onSelectTokenStyle: (style: TokenStyle) => void;
  onConfirmTokenStyle: () => void;
  onBackFromTokens: () => void;
  onChangeWifiFriendId: (index: number, value: string) => void;
  onChangeWifiManualIp: (ip: string) => void;
  onReconnectWifi: () => void;
  onConfirmWifiStart: () => void;
  onBackFromWifiIds: () => void;
  onOpenProfile: () => void;
  onOpenCoins: () => void;
  onPlayClickSound: (step?: number) => void;
}

const RoyalCrownSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 110 66" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="pfCrownGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFF7A8" />
        <stop offset="50%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    {/* Back shadow spikes */}
    <path
      d="M 16 50 L 8 18 L 32 34 L 40 12 L 55 30 L 70 12 L 78 34 L 102 18 L 94 50 Z"
      fill="#92400E"
      stroke="#78350F"
      strokeWidth="2"
    />
    {/* Front gleaming prongs */}
    <path
      d="M 18 52 L 8 20 L 34 36 L 55 8 L 76 36 L 102 20 L 92 52 Z"
      fill="url(#pfCrownGold)"
      stroke="#78350F"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect
      x="17"
      y="48"
      width="76"
      height="11"
      rx="5"
      fill="url(#pfCrownGold)"
      stroke="#78350F"
      strokeWidth="2"
    />
    <circle cx="8" cy="19" r="4" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />
    <circle cx="55" cy="8" r="5" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />
    <circle cx="102" cy="19" r="4" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />
    <circle cx="34" cy="53.5" r="3.4" fill="#2563EB" stroke="#FEF08A" strokeWidth="1" />
    <circle cx="55" cy="53.5" r="4.2" fill="#DC2626" stroke="#FEF08A" strokeWidth="1.2" />
    <circle cx="76" cy="53.5" r="3.4" fill="#16A34A" stroke="#FEF08A" strokeWidth="1" />
  </svg>
);

const PawnMiniSvg: React.FC<{ color: 'red' | 'green' | 'blue' | 'yellow'; className?: string }> = ({
  color,
  className = '',
}) => {
  const palette = {
    red: { light: '#FF7D7D', main: '#E11D24', dark: '#7F0B10' },
    green: { light: '#7CF78E', main: '#14A939', dark: '#064E18' },
    blue: { light: '#7EC8FF', main: '#1D6CEB', dark: '#0A2C75' },
    yellow: { light: '#FFF498', main: '#F2B705', dark: '#925F00' },
  }[color];
  const gradId = `pfPawn-${color}`;

  return (
    <svg viewBox="0 0 64 82" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="48%" stopColor={palette.main} />
          <stop offset="100%" stopColor={palette.dark} />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="74" rx="22" ry="6.5" fill="rgba(0,0,0,0.42)" />
      <ellipse cx="32" cy="69" rx="20" ry="7" fill={`url(#${gradId})`} stroke={palette.dark} strokeWidth="1.6" />
      <path
        d="M 15 67 C 19 47 23 36 27 30 L 37 30 C 41 36 45 47 49 67 Z"
        fill={`url(#${gradId})`}
        stroke={palette.dark}
        strokeWidth="1.6"
      />
      <ellipse cx="32" cy="30" rx="9" ry="3" fill="rgba(255,255,255,0.45)" />
      <circle cx="32" cy="19" r="13" fill={`url(#${gradId})`} stroke={palette.dark} strokeWidth="1.6" />
      <ellipse
        cx="27.5"
        cy="14"
        rx="4"
        ry="2.5"
        transform="rotate(-24 27.5 14)"
        fill="rgba(255,255,255,0.65)"
      />
    </svg>
  );
};

const IsometricDieSvg: React.FC<{ className?: string; variant?: 'upper' | 'pedestal' }> = ({
  className = '',
  variant = 'upper',
}) => (
  <svg viewBox="0 0 88 84" className={className} aria-hidden="true">
    <defs>
      <linearGradient id={`dieTop-${variant}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient id={`dieSide-${variant}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
    </defs>
    <ellipse cx="44" cy="74" rx="26" ry="7" fill="rgba(0,0,0,0.4)" />
    <g transform="translate(44, 40) rotate(-8)">
      <path
        d="M -23 -15 L 3 -26 L 27 -12 L 1 -1 Z"
        fill={`url(#dieTop-${variant})`}
        stroke="#F1F5F9"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M -23 -15 L 1 -1 L 1 28 L -23 14 Z"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M 1 -1 L 27 -12 L 27 17 L 1 28 Z"
        fill={`url(#dieSide-${variant})`}
        stroke="#94A3B8"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Top 3 pips */}
      <circle cx="-7" cy="-14" r="2.7" fill="#0F172A" />
      <circle cx="2.5" cy="-14" r="2.7" fill="#0F172A" />
      <circle cx="12" cy="-14" r="2.7" fill="#0F172A" />
      {/* Front-left 5 pips */}
      <circle cx="-17" cy="-3" r="2.5" fill="#0F172A" />
      <circle cx="-5" cy="3" r="2.5" fill="#0F172A" />
      <circle cx="-11" cy="7" r="2.5" fill="#0F172A" />
      <circle cx="-17" cy="11" r="2.5" fill="#0F172A" />
      <circle cx="-5" cy="17" r="2.5" fill="#0F172A" />
      {/* Right 6 pips */}
      <circle cx="9" cy="2" r="2.2" fill="#1E293B" />
      <circle cx="20" cy="-3" r="2.2" fill="#1E293B" />
      <circle cx="9" cy="10" r="2.2" fill="#1E293B" />
      <circle cx="20" cy="5" r="2.2" fill="#1E293B" />
      <circle cx="9" cy="18" r="2.2" fill="#1E293B" />
      <circle cx="20" cy="13" r="2.2" fill="#1E293B" />
    </g>
  </svg>
);

const GroupSilhouetteSvg: React.FC<{
  tintTop: string;
  tintBottom: string;
  stroke: string;
}> = ({ tintTop, tintBottom, stroke }) => {
  const gid = `grp-${tintTop.replace('#', '')}`;
  return (
    <svg viewBox="0 0 88 54" className="h-9 w-14 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tintTop} />
          <stop offset="100%" stopColor={tintBottom} />
        </linearGradient>
      </defs>
      {/* Left member */}
      <circle cx="21" cy="22" r="7.5" fill={`url(#${gid})`} stroke={stroke} strokeWidth="1.4" />
      <path d="M 8 48 C 8 36 14 33 21 33 C 28 33 34 36 34 48 Z" fill={`url(#${gid})`} stroke={stroke} strokeWidth="1.4" />
      {/* Right member */}
      <circle cx="67" cy="22" r="7.5" fill={`url(#${gid})`} stroke={stroke} strokeWidth="1.4" />
      <path d="M 54 48 C 54 36 60 33 67 33 C 74 33 80 36 80 48 Z" fill={`url(#${gid})`} stroke={stroke} strokeWidth="1.4" />
      {/* Center lead member */}
      <circle cx="44" cy="17" r="9.5" fill={`url(#${gid})`} stroke={stroke} strokeWidth="1.6" />
      <path d="M 27 50 C 27 35 34 31 44 31 C 54 31 61 35 61 50 Z" fill={`url(#${gid})`} stroke={stroke} strokeWidth="1.6" />
    </svg>
  );
};

const ClassicTokenSetSvg: React.FC = () => {
  const colors: PlayerColor[] = ['red', 'blue', 'green', 'yellow'];
  return (
    <svg viewBox="0 0 132 36" className="h-9 w-full" aria-hidden="true">
      {colors.map((color, idx) => {
        const p = COLOR_PALETTE[color];
        const cx = 18 + idx * 32;
        return (
          <g key={color} transform={`translate(${cx}, 18) scale(22)`}>
            <circle cx="0" cy="0.08" r="0.56" fill="rgba(10, 18, 30, 0.28)" />
            <circle cx="0" cy="0.065" r="0.55" fill={p.deep} />
            <circle cx="0" cy="0" r="0.54" fill={p.main} />
            <circle cx="0" cy="-0.02" r="0.415" fill="#FFFFFF" />
            <circle cx="0" cy="-0.025" r="0.32" fill={p.main} />
            <circle cx="0" cy="-0.03" r="0.22" fill="#FFFFFF" />
            <circle cx="0" cy="-0.01" r="0.14" fill={p.deep} />
            <circle cx="0" cy="-0.04" r="0.105" fill={p.dark} />
            <ellipse
              cx="-0.14"
              cy="-0.22"
              rx="0.12"
              ry="0.06"
              transform="rotate(-28 -0.14 -0.22)"
              fill="rgba(255,255,255,0.45)"
            />
          </g>
        );
      })}
    </svg>
  );
};

export const PassPlayFlowScreens: React.FC<PassPlayFlowScreensProps> = ({
  step,
  playMode,
  passPlayStyle,
  selectedPlayerCount,
  computerRuleMode,
  tokenStyle,
  stakeAmount,
  profile,
  wifiFriendIds,
  wifiConnectedIds,
  wifiDiscoveredPeers,
  wifiLocalIp,
  wifiHostPlayerId,
  wifiManualHostIp,
  wifiIsHost,
  wifiStatusText,
  onChangePassStyle,
  onNextFromStyle,
  onBackToHome,
  onSelectPlayerCount,
  onChangeStake,
  onConfirmPlayerCount,
  onBackFromPlayers,
  onChangeComputerRuleMode,
  onConfirmComputerRule,
  onBackFromComputerRule,
  onSelectTokenStyle,
  onConfirmTokenStyle,
  onBackFromTokens,
  onChangeWifiFriendId,
  onChangeWifiManualIp,
  onReconnectWifi,
  onConfirmWifiStart,
  onBackFromWifiIds,
  onOpenProfile,
  onOpenCoins,
  onPlayClickSound,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [showManualIp, setShowManualIp] = useState(false);
  const isStep2 =
    step === 'PASS_PLAYERS' ||
    step === 'COMPUTER_RULE' ||
    step === 'PASS_TOKENS' ||
    step === 'WIFI_IDS';
  const isPlayersStep = step === 'PASS_PLAYERS';
  const isComputerRuleStep = step === 'COMPUTER_RULE';
  const isTokensStep = step === 'PASS_TOKENS';
  const isWifiIdsStep = step === 'WIFI_IDS';
  const displayName = profile.name === 'Player' ? 'Player 1' : profile.name;
  const totalPot = stakeAmount * selectedPlayerCount;
  const hasEnoughCoins = profile.coins >= stakeAmount;
  const breakdownText =
    playMode === 'COMPUTER'
      ? selectedPlayerCount === 2
        ? `${stakeAmount} You + ${stakeAmount} AI = ${totalPot} Total`
        : `${stakeAmount} You + ${stakeAmount}×${selectedPlayerCount - 1} AI = ${totalPot} Total`
      : `${selectedPlayerCount} Players × ${stakeAmount} = ${totalPot} Total`;

  return (
    <div
      aria-label="Yaaron Ki Ludo Mode Setup"
      className="relative flex h-dvh w-screen flex-col items-center justify-between overflow-hidden select-none"
      style={{
        background: isStep2
          ? 'radial-gradient(circle at 50% 24%, #2563EB 0%, #162B9E 42%, #081252 78%, #03082B 100%)'
          : 'radial-gradient(circle at 50% 24%, #1D7BFF 0%, #0942B3 42%, #032069 78%, #01113D 100%)',
      }}
    >
      {/* Background Light Rays & Faint Crowns */}
      <svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pfRay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isStep2 ? '#C4B5FD' : '#93E7FF'} stopOpacity="0.2" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g transform="translate(215, 220)" opacity="0.55">
          {Array.from({ length: 16 }).map((_, idx) => (
            <polygon
              key={idx}
              points="0,0 -20,-340 20,-340"
              fill="url(#pfRay)"
              transform={`rotate(${idx * 22.5})`}
            />
          ))}
        </g>
        {/* Faint decorative crowns on upper sides */}
        <g transform="translate(26, 98) rotate(-12)" opacity="0.14" fill="#93C5FD">
          <path d="M 0 32 L -4 8 L 12 20 L 24 2 L 36 20 L 52 8 L 48 32 Z" />
        </g>
        <g transform="translate(356, 98) rotate(12)" opacity="0.14" fill="#93C5FD">
          <path d="M 0 32 L -4 8 L 12 20 L 24 2 L 36 20 L 52 8 L 48 32 Z" />
        </g>
        {isStep2 && (
          <>
            <g transform="translate(22, 266) rotate(-8)" opacity="0.12" fill="#A5B4FC">
              <path d="M 0 28 L -3 7 L 10 18 L 21 2 L 32 18 L 45 7 L 42 28 Z" />
            </g>
            <g transform="translate(362, 266) rotate(8)" opacity="0.12" fill="#A5B4FC">
              <path d="M 0 28 L -3 7 L 10 18 L 21 2 L 32 18 L 45 7 L 42 28 Z" />
            </g>
          </>
        )}
      </svg>

      {/* Main Mobile-Scaled Vertical Stage */}
      <div className="relative z-10 flex h-full w-full max-w-[430px] flex-col justify-between pt-[max(6px,env(safe-area-inset-top))] pb-[max(4px,env(safe-area-inset-bottom))]">
        {/* TOP HUD BAR: Player 1 (Left) + Coins + Green + (Right) */}
        <header className="flex w-full shrink-0 items-center justify-between gap-1.5 px-2.5 pt-0.5">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label={`Player profile: ${displayName}, ${profile.stars} stars`}
            className="group relative flex shrink-0 origin-left scale-[0.9] sm:scale-100 cursor-pointer items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <div className="ml-5 flex h-[36px] min-w-[92px] flex-col justify-center rounded-r-full border-[1.8px] border-[#F5B82E] bg-gradient-to-b from-[#0C1D4A] to-[#050E26] pl-6.5 pr-3 text-left shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:brightness-110">
              <span
                className="max-w-[74px] truncate text-[12.5px] font-bold leading-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {displayName}
              </span>
              <span className="flex items-center gap-1 text-[11px] font-bold leading-tight text-white tabular-nums">
                <Star className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" />
                <span>{profile.stars}</span>
              </span>
            </div>
            <div
              className="absolute left-0 top-1/2 flex h-[42px] w-[42px] -translate-y-1/2 items-center justify-center rounded-full border-[2.2px] border-[#FACC15] shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
              style={{
                background: 'radial-gradient(circle at 35% 30%, #3B82F6 0%, #1D4ED8 60%, #1E3A8A 100%)',
              }}
            >
              <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
                <circle cx="20" cy="14" r="7" fill="#FFFFFF" />
                <path d="M 7 35 C 7 26.5 13 23 20 23 C 27 23 33 26.5 33 35 Z" fill="#FFFFFF" />
              </svg>
            </div>
          </button>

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

          <button
            type="button"
            onClick={onOpenCoins}
            aria-label={`Coins balance ${profile.coins}, tap plus for profile or spin roller`}
            className="group relative flex shrink-0 origin-right scale-[0.9] sm:scale-100 cursor-pointer items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <div
              className="z-10 flex h-[32px] w-[32px] items-center justify-center rounded-full border-[2px] border-[#FEF08A] text-[16px] font-black text-[#78350F] shadow-[0_3px_10px_rgba(0,0,0,0.45)]"
              style={{
                background: 'linear-gradient(145deg, #FEF08A 0%, #FACC15 48%, #D97706 100%)',
              }}
            >
              $
            </div>
            <div className="-ml-3.5 mr-3.5 flex h-[30px] min-w-[74px] items-center justify-center rounded-full border-[1.8px] border-[#F5B82E] bg-gradient-to-b from-[#0C1D4A] to-[#050E26] pl-4 pr-5 shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
              <span
                className="text-[13.5px] font-extrabold tracking-wide text-white tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {profile.coins}
              </span>
            </div>
            <span
              className="absolute right-0 z-10 flex h-[30px] w-[30px] items-center justify-center rounded-full border-[2px] border-[#DCFCE7] text-white shadow-[0_3px_10px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
              style={{
                background: 'linear-gradient(180deg, #5BEA50 0%, #16A32A 65%, #0F741C 100%)',
              }}
            >
              <Plus className="h-4 w-4 stroke-[3.2]" />
            </span>
          </button>
        </header>

        {/* UPPER 3D LUDO CROWN + PAWNS + SWOOSH + FLOATING 3D DIE */}
        <div className="relative mx-auto -mt-1 flex w-full max-w-[360px] shrink-0 flex-col items-center">
          <svg
            viewBox="0 0 360 162"
            className={[
              'overflow-visible drop-shadow-[0_10px_22px_rgba(0,0,0,0.5)]',
              isStep2
                ? 'h-[clamp(74px,12.5dvh,118px)] w-auto max-w-[76%]'
                : 'h-[clamp(86px,14.5dvh,134px)] w-auto max-w-[88%]',
            ].join(' ')}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pfLogoGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF8A6" />
                <stop offset="48%" stopColor="#FFD21E" />
                <stop offset="100%" stopColor="#EA8C00" />
              </linearGradient>
              <linearGradient id="pfSwooshGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                <stop offset="25%" stopColor="#FACC15" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#FEF08A" />
                <stop offset="75%" stopColor="#FACC15" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Left & Right Pawns behind LUDO (Red/Green for Step 1, Blue/Yellow for Step 2) */}
            <g transform="translate(36, 30) rotate(-14) scale(0.74)">
              <PawnMiniSvg color={isStep2 ? 'blue' : 'red'} className="h-20 w-16" />
            </g>
            <g transform="translate(274, 30) rotate(14) scale(0.74)">
              <PawnMiniSvg color={isStep2 ? 'yellow' : 'green'} className="h-20 w-16" />
            </g>

            {/* Royal Crown centered above LUDO */}
            <g transform="translate(130, -2)">
              <RoyalCrownSvg className="h-14 w-[100px]" />
            </g>

            {/* Glowing Golden-Blue Orbital Swoosh behind/below LUDO */}
            <ellipse
              cx="180"
              cy="94"
              rx="156"
              ry="26"
              fill="none"
              stroke="url(#pfSwooshGold)"
              strokeWidth="3.5"
            />
            {!isStep2 && (
              <ellipse
                cx="180"
                cy="132"
                rx="94"
                ry="16"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2.5"
                strokeOpacity="0.7"
              />
            )}

            {/* Giant 3D "LUDO" Wordmark */}
            <g transform="translate(180, 96)">
              {[8, 6, 4].map((off) => (
                <text
                  key={off}
                  x="0"
                  y={off}
                  textAnchor="middle"
                  fill="#04184E"
                  stroke="#04184E"
                  strokeWidth="10"
                  strokeLinejoin="round"
                  fontSize="68"
                  fontWeight="900"
                  letterSpacing="-1.5"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  LUDO
                </text>
              ))}
              <text
                x="0"
                y="0"
                textAnchor="middle"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="7.5"
                strokeLinejoin="round"
                fontSize="68"
                fontWeight="900"
                letterSpacing="-1.5"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LUDO
              </text>
              <text
                x="0"
                y="0"
                textAnchor="middle"
                fill="url(#pfLogoGold)"
                stroke="#B45309"
                strokeWidth="1.6"
                strokeLinejoin="round"
                fontSize="68"
                fontWeight="900"
                letterSpacing="-1.5"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                LUDO
              </text>
            </g>

            {/* Center Glowing Floating 3D Die */}
            <g transform={isStep2 ? 'translate(148, 96) scale(0.72)' : 'translate(142, 92) scale(0.84)'}>
              <IsometricDieSvg className="h-20 w-20" variant="upper" />
            </g>
          </svg>
        </div>

        {/* CENTRAL ORNATE SHIELD PANEL (STEP 1 OR STEP 2) */}
        <div className="relative mx-auto flex min-h-0 w-full max-w-[374px] flex-1 flex-col items-center justify-center px-3">
          {/* Small Gold Crown Perched on Top Edge of Shield Frame */}
          <div className="pointer-events-none relative z-30 -mb-3.5 flex shrink-0 justify-center">
            <RoyalCrownSvg className="h-7 w-13 sm:h-8 sm:w-15 drop-shadow-[0_3px_8px_rgba(0,0,0,0.6)]" />
          </div>

          {/* Outer Sculpted Gold Shield Border */}
          <div
            className="relative flex max-h-full w-full flex-col rounded-t-[26px] rounded-b-[34px] p-[3.5px] shadow-[0_18px_40px_rgba(0,0,0,0.68),0_0_24px_rgba(250,204,21,0.28)]"
            style={{
              background:
                'linear-gradient(180deg, #FFF7B2 0%, #FACC15 35%, #D97706 70%, #FEF08A 100%)',
            }}
          >
            <div
              className={[
                'relative flex max-h-full flex-col items-center overflow-y-auto rounded-t-[22px] rounded-b-[30px] px-4',
                isStep2 ? 'pt-3 pb-3' : 'pt-4 pb-3.5',
              ].join(' ')}
              style={{
                background: isStep2
                  ? 'linear-gradient(180deg, #102B80 0%, #091859 55%, #040B33 100%)'
                  : 'linear-gradient(180deg, #0D3591 0%, #072063 55%, #03113E 100%)',
                boxShadow:
                  'inset 0 2px 10px rgba(147,197,253,0.28), inset 0 -6px 14px rgba(0,0,0,0.45)',
              }}
            >
              {/* STEP 1: PASS N PLAY MODE SELECTION */}
              {step === 'PASS_STYLE' && (
                <>
                  <h2
                    className="text-center text-[22px] sm:text-[24px] font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    PASS N PLAY
                  </h2>
                  <p className="mt-0.5 text-center text-[12.5px] sm:text-[13px] font-semibold text-white">
                    Choose how you want to play
                  </p>

                  {/* Gold Ornament Divider — ★ — */}
                  <div className="my-1.5 flex w-44 items-center justify-center gap-2">
                    <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-[#FACC15]" />
                    <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FEF08A]" />
                    <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-[#FACC15]" />
                  </div>

                  {/* Two Selectable Option Cards */}
                  <div
                    className="mt-1 flex w-full flex-col gap-2"
                    role="radiogroup"
                    aria-label="Pass N Play mode"
                  >
                    {/* Option 1: Play individually */}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={passPlayStyle === 'INDIVIDUAL'}
                      onClick={() => {
                        onPlayClickSound(0);
                        onChangePassStyle('INDIVIDUAL');
                      }}
                      className="w-full cursor-pointer rounded-[18px] p-[2px] text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                      style={{
                        background:
                          passPlayStyle === 'INDIVIDUAL'
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%)'
                            : 'linear-gradient(180deg, #FACC15 0%, #92400E 100%)',
                      }}
                    >
                      <div
                        className={[
                          'flex min-h-[62px] sm:min-h-[70px] w-full items-center gap-3 rounded-[16px] px-3.5 py-2',
                          passPlayStyle === 'INDIVIDUAL'
                            ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-slate-900 shadow-inner'
                            : 'bg-gradient-to-b from-[#081F5C] to-[#04123D] text-white',
                        ].join(' ')}
                      >
                        {/* Glossy 3D Single Blue User Icon */}
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                          <svg viewBox="0 0 44 44" className="h-11 w-11 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]" aria-hidden="true">
                            <defs>
                              <linearGradient id="pfSingleUser" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#60A5FA" />
                                <stop offset="55%" stopColor="#2563EB" />
                                <stop offset="100%" stopColor="#1E3A8A" />
                              </linearGradient>
                            </defs>
                            <circle cx="22" cy="14" r="7.5" fill="url(#pfSingleUser)" stroke="#1E3A8A" strokeWidth="1.2" />
                            <path
                              d="M 8 38 C 8 27 14 23.5 22 23.5 C 30 23.5 36 27 36 38 Z"
                              fill="url(#pfSingleUser)"
                              stroke="#1E3A8A"
                              strokeWidth="1.2"
                            />
                          </svg>
                        </div>

                        <div className="flex-1">
                          <span className="block text-[15px] font-extrabold leading-tight">
                            Play individually
                          </span>
                          <span
                            className={[
                              'mt-0.5 block text-[11.5px] font-medium leading-snug',
                              passPlayStyle === 'INDIVIDUAL' ? 'text-slate-700' : 'text-sky-200',
                            ].join(' ')}
                          >
                            Each player competes on their own
                          </span>
                        </div>

                        {/* Radio Check Indicator */}
                        <span
                          className={[
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                            passPlayStyle === 'INDIVIDUAL'
                              ? 'border-[#92400E] bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-slate-950 shadow-sm'
                              : 'border-sky-300/60 bg-transparent',
                          ].join(' ')}
                        >
                          {passPlayStyle === 'INDIVIDUAL' && <Check className="h-4 w-4 stroke-[3.2]" />}
                        </span>
                      </div>
                    </button>

                    {/* Option 2: Play with a partner */}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={passPlayStyle === 'PARTNER'}
                      onClick={() => {
                        onPlayClickSound(2);
                        onChangePassStyle('PARTNER');
                      }}
                      className="w-full cursor-pointer rounded-[18px] p-[2px] text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                      style={{
                        background:
                          passPlayStyle === 'PARTNER'
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%)'
                            : 'linear-gradient(180deg, #FACC15 0%, #92400E 100%)',
                      }}
                    >
                      <div
                        className={[
                          'flex min-h-[62px] sm:min-h-[70px] w-full items-center gap-3 rounded-[16px] px-3.5 py-2',
                          passPlayStyle === 'PARTNER'
                            ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-slate-900 shadow-inner'
                            : 'bg-gradient-to-b from-[#081F5C] to-[#04123D] text-white',
                        ].join(' ')}
                      >
                        {/* Red + Green Dual Partner Silhouettes */}
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                          <svg viewBox="0 0 48 44" className="h-11 w-12 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]" aria-hidden="true">
                            {/* Red Partner Left */}
                            <circle cx="16" cy="14" r="6.5" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.2" />
                            <path
                              d="M 4 38 C 4 27 9.5 23.5 16 23.5 C 22.5 23.5 28 27 28 38 Z"
                              fill="#DC2626"
                              stroke="#7F1D1D"
                              strokeWidth="1.2"
                            />
                            {/* Green Partner Right */}
                            <circle cx="32" cy="16" r="6.5" fill="#4ADE80" stroke="#14532D" strokeWidth="1.2" />
                            <path
                              d="M 20 39 C 20 28.5 25.5 25 32 25 C 38.5 25 44 28.5 44 39 Z"
                              fill="#22C55E"
                              stroke="#14532D"
                              strokeWidth="1.2"
                            />
                          </svg>
                        </div>

                        <div className="flex-1">
                          <span className="block text-[15px] font-extrabold leading-tight">
                            Play with a partner
                          </span>
                          <span
                            className={[
                              'mt-0.5 block text-[11px] font-medium leading-snug',
                              passPlayStyle === 'PARTNER' ? 'text-slate-700' : 'text-sky-200',
                            ].join(' ')}
                          >
                            4P Teams: Red &amp; Green (A)
                            <br />
                            vs Blue &amp; Yellow (B)
                          </span>
                        </div>

                        {/* Radio Check Indicator */}
                        <span
                          className={[
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                            passPlayStyle === 'PARTNER'
                              ? 'border-[#92400E] bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-slate-950 shadow-sm'
                              : 'border-sky-300/60 bg-transparent',
                          ].join(' ')}
                        >
                          {passPlayStyle === 'PARTNER' && <Check className="h-4 w-4 stroke-[3.2]" />}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Glossy Green "Next >" Button */}
                  <button
                    type="button"
                    onClick={onNextFromStyle}
                    className="group mt-2.5 w-full cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="relative flex min-h-[42px] sm:min-h-[46px] w-full items-center justify-center overflow-hidden rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #52F340 0%, #15AC22 52%, #076D11 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <span
                        className="text-[19px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Next
                      </span>
                      <ChevronRight className="absolute right-5 h-6 w-6 stroke-[3.2] text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>

                  {/* Glossy Blue "< Back" Button */}
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClickSound(0);
                      onBackToHome();
                    }}
                    className="group mt-2 w-[64%] cursor-pointer rounded-full p-[2.5px] shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-full px-5"
                      style={{
                        background:
                          'linear-gradient(180deg, #5BB6FF 0%, #1668E8 52%, #0A379B 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.4)',
                      }}
                    >
                      <ChevronLeft className="h-5 w-5 stroke-[3.2] text-white" />
                      <span
                        className="text-[16px] font-extrabold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,40,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Back
                      </span>
                    </div>
                  </button>
                </>
              )}

              {/* STEP 2: SELECT PLAYERS (2, 3, 4 SHIELD CARDS) */}
              {isPlayersStep && (
                <>
                  {/* Purple & Gold Banner Header */}
                  <div
                    className="-mt-1 w-[92%] rounded-full p-[2px] shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="rounded-full py-1.5 text-center"
                      style={{
                        background: 'linear-gradient(180deg, #6D28D9 0%, #4C1D95 55%, #2E1065 100%)',
                      }}
                    >
                      <h2
                        className="text-[22px] font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Select Players
                      </h2>
                    </div>
                  </div>

                  <p className="mt-1.5 text-center text-[12.5px] sm:text-[13.5px] font-semibold text-white">
                    {playMode === 'WIFI_FRIENDS'
                      ? 'Choose 2, 3 or 4 Wi-Fi players'
                      : 'Choose number of players'}
                  </p>

                  {/* Gold Ornament Divider — ★ — */}
                  <div className="my-1 flex w-44 items-center justify-center gap-2">
                    <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-[#FACC15]" />
                    <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FEF08A]" />
                    <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-[#FACC15]" />
                  </div>

                  {/* 3 Side-by-Side Shield Cards: 2 Players (Blue), 3 Players (Green), 4 Players (Orange-Gold) */}
                  <div
                    className="mt-1 grid w-full grid-cols-3 gap-2"
                    role="radiogroup"
                    aria-label="Number of players"
                  >
                    {(
                      [
                        {
                          count: 2 as const,
                          bg: 'linear-gradient(180deg, #4EA8FF 0%, #1762E6 52%, #083296 100%)',
                          groupTop: '#DBEAFE',
                          groupBottom: '#60A5FA',
                          groupStroke: '#1E3A8A',
                        },
                        {
                          count: 3 as const,
                          bg: 'linear-gradient(180deg, #64F545 0%, #14B222 52%, #066C11 100%)',
                          groupTop: '#ECFCCB',
                          groupBottom: '#A3E635',
                          groupStroke: '#14532D',
                        },
                        {
                          count: 4 as const,
                          bg: 'linear-gradient(180deg, #FFE033 0%, #FF8A00 52%, #B43807 100%)',
                          groupTop: '#FEF9C3',
                          groupBottom: '#FACC15',
                          groupStroke: '#78350F',
                        },
                      ] as const
                    ).map((card) => {
                      const isSelected = selectedPlayerCount === card.count;
                      return (
                        <button
                          key={card.count}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            onPlayClickSound(card.count - 2);
                            onSelectPlayerCount(card.count);
                          }}
                          aria-label={`${card.count} Players`}
                          className={[
                            'group relative flex cursor-pointer flex-col items-center justify-between p-[3.5px] transition-all duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300',
                            isSelected
                              ? 'z-10 scale-[1.05] shadow-[0_0_22px_rgba(254,240,138,0.68),0_12px_24px_rgba(0,0,0,0.55)]'
                              : 'opacity-85 shadow-[0_10px_20px_rgba(0,0,0,0.45)] hover:scale-[1.03] hover:opacity-100',
                          ].join(' ')}
                          style={{
                            clipPath:
                              'polygon(14% 0%, 86% 0%, 100% 10%, 100% 84%, 50% 100%, 0% 84%, 0% 10%)',
                            background: isSelected
                              ? 'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 40%, #F59E0B 100%)'
                              : 'linear-gradient(180deg, #FFF7B2 0%, #FACC15 45%, #B45309 100%)',
                          }}
                        >
                          <div
                            className="relative flex min-h-[clamp(82px,11.5dvh,102px)] w-full flex-col items-center justify-between overflow-hidden px-1 pt-1.5 pb-2"
                            style={{
                              clipPath:
                                'polygon(14% 0%, 86% 0%, 100% 10%, 100% 84%, 50% 100%, 0% 84%, 0% 10%)',
                              background: card.bg,
                              boxShadow: isSelected
                                ? 'inset 0 0 0 2px rgba(255,255,255,0.75)'
                                : undefined,
                            }}
                          >
                            {/* Top gloss highlight */}
                            <div
                              className="pointer-events-none absolute inset-x-1 top-0.5 h-[42%] opacity-40"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 100%)',
                              }}
                              aria-hidden="true"
                            />

                            {/* Selected Check Badge */}
                            {isSelected && (
                              <span
                                className="absolute top-1 right-2 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-[#78350F] bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-slate-950 shadow-sm"
                                aria-hidden="true"
                              >
                                <Check className="h-3 w-3 stroke-[3.4]" />
                              </span>
                            )}

                            <div className="relative z-10 flex flex-col items-center">
                              <span
                                className="text-[26px] sm:text-[29px] font-black leading-none text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                                style={{ fontFamily: 'var(--font-display)' }}
                              >
                                {card.count}
                              </span>
                              <span className="mt-0.5 text-[11px] sm:text-[12px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                                Players
                              </span>
                            </div>

                            <div className="relative z-10 mt-0.5 scale-[0.82] sm:scale-90">
                              <GroupSilhouetteSvg
                                tintTop={card.groupTop}
                                tintBottom={card.groupBottom}
                                stroke={card.groupStroke}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Coin-Stake Selector + Dynamic Total (ONLY in AI / Computer mode) */}
                  {playMode === 'COMPUTER' && (
                    <div
                      className="mt-2 w-full rounded-[18px] border-[1.8px] border-[#FACC15]/85 bg-gradient-to-b from-[#07194D] to-[#030B29] px-3 py-1.5 shadow-[inset_0_2px_8px_rgba(147,197,253,0.18),0_6px_14px_rgba(0,0,0,0.4)]"
                      aria-label="Entry stake and total pot"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {/* Minus / Coin Stake / Plus */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (stakeAmount <= MIN_STAKE) return;
                              onPlayClickSound(0);
                              onChangeStake(getPrevStake(stakeAmount));
                            }}
                            disabled={stakeAmount <= MIN_STAKE}
                            aria-label="Decrease stake coins"
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#FEF08A] bg-gradient-to-b from-[#F59E0B] to-[#B45309] text-white shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5 stroke-[3.2]" />
                          </button>

                          <div className="flex min-w-[78px] items-center justify-center gap-1 rounded-full border border-[#F5B82E]/70 bg-slate-950/75 px-2 py-0.5">
                            <span
                              className="flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#FEF08A] text-[10px] font-black text-[#78350F]"
                              style={{
                                background:
                                  'linear-gradient(145deg, #FEF08A 0%, #FACC15 55%, #D97706 100%)',
                              }}
                            >
                              $
                            </span>
                            <span
                              className="text-[14.5px] font-extrabold text-white tabular-nums"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {stakeAmount}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (stakeAmount >= MAX_STAKE) return;
                              onPlayClickSound(2);
                              onChangeStake(getNextStake(stakeAmount));
                            }}
                            disabled={stakeAmount >= MAX_STAKE}
                            aria-label="Increase stake coins"
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#DCFCE7] bg-gradient-to-b from-[#5BEA50] to-[#16A32A] text-white shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5 stroke-[3.2]" />
                          </button>
                        </div>

                        {/* Dynamic Total Badge */}
                        <div className="flex items-center gap-1.5 rounded-full border border-[#FACC15]/80 bg-gradient-to-b from-[#163487] to-[#0B1B52] px-2.5 py-1 shadow-inner">
                          <span className="text-[10.5px] font-bold tracking-wide text-sky-200 uppercase">
                            Total
                          </span>
                          <span
                            className="text-[15px] font-black text-[#FDE047] tabular-nums"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {totalPot}
                          </span>
                        </div>
                      </div>

                      {/* Live Stake Calculation Breakdown */}
                      <div className="mt-1 flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-sky-200 tabular-nums">{breakdownText}</span>
                        {!hasEnoughCoins && (
                          <button
                            type="button"
                            onClick={onOpenCoins}
                            className="cursor-pointer font-bold text-rose-300 underline hover:text-rose-200"
                          >
                            +Free Coins
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Glossy Green Gold-Bordered "Next >" Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (playMode === 'COMPUTER' && !hasEnoughCoins) {
                        onOpenCoins();
                        return;
                      }
                      onConfirmPlayerCount();
                    }}
                    className="group mt-2 w-[90%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.48)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="relative flex min-h-[40px] w-full items-center justify-center overflow-hidden rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #52F340 0%, #15AC22 52%, #076D11 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <span
                        className="text-[18px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Next
                      </span>
                      <ChevronRight className="absolute right-5 h-6 w-6 stroke-[3.2] text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>

                  {/* Glossy Purple Gold-Bordered "< Back" Button */}
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClickSound(0);
                      onBackFromPlayers();
                    }}
                    className="group mt-1.5 w-[76%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.5)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="flex min-h-[35px] w-full items-center justify-center gap-2 rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #D946EF 0%, #9319BD 52%, #5B0B7A 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.42)',
                      }}
                    >
                      <ChevronLeft className="h-4.5 w-4.5 stroke-[3.2] text-white" />
                      <span
                        className="text-[16px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(40,0,60,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Back
                      </span>
                    </div>
                  </button>
                </>
              )}

              {/* STEP 2.5 (COMPUTER MODE): NORMAL MODE VS BLOCK RULE */}
              {isComputerRuleStep && (
                <>
                  {/* Purple & Gold Banner Header */}
                  <div
                    className="-mt-1 w-[92%] rounded-full p-[2px] shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="rounded-full py-1.5 text-center"
                      style={{
                        background: 'linear-gradient(180deg, #6D28D9 0%, #4C1D95 55%, #2E1065 100%)',
                      }}
                    >
                      <h2
                        className="text-[20px] sm:text-[22px] font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Game Rule
                      </h2>
                    </div>
                  </div>

                  <p className="mt-1.5 text-center text-[12px] sm:text-[13px] font-semibold text-white">
                    {selectedPlayerCount} Players · Choose how to unlock home
                  </p>

                  {/* Gold Ornament Divider — ★ — */}
                  <div className="my-1 flex w-44 items-center justify-center gap-2">
                    <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-[#FACC15]" />
                    <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FEF08A]" />
                    <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-[#FACC15]" />
                  </div>

                  {/* Two Selectable Rule Cards: Normal Mode vs Block Rule */}
                  <div
                    className="mt-1 flex w-full flex-col gap-2"
                    role="radiogroup"
                    aria-label="Computer game mode rule"
                  >
                    {/* Option 1: Normal Mode */}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={computerRuleMode === 'NORMAL'}
                      onClick={() => {
                        onPlayClickSound(0);
                        onChangeComputerRuleMode('NORMAL');
                      }}
                      className="w-full cursor-pointer rounded-[18px] p-[2px] text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                      style={{
                        background:
                          computerRuleMode === 'NORMAL'
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%)'
                            : 'linear-gradient(180deg, #FACC15 0%, #92400E 100%)',
                      }}
                    >
                      <div
                        className={[
                          'flex items-center justify-between gap-2.5 rounded-[16px] px-3 py-2.5',
                          computerRuleMode === 'NORMAL'
                            ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-slate-900 shadow-inner'
                            : 'bg-gradient-to-b from-[#081F5C] to-[#04123D] text-white',
                        ].join(' ')}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={[
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm',
                              computerRuleMode === 'NORMAL'
                                ? 'border-emerald-600/40 bg-emerald-500 text-white'
                                : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-300',
                            ].join(' ')}
                          >
                            <ShieldCheck className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <span
                              className="block text-[14.5px] font-black leading-tight"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              Normal Mode
                            </span>
                            <span
                              className={[
                                'mt-0.5 block text-[11px] font-medium leading-snug',
                                computerRuleMode === 'NORMAL' ? 'text-slate-700' : 'text-sky-200',
                              ].join(' ')}
                            >
                              Standard Ludo gameplay as usual
                            </span>
                          </div>
                        </div>

                        <span
                          className={[
                            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                            computerRuleMode === 'NORMAL'
                              ? 'border-[#92400E] bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-slate-950 shadow-sm'
                              : 'border-sky-300/60 bg-transparent',
                          ].join(' ')}
                        >
                          {computerRuleMode === 'NORMAL' && <Check className="h-3.5 w-3.5 stroke-[3.2]" />}
                        </span>
                      </div>
                    </button>

                    {/* Option 2: Block Rule */}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={computerRuleMode === 'BLOCK'}
                      onClick={() => {
                        onPlayClickSound(2);
                        onChangeComputerRuleMode('BLOCK');
                      }}
                      className="w-full cursor-pointer rounded-[18px] p-[2px] text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                      style={{
                        background:
                          computerRuleMode === 'BLOCK'
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%)'
                            : 'linear-gradient(180deg, #FACC15 0%, #92400E 100%)',
                      }}
                    >
                      <div
                        className={[
                          'flex items-center justify-between gap-2.5 rounded-[16px] px-3 py-2.5',
                          computerRuleMode === 'BLOCK'
                            ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-slate-900 shadow-inner'
                            : 'bg-gradient-to-b from-[#081F5C] to-[#04123D] text-white',
                        ].join(' ')}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={[
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm',
                              computerRuleMode === 'BLOCK'
                                ? 'border-amber-600/45 bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                                : 'border-amber-400/45 bg-amber-500/20 text-amber-300',
                            ].join(' ')}
                          >
                            <Lock className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <span
                              className="block text-[14.5px] font-black leading-tight"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              Block Rule
                            </span>
                            <span
                              className={[
                                'mt-0.5 block text-[11px] font-medium leading-snug',
                                computerRuleMode === 'BLOCK' ? 'text-slate-700' : 'text-sky-200',
                              ].join(' ')}
                            >
                              Home stays blocked until 1 capture
                            </span>
                          </div>
                        </div>

                        <span
                          className={[
                            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                            computerRuleMode === 'BLOCK'
                              ? 'border-[#92400E] bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-slate-950 shadow-sm'
                              : 'border-sky-300/60 bg-transparent',
                          ].join(' ')}
                        >
                          {computerRuleMode === 'BLOCK' && <Check className="h-3.5 w-3.5 stroke-[3.2]" />}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Glossy Green Gold-Bordered "Next >" Button */}
                  <button
                    type="button"
                    onClick={onConfirmComputerRule}
                    className="group mt-2.5 w-[90%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.48)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="relative flex min-h-[40px] w-full items-center justify-center overflow-hidden rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #52F340 0%, #15AC22 52%, #076D11 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <span
                        className="text-[18px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Next
                      </span>
                      <ChevronRight className="absolute right-5 h-6 w-6 stroke-[3.2] text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>

                  {/* Glossy Purple Gold-Bordered "< Back" Button */}
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClickSound(0);
                      onBackFromComputerRule();
                    }}
                    className="group mt-1.5 w-[76%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.5)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="flex min-h-[35px] w-full items-center justify-center gap-2 rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #D946EF 0%, #9319BD 52%, #5B0B7A 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.42)',
                      }}
                    >
                      <ChevronLeft className="h-4.5 w-4.5 stroke-[3.2] text-white" />
                      <span
                        className="text-[16px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(40,0,60,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Back
                      </span>
                    </div>
                  </button>
                </>
              )}

              {/* STEP 3 (FRIENDS / PASS N PLAY): TOKEN STYLE SELECTION */}
              {isTokensStep && (
                <>
                  {/* Purple & Gold Banner Header */}
                  <div
                    className="-mt-1 w-[92%] rounded-full p-[2px] shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="rounded-full py-1.5 text-center"
                      style={{
                        background: 'linear-gradient(180deg, #6D28D9 0%, #4C1D95 55%, #2E1065 100%)',
                      }}
                    >
                      <h2
                        className="text-[21px] font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Select Token
                      </h2>
                    </div>
                  </div>

                  <p className="mt-1.5 text-center text-[12.5px] sm:text-[13px] font-semibold text-white">
                    Choose your pawn design
                  </p>

                  {/* Gold Ornament Divider — ★ — */}
                  <div className="my-1 flex w-44 items-center justify-center gap-2">
                    <span className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-[#FACC15]" />
                    <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#FEF08A]" />
                    <span className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-[#FACC15]" />
                  </div>

                  {/* Two Selectable Token Style Cards (Classic Disc vs Attached 3D Pawns) */}
                  <div
                    className="mt-1 flex w-full flex-col gap-2"
                    role="radiogroup"
                    aria-label="Choose pawn style"
                  >
                    {/* Option (a): Current in-game token design */}
                    <div
                      role="radio"
                      aria-checked={tokenStyle === 'CLASSIC'}
                      tabIndex={0}
                      onClick={() => {
                        onPlayClickSound(0);
                        onSelectTokenStyle('CLASSIC');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onPlayClickSound(0);
                          onSelectTokenStyle('CLASSIC');
                        }
                      }}
                      className="w-full cursor-pointer rounded-[18px] p-[2px] transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                      style={{
                        background:
                          tokenStyle === 'CLASSIC'
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%)'
                            : 'linear-gradient(180deg, #FACC15 0%, #92400E 100%)',
                      }}
                    >
                      <div
                        className={[
                          'flex items-center justify-between gap-2.5 rounded-[16px] px-3 py-2.5',
                          tokenStyle === 'CLASSIC'
                            ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-slate-900 shadow-inner'
                            : 'bg-gradient-to-b from-[#081F5C] to-[#04123D] text-white',
                        ].join(' ')}
                      >
                        <div className="flex flex-1 flex-col gap-1">
                          <span className="text-[13.5px] font-extrabold leading-tight">
                            Classic Tokens
                          </span>
                          <div className="flex h-11 w-full items-center justify-center rounded-xl border border-slate-300/45 bg-white/95 px-2 shadow-inner">
                            <ClassicTokenSetSvg />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayClickSound(0);
                            onSelectTokenStyle('CLASSIC');
                          }}
                          className={[
                            'flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-[12.5px] font-extrabold shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95',
                            tokenStyle === 'CLASSIC'
                              ? 'border-[#15803D] bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white'
                              : 'border-[#FACC15] bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] text-white',
                          ].join(' ')}
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {tokenStyle === 'CLASSIC' && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          <span>{tokenStyle === 'CLASSIC' ? 'Selected' : 'Select'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Option (b): Newly attached 3D pawns style */}
                    <div
                      role="radio"
                      aria-checked={tokenStyle === 'PAWN_3D'}
                      tabIndex={0}
                      onClick={() => {
                        onPlayClickSound(2);
                        onSelectTokenStyle('PAWN_3D');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onPlayClickSound(2);
                          onSelectTokenStyle('PAWN_3D');
                        }
                      }}
                      className="w-full cursor-pointer rounded-[18px] p-[2px] transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                      style={{
                        background:
                          tokenStyle === 'PAWN_3D'
                            ? 'linear-gradient(180deg, #FEF08A 0%, #F59E0B 100%)'
                            : 'linear-gradient(180deg, #FACC15 0%, #92400E 100%)',
                      }}
                    >
                      <div
                        className={[
                          'flex items-center justify-between gap-2.5 rounded-[16px] px-3 py-2.5',
                          tokenStyle === 'PAWN_3D'
                            ? 'bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] text-slate-900 shadow-inner'
                            : 'bg-gradient-to-b from-[#081F5C] to-[#04123D] text-white',
                        ].join(' ')}
                      >
                        <div className="flex flex-1 flex-col gap-1">
                          <span className="text-[13.5px] font-extrabold leading-tight">
                            3D Ludo Pawns
                          </span>
                          <div className="flex h-11 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-300/50 bg-white px-1 shadow-inner">
                            <img
                              src="/assets/aistudio/images__9__c83e8d3d.jpeg"
                              alt="3D glossy Ludo pawns"
                              className="h-full w-full scale-110 object-contain"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayClickSound(2);
                            onSelectTokenStyle('PAWN_3D');
                          }}
                          className={[
                            'flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-[12.5px] font-extrabold shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95',
                            tokenStyle === 'PAWN_3D'
                              ? 'border-[#15803D] bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-white'
                              : 'border-[#FACC15] bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] text-white',
                          ].join(' ')}
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {tokenStyle === 'PAWN_3D' && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          <span>{tokenStyle === 'PAWN_3D' ? 'Selected' : 'Select'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Glossy Green Gold-Bordered "Next >" Button */}
                  <button
                    type="button"
                    onClick={onConfirmTokenStyle}
                    className="group mt-2.5 w-[90%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.48)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="relative flex min-h-[40px] w-full items-center justify-center overflow-hidden rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #52F340 0%, #15AC22 52%, #076D11 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <span
                        className="text-[18px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Next
                      </span>
                      <ChevronRight className="absolute right-5 h-6 w-6 stroke-[3.2] text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>

                  {/* Glossy Purple Gold-Bordered "< Back" Button */}
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClickSound(0);
                      onBackFromTokens();
                    }}
                    className="group mt-1.5 w-[76%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.5)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="flex min-h-[35px] w-full items-center justify-center gap-2 rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #D946EF 0%, #9319BD 52%, #5B0B7A 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.42)',
                      }}
                    >
                      <ChevronLeft className="h-4.5 w-4.5 stroke-[3.2] text-white" />
                      <span
                        className="text-[16px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(40,0,60,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Back
                      </span>
                    </div>
                  </button>
                </>
              )}

              {/* STEP 3 (PLAY WITH FRIENDS WI-FI / HOTSPOT): PLAYER IDs ENTRY & LIVE PEER SYNC */}
              {isWifiIdsStep && (
                <>
                  {/* Purple & Gold Banner Header */}
                  <div
                    className="-mt-1 w-[94%] rounded-full p-[2px] shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="flex items-center justify-center gap-1.5 rounded-full py-1 text-center"
                      style={{
                        background: 'linear-gradient(180deg, #6D28D9 0%, #4C1D95 55%, #2E1065 100%)',
                      }}
                    >
                      <Wifi className="h-4 w-4 text-[#FDE047]" />
                      <h2
                        className="text-[18px] sm:text-[20px] font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Play With Friends
                      </h2>
                    </div>
                  </div>

                  <p className="mt-1 text-center text-[11.5px] font-semibold text-sky-100">
                    Local Wi-Fi / Hotspot · {selectedPlayerCount} Players
                  </p>

                  {/* Pre-filled Device Player ID Card (Player 1) */}
                  <div className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-2xl border border-[#FACC15]/85 bg-gradient-to-b from-[#0C266D] to-[#061340] px-3 py-1.5 shadow-inner">
                    <div className="min-w-0 flex-1 text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                          Your Player ID
                        </span>
                        <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#FDE047]">
                          {wifiIsHost ? 'Host · Any Can Start' : `Linked · Host ${wifiHostPlayerId || 'Auto'}`}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span
                          className="text-[16px] font-black tracking-[0.14em] text-[#FDE047] tabular-nums"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {profile.playerId || '......'}
                        </span>
                        {wifiLocalIp && (
                          <span className="truncate text-[10px] font-semibold text-sky-300/80">
                            {wifiLocalIp}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onPlayClickSound(1);
                        if (profile.playerId && typeof navigator !== 'undefined' && navigator.clipboard) {
                          void navigator.clipboard.writeText(profile.playerId).catch(() => {});
                        }
                        setCopiedId(true);
                        window.setTimeout(() => setCopiedId(false), 1400);
                      }}
                      className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-amber-300/70 bg-amber-400/20 px-2.5 py-1 text-[11px] font-extrabold text-[#FEF08A] transition hover:bg-amber-400/30 active:scale-95"
                    >
                      {copiedId ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-300" />
                          <span className="text-emerald-200">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Friend Player ID Inputs (1 for 2P, 2 for 3P, 3 for 4P) */}
                  <div className="mt-1.5 flex w-full flex-col gap-1.5">
                    {Array.from({ length: selectedPlayerCount - 1 }).map((_, idx) => {
                      const val = wifiFriendIds[idx] ?? '';
                      const cleanVal = val.trim();
                      const isSelf = cleanVal.length > 0 && cleanVal === profile.playerId;
                      const isConnected = cleanVal.length >= 4 && wifiConnectedIds.includes(cleanVal);
                      const discovered = cleanVal.length >= 4 ? wifiDiscoveredPeers[cleanVal] : undefined;

                      let badgeLabel = 'Enter ID';
                      let badgeClass = 'border-slate-500/40 bg-slate-800/70 text-slate-300';
                      if (isSelf) {
                        badgeLabel = 'Own ID';
                        badgeClass = 'border-rose-400/60 bg-rose-500/20 text-rose-200';
                      } else if (isConnected) {
                        badgeLabel = 'Connected';
                        badgeClass = 'border-emerald-400/70 bg-emerald-500/25 text-emerald-200';
                      } else if (discovered) {
                        badgeLabel = 'Found';
                        badgeClass = 'border-amber-300/70 bg-amber-500/25 text-amber-200';
                      } else if (cleanVal.length >= 4) {
                        badgeLabel = 'Searching...';
                        badgeClass = 'border-sky-400/60 bg-sky-500/20 text-sky-200';
                      }

                      return (
                        <div
                          key={idx}
                          className="flex w-full items-center gap-2 rounded-xl border border-sky-300/30 bg-[#051238]/90 px-2.5 py-1.5"
                        >
                          <span className="shrink-0 text-[11px] font-extrabold text-sky-200">
                            Friend {idx + 1}
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={8}
                            value={val}
                            onChange={(e) => {
                              const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                              onChangeWifiFriendId(idx, digitsOnly);
                            }}
                            placeholder="6-digit Player ID"
                            aria-label={`Friend ${idx + 1} Player ID`}
                            className="min-w-0 flex-1 bg-transparent text-[13.5px] font-extrabold tracking-wider text-white placeholder:text-xs placeholder:font-medium placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none tabular-nums"
                          />
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                          >
                            {badgeLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Optional Host IP Fallback + Refresh Peer Scan */}
                  <div className="mt-1.5 flex w-full items-center justify-between gap-2 px-0.5">
                    <button
                      type="button"
                      onClick={() => setShowManualIp((v) => !v)}
                      className="cursor-pointer text-[10.5px] font-bold text-sky-200 underline decoration-sky-300/60 hover:text-white"
                    >
                      {showManualIp ? 'Hide Host IP' : 'Manual Host IP (optional)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClickSound(0);
                        onReconnectWifi();
                      }}
                      className="flex cursor-pointer items-center gap-1 rounded-full border border-sky-300/40 bg-sky-500/20 px-2.5 py-0.5 text-[10.5px] font-bold text-sky-100 hover:bg-sky-500/30 active:scale-95"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {showManualIp && (
                    <div className="mt-1 flex w-full items-center gap-2 rounded-xl border border-sky-300/35 bg-[#040E2E] px-2.5 py-1">
                      <span className="shrink-0 text-[10.5px] font-bold text-sky-200">Host IP</span>
                      <input
                        type="text"
                        value={wifiManualHostIp}
                        onChange={(e) => onChangeWifiManualIp(e.target.value.trim())}
                        placeholder="e.g. 192.168.43.1"
                        aria-label="Manual Host IP"
                        className="min-w-0 flex-1 bg-transparent text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                  )}

                  {wifiStatusText && (
                    <p className="mt-1 w-full rounded-lg bg-slate-950/45 px-2.5 py-1 text-center text-[10.5px] font-semibold leading-tight text-amber-200">
                      {wifiStatusText}
                    </p>
                  )}

                  {/* Glossy Green Gold-Bordered "Next >" / "Start Match" Button */}
                  <button
                    type="button"
                    onClick={onConfirmWifiStart}
                    className="group mt-2 w-[92%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.48)] transition-transform duration-150 hover:scale-[1.018] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="relative flex min-h-[38px] w-full items-center justify-center overflow-hidden rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #52F340 0%, #15AC22 52%, #076D11 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <span
                        className="text-[17px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Start Match
                      </span>
                      <ChevronRight className="absolute right-5 h-5.5 w-5.5 stroke-[3.2] text-white drop-shadow-[0_1.5px_2px_rgba(0,40,0,0.75)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>

                  {/* Glossy Purple Gold-Bordered "< Back" Button */}
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClickSound(0);
                      onBackFromWifiIds();
                    }}
                    className="group mt-1.5 w-[76%] cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_20px_rgba(0,0,0,0.5)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    style={{
                      background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
                    }}
                  >
                    <div
                      className="flex min-h-[34px] w-full items-center justify-center gap-2 rounded-full px-6"
                      style={{
                        background:
                          'linear-gradient(180deg, #D946EF 0%, #9319BD 52%, #5B0B7A 100%)',
                        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.42)',
                      }}
                    >
                      <ChevronLeft className="h-4.5 w-4.5 stroke-[3.2] text-white" />
                      <span
                        className="text-[15.5px] font-extrabold tracking-wide text-white drop-shadow-[0_1.5px_2px_rgba(40,0,60,0.75)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        Back
                      </span>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* LOWER PAWNS + DIE + BOARD EDGE (Step 1) OR GOLDEN PEDESTAL RIM (Step 2) */}
        <div className="pointer-events-none relative mx-auto w-full max-w-[430px] shrink-0 overflow-hidden">
          {!isStep2 ? (
            /* Step 1 Bottom: Perspective Board Edge + Red & Green Pawns + Center Die */
            <svg viewBox="0 0 430 96" className="h-[clamp(52px,8.5dvh,86px)] w-full" aria-hidden="true">
              {/* Golden side ribbons */}
              <polygon points="0,30 130,52 108,96 0,96" fill="#D97706" opacity="0.88" />
              <polygon points="430,30 300,52 322,96 430,96" fill="#D97706" opacity="0.88" />
              {/* Perspective board slab */}
              <polygon
                points="28,48 402,48 430,96 0,96"
                fill="#FFFFFF"
                stroke="#FACC15"
                strokeWidth="3"
              />
              {/* Colored perspective cells along bottom board edge */}
              <polygon points="28,48 115,48 80,96 0,96" fill="#DC2626" opacity="0.92" />
              <polygon points="115,48 175,48 158,96 80,96" fill="#1D6CEB" opacity="0.9" />
              <polygon points="175,48 255,48 272,96 158,96" fill="#E2E8F0" />
              <polygon points="255,48 315,48 350,96 272,96" fill="#EAB308" opacity="0.92" />
              <polygon points="315,48 402,48 430,96 350,96" fill="#16A34A" opacity="0.92" />
              <g stroke="#94A3B8" strokeWidth="1" opacity="0.55">
                <line x1="16" y1="70" x2="414" y2="70" />
                <line x1="215" y1="48" x2="215" y2="96" />
              </g>
              {/* Red Pawn Left, White Die Center, Green Pawn Right */}
              <g transform="translate(56, 8) scale(0.95)">
                <PawnMiniSvg color="red" className="h-20 w-16" />
              </g>
              <g transform="translate(170, 8) scale(0.95)">
                <IsometricDieSvg className="h-20 w-20" variant="pedestal" />
              </g>
              <g transform="translate(314, 8) scale(0.95)">
                <PawnMiniSvg color="green" className="h-20 w-16" />
              </g>
            </svg>
          ) : (
            /* Step 2 Bottom: Glowing Golden Star-Studded Circular Pedestal + Red/Green Pawns + Die */
            <svg viewBox="0 0 430 108" className="h-[clamp(48px,8dvh,78px)] w-full" aria-hidden="true">
              <defs>
                <radialGradient id="pedestalFloor" cx="50%" cy="40%" r="55%">
                  <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.8" />
                  <stop offset="65%" stopColor="#1E3A8A" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#050B2E" />
                </radialGradient>
              </defs>
              {/* Star-studded circular golden pedestal */}
              <ellipse cx="215" cy="78" rx="205" ry="42" fill="#B45309" />
              <ellipse
                cx="215"
                cy="74"
                rx="202"
                ry="39"
                fill="url(#pedestalFloor)"
                stroke="#FACC15"
                strokeWidth="4.5"
              />
              <ellipse
                cx="215"
                cy="74"
                rx="168"
                ry="28"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2"
                strokeOpacity="0.65"
              />
              {/* Tiny golden stars along pedestal rim */}
              {[56, 110, 165, 265, 320, 374].map((sx, idx) => (
                <circle key={idx} cx={sx} cy={idx === 0 || idx === 5 ? 86 : 98} r="2.8" fill="#FEF08A" />
              ))}
              {/* Red Pawn Left, Glowing Die Center, Green Pawn Right */}
              <g transform="translate(46, 12) scale(0.98)">
                <PawnMiniSvg color="red" className="h-20 w-16" />
              </g>
              <g transform="translate(166, 8) scale(1.06)">
                <IsometricDieSvg className="h-20 w-20" variant="pedestal" />
              </g>
              <g transform="translate(320, 12) scale(0.98)">
                <PawnMiniSvg color="green" className="h-20 w-16" />
              </g>
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};
