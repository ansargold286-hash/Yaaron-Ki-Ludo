import React from 'react';

export const CityBackdrop: React.FC = () => {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Base deep oceanic slate-blue gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 52% 46%, #2C648C 0%, #1C4363 45%, #11263B 85%, #0B1928 100%)',
        }}
      />

      {/* Blurred geometric aerial cityscape layers */}
      <svg
        viewBox="0 0 900 1600"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-90"
        style={{ filter: 'blur(3.5px)' }}
      >
        <defs>
          <linearGradient id="roadGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1B3247" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0E1E2E" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="blockLight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6EA8D6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1A3B59" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="blockDark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#17344E" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0D2032" stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id="amberLight" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FACC15" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="skyLight" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle diagonal avenue near bottom */}
        <polygon
          points="360,920 510,920 710,1600 540,1600"
          fill="url(#roadGlow)"
        />
        <line
          x1="440"
          y1="950"
          x2="625"
          y2="1590"
          stroke="#EAB308"
          strokeWidth="4"
          strokeDasharray="24 22"
          strokeOpacity="0.45"
        />

        {/* Upper cityscape blocks */}
        <g stroke="rgba(166, 212, 248, 0.18)" strokeWidth="2">
          <rect x="-20" y="20" width="210" height="220" fill="url(#blockDark)" />
          <rect x="65" y="130" width="170" height="175" fill="url(#blockLight)" />
          <rect x="240" y="-10" width="195" height="205" fill="url(#blockDark)" />
          <rect x="445" y="40" width="165" height="170" fill="url(#blockLight)" />
          <rect x="630" y="-15" width="240" height="225" fill="url(#blockDark)" />
          <rect x="705" y="120" width="195" height="190" fill="url(#blockLight)" />
          <rect x="195" y="205" width="230" height="215" fill="url(#blockLight)" />
          <rect x="470" y="180" width="210" height="210" fill="url(#blockDark)" />
        </g>

        {/* Mid-ground grid buildings */}
        <g stroke="rgba(148, 197, 238, 0.14)" strokeWidth="2">
          <rect x="20" y="340" width="195" height="220" fill="url(#blockDark)" />
          <rect x="140" y="420" width="240" height="240" fill="url(#blockLight)" />
          <rect x="520" y="360" width="260" height="230" fill="url(#blockDark)" />
          <rect x="690" y="480" width="210" height="230" fill="url(#blockLight)" />
          <rect x="-30" y="680" width="220" height="250" fill="url(#blockLight)" />
          <rect x="680" y="760" width="240" height="240" fill="url(#blockDark)" />
        </g>

        {/* Lower cityscape blocks */}
        <g stroke="rgba(148, 197, 238, 0.16)" strokeWidth="2">
          <rect x="15" y="1020" width="210" height="230" fill="url(#blockDark)" />
          <rect x="120" y="1140" width="235" height="235" fill="url(#blockLight)" />
          <rect x="330" y="1240" width="175" height="185" fill="url(#blockDark)" />
          <rect x="615" y="1160" width="250" height="230" fill="url(#blockLight)" />
          <rect x="740" y="1020" width="180" height="190" fill="url(#blockDark)" />
          <rect x="-10" y="1380" width="260" height="220" fill="url(#blockLight)" />
          <rect x="670" y="1380" width="240" height="230" fill="url(#blockDark)" />
        </g>

        {/* Soft rooftop light accents */}
        <circle cx="315" cy="175" r="14" fill="url(#skyLight)" />
        <circle cx="515" cy="145" r="16" fill="url(#amberLight)" />
        <circle cx="148" cy="1175" r="18" fill="url(#skyLight)" />
        <circle cx="755" cy="1275" r="22" fill="url(#skyLight)" />
        <circle cx="105" cy="840" r="24" fill="url(#amberLight)" />
      </svg>

      {/* Subtle ambient vignette to keep focus on the board */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, transparent 45%, rgba(7, 17, 29, 0.42) 100%)',
        }}
      />
    </div>
  );
};
