import { useState } from 'react';
import { isSafeImageUrl } from '../shared/types';

interface ServiceMediaProps {
  src: string;
  alt: string;
  category?: string;
  className?: string;
  imgClassName?: string;
}

interface PlateTheme {
  bg: string;
  arch: string;
  stroke: string;
  accent: string;
  subtitle: string;
  motif: 'droplet' | 'brush' | 'comb' | 'mirror';
}

const PLATE_THEMES: Record<string, PlateTheme> = {
  'plate:hair-treatment': {
    bg: 'bg-gradient-to-br from-[#EAEFED] via-[#DFE6E3] to-[#D4DDD8]',
    arch: '#F4F7F5',
    stroke: '#1C3D31',
    accent: '#4F6E61',
    subtitle: 'Restorative Care',
    motif: 'droplet',
  },
  'plate:makeup': {
    bg: 'bg-gradient-to-br from-[#ECEEEB] via-[#E2E5E2] to-[#D6DAD6]',
    arch: '#F6F7F6',
    stroke: '#24302B',
    accent: '#586760',
    subtitle: 'Editorial Artistry',
    motif: 'brush',
  },
  'plate:styling': {
    bg: 'bg-gradient-to-br from-[#E8ECEB] via-[#DCE2E0] to-[#D0D8D5]',
    arch: '#F4F6F5',
    stroke: '#1C3D31',
    accent: '#4B5F57',
    subtitle: 'Studio Finish',
    motif: 'comb',
  },
  'plate:bridal': {
    bg: 'bg-gradient-to-br from-[#EDF0EE] via-[#E3E7E4] to-[#D7DDD9]',
    arch: '#F7F9F8',
    stroke: '#1F3A30',
    accent: '#63786E',
    subtitle: 'Private Suite',
    motif: 'mirror',
  },
};

function StudioPlate({
  plateKey,
  category,
  className,
}: {
  plateKey: string;
  category?: string;
  className?: string;
}) {
  const theme = PLATE_THEMES[plateKey] || PLATE_THEMES['plate:hair-treatment'];
  const label = category || theme.subtitle;

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${theme.bg} ${className || ''}`}
      role="img"
      aria-label={label}
    >
      {/* Subtle architectural salon arch echoing hero mirrors */}
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full max-w-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${plateKey}`} cx="50%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="240" fill={`url(#glow-${plateKey})`} />

        {/* Outer hairline arch */}
        <path
          d="M104 206V102C104 71.072 129.072 46 160 46C190.928 46 216 71.072 216 102V206"
          fill={theme.arch}
          fillOpacity="0.72"
          stroke={theme.stroke}
          strokeOpacity="0.24"
          strokeWidth="1"
        />
        <path
          d="M114 206V104C114 78.595 134.595 58 160 58C185.405 58 206 78.595 206 104V206"
          stroke={theme.stroke}
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <line x1="68" y1="206" x2="252" y2="206" stroke={theme.stroke} strokeOpacity="0.22" strokeWidth="1" />

        {theme.motif === 'droplet' && (
          <g stroke={theme.stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            {/* Frosted serum bottle & botanical sprig */}
            <rect x="139" y="132" width="42" height="74" rx="4" fill="#FFFFFF" fillOpacity="0.82" />
            <rect x="148" y="120" width="24" height="12" rx="1.5" fill={theme.stroke} fillOpacity="0.12" />
            <path d="M155 120V108C155 105.239 157.239 103 160 103C162.761 103 165 105.239 165 108V120" fill={theme.stroke} fillOpacity="0.85" />
            <line x1="149" y1="158" x2="171" y2="158" strokeOpacity="0.35" />
            <line x1="152" y1="166" x2="168" y2="166" strokeOpacity="0.25" />
            <path d="M192 206C192 178 197 154 210 132" stroke={theme.accent} strokeOpacity="0.7" />
            <ellipse cx="204" cy="146" rx="5" ry="9" transform="rotate(-32 204 146)" stroke={theme.accent} fill={theme.accent} fillOpacity="0.14" />
            <ellipse cx="198" cy="166" rx="4.5" ry="8" transform="rotate(24 198 166)" stroke={theme.accent} fill={theme.accent} fillOpacity="0.14" />
            <ellipse cx="195" cy="184" rx="4" ry="7" transform="rotate(-22 195 184)" stroke={theme.accent} fill={theme.accent} fillOpacity="0.12" />
          </g>
        )}

        {theme.motif === 'brush' && (
          <g stroke={theme.stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            {/* Minimalist powder vessel & sculpted brush */}
            <circle cx="148" cy="176" r="24" fill="#FFFFFF" fillOpacity="0.85" />
            <circle cx="148" cy="176" r="16" strokeOpacity="0.28" />
            <rect x="174" y="138" width="9" height="68" rx="3" fill={theme.stroke} fillOpacity="0.85" />
            <rect x="173.5" y="124" width="10" height="14" fill="#FFFFFF" fillOpacity="0.9" />
            <path
              d="M172 124C171 108 174 96 178.5 96C183 96 186 108 185 124H172Z"
              fill={theme.accent}
              fillOpacity="0.28"
            />
          </g>
        )}

        {theme.motif === 'comb' && (
          <g stroke={theme.stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            {/* Minimalist salon wide-tooth comb */}
            <rect x="142" y="102" width="36" height="104" rx="5" fill="#FFFFFF" fillOpacity="0.86" />
            <line x1="150" y1="102" x2="150" y2="206" strokeOpacity="0.3" />
            {[116, 128, 140, 152, 164, 176, 188].map((y) => (
              <line key={y} x1="150" y1={y} x2="178" y2={y} strokeOpacity="0.65" />
            ))}
          </g>
        )}

        {theme.motif === 'mirror' && (
          <g stroke={theme.stroke} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            {/* Double studio mirror & vessel */}
            <path
              d="M138 180V124C138 111.85 147.85 102 160 102C172.15 102 182 111.85 182 124V180H138Z"
              fill="#FFFFFF"
              fillOpacity="0.86"
            />
            <line x1="160" y1="180" x2="160" y2="206" />
            <line x1="146" y1="206" x2="174" y2="206" />
            <line x1="147" y1="138" x2="167" y2="118" strokeOpacity="0.22" />
            <line x1="151" y1="150" x2="173" y2="128" strokeOpacity="0.16" />
          </g>
        )}
      </svg>

      <span className="pointer-events-none absolute bottom-3 left-4 font-display text-xs tracking-wide text-[#1C3D31]/75">
        {theme.subtitle}
      </span>
    </div>
  );
}

export function ServiceMedia({
  src,
  alt,
  category,
  className = '',
  imgClassName = '',
}: ServiceMediaProps) {
  const [failed, setFailed] = useState(false);

  const safeSrc = isSafeImageUrl(src) ? src : '';
  const isPlate = !safeSrc || safeSrc.startsWith('plate:') || failed;

  if (isPlate) {
    const key = safeSrc.startsWith('plate:') ? safeSrc : 'plate:hair-treatment';
    return <StudioPlate plateKey={key} category={category || alt} className={className} />;
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#EAEFED] ${className}`}>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
