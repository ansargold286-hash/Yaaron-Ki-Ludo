import React, { useEffect, useState } from 'react';
import { Crown, Trophy } from 'lucide-react';
import { COLOR_PALETTE, PLAYER_LABELS, PlayerColor } from '../game/ludoConfig';
import { getTeamPartner } from '../game/ludoEngine';
import { JhoomarDancer } from './HomeCelebrationOverlay';

export interface CoinSettlementInfo {
  from: number;
  to: number;
  delta: number;
  stake: number;
  totalPot: number;
  didUserWin: boolean;
}

interface GrandVictoryCelebrationProps {
  winner: PlayerColor;
  winnerName?: string;
  isPartnerMode: boolean;
  playMode: 'COMPUTER' | 'PASS_N_PLAY' | 'WIFI_FRIENDS';
  stats: { turns: number; captures: number };
  coinSettlement: CoinSettlementInfo | null;
  canAffordReplay: boolean;
  onPlayAgain: () => void;
  onGoHome: () => void;
}

const COLOR_DISPLAY_NAME: Record<PlayerColor, string> = {
  red: 'Red',
  blue: 'Blue',
  green: 'Green',
  yellow: 'Yellow',
};

const FESTIVE_SPARKS = [
  { cx: -120, cy: -52, fill: '#FACC15', r: 3.8, delay: 0 },
  { cx: -86, cy: -74, fill: '#FFFFFF', r: 3, delay: 140 },
  { cx: -48, cy: -88, fill: '#FB923C', r: 3.4, delay: 220 },
  { cx: 0, cy: -94, fill: '#FDE047', r: 4, delay: 70 },
  { cx: 48, cy: -86, fill: '#38BDF8', r: 3.2, delay: 190 },
  { cx: 92, cy: -70, fill: '#FFFFFF', r: 3.5, delay: 290 },
  { cx: 124, cy: -44, fill: '#FACC15', r: 3.6, delay: 110 },
  { cx: -112, cy: 16, fill: '#FDE047', r: 3.2, delay: 250 },
  { cx: 114, cy: 18, fill: '#FB923C', r: 3.4, delay: 160 },
  { cx: -66, cy: -30, fill: '#4ADE80', r: 2.8, delay: 340 },
  { cx: 68, cy: -28, fill: '#F472B6', r: 2.8, delay: 80 },
];

const FLYING_COIN_OFFSETS = [-52, -34, -18, 0, 18, 34, 52];

export const GrandVictoryCelebration: React.FC<GrandVictoryCelebrationProps> = ({
  winner,
  winnerName,
  isPartnerMode,
  playMode,
  stats,
  coinSettlement,
  canAffordReplay,
  onPlayAgain,
  onGoHome,
}) => {
  const palette = COLOR_PALETTE[winner];
  const partnerColor = isPartnerMode ? getTeamPartner(winner) : winner;

  const [displayedCoins, setDisplayedCoins] = useState<number>(
    coinSettlement ? coinSettlement.from : 1000
  );

  useEffect(() => {
    if (!coinSettlement) return;
    const { from, to } = coinSettlement;
    if (from === to) {
      setDisplayedCoins(to);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const duration = 950;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayedCoins(Math.round(from + (to - from) * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [coinSettlement]);

  const headline = isPartnerMode
    ? winner === 'red' || winner === 'green'
      ? 'Red & Green Win!'
      : 'Blue & Yellow Win!'
    : playMode === 'WIFI_FRIENDS'
      ? winnerName
        ? `${winnerName} Wins!`
        : `${COLOR_DISPLAY_NAME[winner]} House Wins!`
      : playMode === 'PASS_N_PLAY'
        ? `${COLOR_DISPLAY_NAME[winner]} House Wins!`
        : winner === 'red'
          ? 'Victory! You Win!'
          : `${PLAYER_LABELS[winner]} Wins`;

  const didUserWin = coinSettlement ? coinSettlement.didUserWin : true;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/78 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      {/* Festive radial celebration aura */}
      <div
        className="pointer-events-none fixed inset-0 opacity-75"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${palette.glow} 0%, rgba(15, 23, 42, 0.2) 52%, transparent 80%)`,
        }}
        aria-hidden="true"
      />

      <div className="relative flex w-full max-w-[356px] flex-col items-center gap-3 overflow-hidden rounded-[30px] border-2 border-[#FACC15] bg-gradient-to-b from-[#132E6B] via-[#0B1E4A] to-[#050E2B] px-6 pt-5 pb-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.78),0_0_40px_rgba(250,204,21,0.32)]">
        {/* Royal Crown + Trophy Emblem */}
        <div className="relative flex items-center justify-center">
          <div
            className="flex h-15 w-15 items-center justify-center rounded-full border-[3px] border-[#FEF08A] shadow-[0_0_26px_rgba(250,204,21,0.6)]"
            style={{
              background: `radial-gradient(circle at 35% 30%, ${palette.light} 0%, ${palette.main} 70%, ${palette.dark} 100%)`,
            }}
          >
            <Trophy className="h-7.5 w-7.5 text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]" />
          </div>
          <Crown className="absolute -top-3.5 h-6 w-6 fill-[#FACC15] text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]" />
        </div>

        {/* Title & House Subtitle */}
        <div>
          <p className="text-[11px] font-extrabold tracking-[0.14em] text-[#FDE047] uppercase">
            <span className="mr-1.5">Yaaron Ki Ludo</span>
            · {didUserWin ? 'Full House Victory' : 'Match Complete'}
          </p>
          <h2
            id="victory-title"
            className="mt-0.5 text-[25px] font-black leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {headline}
          </h2>
        </div>

        {/* Real Account Coin Balance + Win/Loss Coin Animation */}
        {coinSettlement && (
          <div className="relative flex flex-col items-center">
            {/* Flying animated coins (rising into balance on Win, dropping out on Loss) */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              aria-hidden="true"
            >
              {coinSettlement.delta !== 0 &&
                FLYING_COIN_OFFSETS.map((offsetX, idx) => (
                  <span
                    key={idx}
                    className={[
                      'absolute flex h-5 w-5 items-center justify-center rounded-full border border-[#FEF08A] text-[10px] font-black text-[#78350F] shadow-md',
                      coinSettlement.delta > 0 ? 'animate-coin-fly-in' : 'animate-coin-drop-out',
                    ].join(' ')}
                    style={
                      {
                        '--coin-x': `${offsetX}px`,
                        animationDelay: `${idx * 75}ms`,
                        background:
                          coinSettlement.delta > 0
                            ? 'linear-gradient(145deg, #FEF08A 0%, #FACC15 55%, #D97706 100%)'
                            : 'linear-gradient(145deg, #FCA5A5 0%, #EF4444 55%, #991B1B 100%)',
                        color: coinSettlement.delta > 0 ? '#78350F' : '#FFFFFF',
                      } as React.CSSProperties
                    }
                  >
                    $
                  </span>
                ))}
            </div>

            <div className="relative z-10 flex items-center gap-2 rounded-full border-[1.8px] border-[#FACC15] bg-slate-950/75 px-3.5 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#FEF08A] text-xs font-black text-[#78350F] shadow-sm"
                style={{
                  background: 'linear-gradient(145deg, #FEF08A 0%, #FACC15 55%, #D97706 100%)',
                }}
              >
                $
              </span>
              <span
                className="text-base font-black text-white tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {displayedCoins}
              </span>
              {coinSettlement.delta !== 0 && (
                <span
                  className={[
                    'animate-coin-delta-pop rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums',
                    coinSettlement.delta > 0
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                      : 'bg-rose-500/25 text-rose-300 border border-rose-400/50',
                  ].join(' ')}
                >
                  {coinSettlement.delta > 0
                    ? `+${coinSettlement.delta}`
                    : `${coinSettlement.delta}`}
                </span>
              )}
            </div>

            <p className="mt-1 text-[11px] font-semibold text-sky-200 tabular-nums">
              {coinSettlement.delta > 0
                ? `Pot ${coinSettlement.totalPot} · Won +${coinSettlement.delta} Coins`
                : coinSettlement.delta < 0
                  ? `Stake Lost · ${coinSettlement.delta} Coins Deducted`
                  : `Match Stake: ${coinSettlement.stake} Coins`}
            </p>
          </div>
        )}

        {/* Grand Jhoomar Celebration Stage */}
        <div className="relative flex w-full items-center justify-center rounded-2xl border border-[#FACC15]/40 bg-slate-950/45 py-1.5 shadow-inner">
          <svg
            viewBox="-142 -78 284 134"
            className="h-[118px] w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Stage Spotlight & Floor */}
            <ellipse
              cx="0"
              cy="40"
              rx="116"
              ry="18"
              fill="rgba(15, 23, 42, 0.75)"
              stroke="#FACC15"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
            <ellipse cx="0" cy="40" rx="88" ry="12" fill={palette.glow} />

            {/* Floating Confetti & Fireworks Sparks */}
            {FESTIVE_SPARKS.map((spark, idx) => (
              <circle
                key={idx}
                cx={spark.cx}
                cy={spark.cy}
                r={spark.r}
                fill={spark.fill}
                className="animate-jhoomar-confetti"
                style={{ animationDelay: `${spark.delay}ms` }}
              />
            ))}

            {/* 4 Jhoomar Dancers celebrating in winning house / partner team colors */}
            <JhoomarDancer color={winner} x={-86} y={4} scale={0.82} phaseDelayMs={0} />
            <JhoomarDancer
              color={partnerColor}
              x={-30}
              y={-6}
              scale={0.94}
              phaseDelayMs={130}
              mirror
            />
            <JhoomarDancer color={winner} x={30} y={-6} scale={0.94} phaseDelayMs={65} />
            <JhoomarDancer
              color={partnerColor}
              x={86}
              y={4}
              scale={0.82}
              phaseDelayMs={195}
              mirror
            />
          </svg>
        </div>

        <p className="text-xs font-semibold tabular-nums text-sky-200">
          {stats.turns} rolls · {stats.captures} captures
        </p>

        {/* Actions */}
        <div className="flex w-full flex-col gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[44px] w-full cursor-pointer rounded-2xl border-2 border-[#FEF08A] bg-gradient-to-b from-[#52F340] via-[#15AC22] to-[#076D11] px-6 py-2 text-base font-extrabold tracking-wide text-white shadow-[0_10px_24px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {canAffordReplay ? 'Play Again' : 'Change Stake'}
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="cursor-pointer py-1 text-xs font-bold tracking-wide text-sky-200 hover:text-white focus-visible:outline-none focus-visible:underline"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
};
