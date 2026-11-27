import React, { useEffect, useRef, useState } from 'react';
import { APP_VERSION } from '../game/ludoConfig';

interface LoadingScreenProps {
  onComplete: () => void;
}

const LOADING_IMAGE_SRC =
  '/assets/aistudio/file_00000000b560821199dc5f63d453474b_be6a58ee.png';

const PRELOAD_ASSETS = [
  LOADING_IMAGE_SRC,
  '/assets/aistudio/file_00000000c82882118aad01f491473c00_0983683d.png',
  '/assets/aistudio/images__9__c83e8d3d.jpeg',
  '/assets/aistudio/images__10__d3d71b64.jpeg',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    let finishTimer = 0;
    let fadeTimer = 0;
    let imageReady = false;

    const preloadPromises = PRELOAD_ASSETS.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = src;
        })
    );

    Promise.all(preloadPromises).then(() => {
      imageReady = true;
    });

    const startTime = performance.now();
    const minDurationMs = 4600;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const linearT = Math.min(1, elapsed / minDurationMs);
      // Gentle, slow, continuous progress fill across ~4.6s
      const eased = linearT * 0.65 + (1 - Math.pow(1 - linearT, 1.6)) * 0.35;
      const target = imageReady ? eased * 100 : Math.min(92, eased * 92);
      setProgress((prev) => Math.max(prev, target));

      if (linearT < 1 || !imageReady) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!completedRef.current) {
        completedRef.current = true;
        setProgress(100);
        finishTimer = window.setTimeout(() => {
          setFadingOut(true);
          fadeTimer = window.setTimeout(() => {
            onComplete();
          }, 220);
        }, 180);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    // Safety fallback so loading screen never stalls past 6s
    const fallbackTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        setProgress(100);
        setFadingOut(true);
        window.setTimeout(onComplete, 220);
      }
    }, 6200);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(finishTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, [onComplete]);

  const roundedProgress = Math.min(100, Math.round(progress));
  const fillWidth = Math.max(0, Math.min(734, (734 * progress) / 100));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Yaaron Ki Ludo Loading ${roundedProgress}%`}
      className={[
        'fixed inset-0 z-50 flex h-dvh w-screen items-center justify-center overflow-hidden select-none transition-opacity duration-250',
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100',
      ].join(' ')}
      style={{
        background:
          'radial-gradient(circle at 50% 40%, #0945C2 0%, #03227D 52%, #021759 82%, #010E3D 100%)',
      }}
    >
      <div className="relative flex h-full w-full items-center justify-center">
        <svg
          viewBox="0 0 941 1672"
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full max-h-dvh max-w-screen drop-shadow-[0_12px_36px_rgba(0,0,0,0.5)]"
        >
          <defs>
            <clipPath id="ykLoadingTrackClip">
              <rect x="103" y="1364" width="735" height="56" rx="28" />
            </clipPath>
            <linearGradient id="ykLoadingBarFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F0FFC0" />
              <stop offset="16%" stopColor="#94F908" />
              <stop offset="48%" stopColor="#4BE803" />
              <stop offset="88%" stopColor="#04BE01" />
              <stop offset="100%" stopColor="#018E00" />
            </linearGradient>
            <linearGradient id="ykTrackGloss" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.02)" />
            </linearGradient>
          </defs>

          {/* Exact Attached Loading Screen Artwork ("Yaaron Ki Ludo", Crown, Dice, Board, Pawns, Loading..., Play • Enjoy • Win Together) */}
          <image
            href={LOADING_IMAGE_SRC}
            x="0"
            y="0"
            width="941"
            height="1672"
            preserveAspectRatio="none"
          />

          {/* Live Dynamic Progress Bar Perfectly Fitted Inside the Gold Rim Track */}
          <g clipPath="url(#ykLoadingTrackClip)">
            {/* Dark interior track masking the static bar & static percentage */}
            <rect x="103" y="1364" width="735" height="56" rx="28" fill="#030A1C" />

            {/* Smooth animated green progress fill */}
            {fillWidth > 0 && (
              <g>
                <rect
                  x="103"
                  y="1366"
                  width={fillWidth}
                  height="52"
                  rx="26"
                  fill="url(#ykLoadingBarFill)"
                />
                {/* Top glossy specular streak matching artwork */}
                <rect
                  x="112"
                  y="1369"
                  width={Math.max(0, fillWidth - 18)}
                  height="11"
                  rx="5.5"
                  fill="url(#ykTrackGloss)"
                />
              </g>
            )}

            {/* Inner dark rim contour */}
            <rect
              x="103"
              y="1364"
              width="735"
              height="56"
              rx="28"
              fill="none"
              stroke="rgba(0,0,0,0.65)"
              strokeWidth="3"
            />

            {/* Crisp Percentage Counter */}
            <text
              x="768"
              y="1403"
              textAnchor="middle"
              fill="#FFFFFF"
              stroke="#020817"
              strokeWidth="4"
              paintOrder="stroke"
              fontSize="31"
              fontWeight="800"
              style={{ fontFamily: 'var(--font-display)', fontVariantNumeric: 'tabular-nums' }}
            >
              {roundedProgress}%
            </text>
          </g>
        </svg>
        <span
          className="pointer-events-none absolute bottom-[max(8px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-full bg-slate-950/45 px-2.5 py-0.5 text-[10.5px] font-extrabold tracking-widest text-sky-200/90"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {APP_VERSION}
        </span>
      </div>
    </div>
  );
};
