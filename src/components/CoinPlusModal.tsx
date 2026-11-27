import React, { useEffect, useRef, useState } from 'react';
import { Clock, Disc3, Lock, Sparkles, UserCheck, X } from 'lucide-react';

const SPIN_WIN_STORAGE_KEY = 'yaaron_ki_ludo_last_spin_win_at_v1';
const LAST_SPIN_INDEX_KEY = 'yaaron_ki_ludo_last_spin_index_v1';
const COOLDOWN_MS = 60 * 60 * 1000; // 1 hour per win

const WHEEL_SEGMENTS = [
  { amount: 5, fill: '#DC2626', accent: '#FCA5A5', text: '#FFFFFF' },
  { amount: 25, fill: '#16A34A', accent: '#86EFAC', text: '#FFFFFF' },
  { amount: 10, fill: '#2563EB', accent: '#93C5FD', text: '#FFFFFF' },
  { amount: 50, fill: '#7C3AED', accent: '#DDD6FE', text: '#FFFFFF' },
  { amount: 15, fill: '#EA580C', accent: '#FED7AA', text: '#FFFFFF' },
  { amount: 100, fill: '#FACC15', accent: '#FEF08A', text: '#451A03' },
  { amount: 20, fill: '#0891B2', accent: '#A5F3FC', text: '#FFFFFF' },
  { amount: 75, fill: '#DB2777', accent: '#FBCFE8', text: '#FFFFFF' },
] as const;

function getSecureRandomFloat(): number {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    window.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

function readLastSpinIndex(): number {
  if (typeof window === 'undefined') return -1;
  try {
    const raw = window.localStorage.getItem(LAST_SPIN_INDEX_KEY);
    const parsed = raw !== null ? Number(raw) : -1;
    return Number.isInteger(parsed) && parsed >= 0 && parsed < WHEEL_SEGMENTS.length ? parsed : -1;
  } catch {
    return -1;
  }
}

function readLastSpinWinAt(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(SPIN_WIN_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function formatCountdown(remainingMs: number): string {
  const totalSecs = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

interface CoinPlusModalProps {
  mode: 'CHOICE' | 'SPIN_ROLLER';
  coins: number;
  isProfileSet: boolean;
  onSelectProfileSetup: () => void;
  onOpenSpinRoller: () => void;
  onWinSpinCoins: (amount: number) => void;
  onPlayClickSound: (step?: number) => void;
  onClose: () => void;
}

export const CoinPlusModal: React.FC<CoinPlusModalProps> = ({
  mode,
  coins,
  isProfileSet,
  onSelectProfileSetup,
  onOpenSpinRoller,
  onWinSpinCoins,
  onPlayClickSound,
  onClose,
}) => {
  const [lastSpinWinAt, setLastSpinWinAt] = useState<number>(readLastSpinWinAt);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [wonAmount, setWonAmount] = useState<number | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) window.clearTimeout(spinTimerRef.current);
      tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const remainingMs = lastSpinWinAt > 0 ? Math.max(0, COOLDOWN_MS - (nowMs - lastSpinWinAt)) : 0;
  const isCooldownActive = remainingMs > 0;

  const handleStartSpin = () => {
    if (spinning || isCooldownActive || !isProfileSet) return;

    const prevIndex = readLastSpinIndex();
    const candidateIndices = WHEEL_SEGMENTS.map((_, idx) => idx).filter((idx) => idx !== prevIndex);
    const targetIndex =
      candidateIndices[Math.floor(getSecureRandomFloat() * candidateIndices.length)] ??
      Math.floor(getSecureRandomFloat() * WHEEL_SEGMENTS.length);

    const sliceAngle = 360 / WHEEL_SEGMENTS.length; // 45 deg
    // Center of slice targetIndex is at targetIndex * 45 deg clockwise from 12 o'clock.
    // Rotating the wheel clockwise by (360 - targetIndex * 45) places slice targetIndex under top pointer.
    const desiredMod = (360 - targetIndex * sliceAngle) % 360;
    const jitter = (getSecureRandomFloat() - 0.5) * 28; // stay cleanly inside +-22.5 deg slice
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const deltaToTarget = (((desiredMod + jitter - currentMod) % 360) + 360) % 360;
    const extraTurns = 5 + Math.floor(getSecureRandomFloat() * 4);
    const nextRotation = rotationDeg + 360 * extraTurns + deltaToTarget;

    // Derive final prize directly from where the pointer actually stops on the wheel
    const finalNorm = ((nextRotation % 360) + 360) % 360;
    const pointerAngle = (360 - finalNorm) % 360;
    const landedIndex = Math.round(pointerAngle / sliceAngle) % WHEEL_SEGMENTS.length;
    const prize = WHEEL_SEGMENTS[landedIndex].amount;

    setWonAmount(null);
    setSpinning(true);
    setRotationDeg(nextRotation);
    onPlayClickSound(1);

    // Subtle wheel tick clicks during spin
    tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    tickTimersRef.current = [];
    [180, 400, 650, 950, 1300, 1750, 2300, 2900].forEach((delay, idx) => {
      const tid = window.setTimeout(() => {
        onPlayClickSound(idx % 3);
      }, delay);
      tickTimersRef.current.push(tid);
    });

    spinTimerRef.current = window.setTimeout(() => {
      const winTime = Date.now();
      try {
        window.localStorage.setItem(SPIN_WIN_STORAGE_KEY, String(winTime));
        window.localStorage.setItem(LAST_SPIN_INDEX_KEY, String(landedIndex));
      } catch {
        // Ignore storage write error
      }
      setLastSpinWinAt(winTime);
      setNowMs(winTime);
      setSpinning(false);
      setWonAmount(prize);
      onWinSpinCoins(prize);
    }, 3450);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'CHOICE' ? 'Coins and Profile Options' : 'Spin Roller'}
    >
      <div className="relative w-full max-w-[348px] rounded-3xl border-2 border-[#FACC15] bg-gradient-to-b from-[#0E285E] to-[#061436] p-5 text-white shadow-[0_24px_56px_rgba(0,0,0,0.78)]">
        <button
          type="button"
          disabled={spinning}
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-slate-900/60 text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          <X className="h-4 w-4" />
        </button>

        {mode === 'CHOICE' ? (
          <div className="flex flex-col gap-3.5 text-center">
            <div className="flex flex-col items-center gap-1">
              <p className="text-xs font-extrabold tracking-wide text-sky-200">Yaaron Ki Ludo</p>
              <h2
                className="text-xl font-extrabold text-[#FDE047]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Choose an Option
              </h2>
              <div className="mt-0.5 inline-flex items-center gap-1.5 rounded-full border border-[#F5B82E]/80 bg-slate-950/65 px-3 py-1">
                <span
                  className="flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#FEF08A] text-[10px] font-black text-[#78350F]"
                  style={{
                    background: 'linear-gradient(145deg, #FEF08A 0%, #FACC15 55%, #D97706 100%)',
                  }}
                >
                  $
                </span>
                <span className="text-sm font-extrabold text-white tabular-nums">{coins} Coins</span>
              </div>
            </div>

            {/* Option 1: Set Profile */}
            <button
              type="button"
              onClick={onSelectProfileSetup}
              className="group w-full cursor-pointer rounded-2xl p-[2px] text-left transition-transform duration-150 hover:scale-[1.015] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
              style={{
                background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
              }}
            >
              <div
                className="flex items-center gap-3 rounded-[14px] px-3.5 py-3"
                style={{
                  background: 'linear-gradient(180deg, #1E4EC8 0%, #102B7A 58%, #071647 100%)',
                  boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.28)',
                }}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FEF08A]/70 bg-blue-950/65 text-[#FDE047]">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className="block text-[16px] font-extrabold leading-tight text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Set Profile
                  </span>
                  <span className="mt-0.5 block text-[11.5px] font-medium text-sky-200">
                    Set player name &amp; view stats
                  </span>
                </div>
              </div>
            </button>

            {/* Option 2: Spin Roller (5 to 100 Coins, 1 Win / Hour) */}
            <button
              type="button"
              onClick={onOpenSpinRoller}
              className="group w-full cursor-pointer rounded-2xl p-[2px] text-left transition-transform duration-150 hover:scale-[1.015] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
              style={{
                background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
              }}
            >
              <div
                className="flex items-center gap-3 rounded-[14px] px-3.5 py-3"
                style={{
                  background: 'linear-gradient(180deg, #27BE3B 0%, #0F841D 58%, #074C10 100%)',
                  boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.34)',
                }}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FEF08A]/80 bg-emerald-950/55 text-[#FEF08A]">
                  <Disc3 className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[16px] font-extrabold leading-tight text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      Spin Roller
                    </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/55 px-2 py-0.5 text-[10px] font-extrabold text-[#FEF08A] tabular-nums">
                        {!isProfileSet ? (
                          <>
                            <Lock className="h-2.5 w-2.5 text-amber-300" />
                            <span>Locked</span>
                          </>
                        ) : isCooldownActive ? (
                          formatCountdown(remainingMs)
                        ) : (
                          'Ready'
                        )}
                      </span>
                    </div>
                    <span className="mt-0.5 block text-[11.5px] font-medium text-emerald-100">
                      {!isProfileSet
                        ? 'Set & save your profile first to unlock'
                        : 'Win 5–100 coins · 1 win per hour'}
                    </span>
                </div>
              </div>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-sky-200">Yaaron Ki Ludo</p>
              <h2
                className="text-xl font-extrabold text-[#FDE047]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Spin Roller
              </h2>
              <p className="text-[11.5px] font-semibold text-sky-200">
                Win 5 to 100 Coins · 1 Free Win Every Hour
              </p>
            </div>

            {/* Prize Wheel + Top Pointer */}
            <div className="relative flex h-[212px] w-[212px] items-center justify-center">
              {/* Golden Top Pointer */}
              <svg
                viewBox="0 0 36 32"
                className="pointer-events-none absolute -top-2.5 left-1/2 z-20 h-8 w-8 -translate-x-1/2 drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)]"
                aria-hidden="true"
              >
                <polygon
                  points="18,30 4,4 32,4"
                  fill="#FACC15"
                  stroke="#78350F"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <circle cx="18" cy="8" r="3.2" fill="#FEF08A" />
              </svg>

              {/* Rotating Wheel SVG */}
              <div
                className="h-[200px] w-[200px] rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.65),0_0_24px_rgba(250,204,21,0.28)]"
                style={{
                  transform: `rotate(${rotationDeg}deg)`,
                  transition: 'transform 3450ms cubic-bezier(0.12, 0.85, 0.22, 1)',
                }}
              >
                <svg viewBox="0 0 220 220" className="h-full w-full">
                  <defs>
                    <linearGradient id="wheelRimGold" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFF7B2" />
                      <stop offset="50%" stopColor="#FACC15" />
                      <stop offset="100%" stopColor="#B45309" />
                    </linearGradient>
                  </defs>

                  {/* Outer Gold Rim */}
                  <circle cx="110" cy="110" r="108" fill="url(#wheelRimGold)" stroke="#78350F" strokeWidth="2" />
                  <circle cx="110" cy="110" r="98" fill="#061436" />

                  {/* 8 Colored Coin Slices */}
                  {WHEEL_SEGMENTS.map((seg, idx) => {
                    const startDeg = idx * 45 - 22.5;
                    const endDeg = startDeg + 45;
                    const midDeg = idx * 45;
                    const labelPos = polarToCartesian(110, 110, 68, midDeg);
                    return (
                      <g key={seg.amount}>
                        <path
                          d={createSlicePath(110, 110, 96, startDeg, endDeg)}
                          fill={seg.fill}
                          stroke="#FEF08A"
                          strokeWidth="1.6"
                        />
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          fill={seg.text}
                          fontSize="16"
                          fontWeight="900"
                          textAnchor="middle"
                          dominantBaseline="central"
                          transform={`rotate(${midDeg} ${labelPos.x} ${labelPos.y})`}
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {seg.amount}
                        </text>
                      </g>
                    );
                  })}

                  {/* Decorative Rim Studs */}
                  {Array.from({ length: 8 }).map((_, idx) => {
                    const stud = polarToCartesian(110, 110, 102.5, idx * 45);
                    return (
                      <circle
                        key={idx}
                        cx={stud.x}
                        cy={stud.y}
                        r="3"
                        fill="#FFFBEB"
                        stroke="#92400E"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Center Hub */}
                  <circle cx="110" cy="110" r="24" fill="url(#wheelRimGold)" stroke="#78350F" strokeWidth="2.5" />
                  <text
                    x="110"
                    y="111"
                    fill="#78350F"
                    fontSize="17"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    $
                  </text>
                </svg>
              </div>
            </div>

            {/* Result, Profile Lock Prompt, or Cooldown Banner */}
            {!isProfileSet ? (
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-rose-500/20 px-3.5 py-1.5 text-xs font-bold text-amber-100">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#FDE047]" />
                  <span>Set &amp; save your profile first to unlock Spin!</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onPlayClickSound(1);
                    onSelectProfileSetup();
                  }}
                  className="cursor-pointer rounded-full border border-[#FEF08A] bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] px-4 py-1.5 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 active:scale-95"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Go to Set Profile
                </button>
              </div>
            ) : wonAmount !== null ? (
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-300/70 bg-emerald-500/20 px-3.5 py-1 text-sm font-extrabold text-emerald-200">
                <Sparkles className="h-4 w-4 text-[#FDE047]" />
                <span>+{wonAmount} Coins Won!</span>
              </div>
            ) : isCooldownActive ? (
              <div className="flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-slate-950/60 px-3.5 py-1 text-xs font-bold text-[#FDE047] tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                <span>Next spin ready in {formatCountdown(remainingMs)}</span>
              </div>
            ) : (
              <p className="text-xs font-semibold text-emerald-300">
                Tap Start to spin for 5–100 Coins!
              </p>
            )}

            {/* Start Button */}
            <button
              type="button"
              disabled={spinning || isCooldownActive || !isProfileSet}
              onClick={handleStartSpin}
              className="w-full cursor-pointer rounded-full p-[2.5px] shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
              style={{
                background: 'linear-gradient(180deg, #FEF08A 0%, #D97706 100%)',
              }}
            >
              <div
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 text-base font-extrabold text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.65)]"
                style={{
                  fontFamily: 'var(--font-display)',
                  background:
                    spinning || isCooldownActive || !isProfileSet
                      ? 'linear-gradient(180deg, #475569 0%, #1E293B 100%)'
                      : 'linear-gradient(180deg, #52F340 0%, #15AC22 52%, #076D11 100%)',
                }}
              >
                {!isProfileSet ? (
                  <>
                    <Lock className="h-4 w-4 text-amber-300" />
                    <span>Locked · Set Profile First</span>
                  </>
                ) : spinning ? (
                  'Spinning...'
                ) : isCooldownActive ? (
                  `Wait ${formatCountdown(remainingMs)}`
                ) : (
                  'Start'
                )}
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
