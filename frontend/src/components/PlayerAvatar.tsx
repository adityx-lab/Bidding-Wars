import { FRANCHISE_BY_CODE, countryFlag } from '@shared/constants';
import type { PlayerDTO } from '@shared/types';
import { Award, Crosshair, Shield, Swords } from 'lucide-react';

interface PlayerAvatarProps {
  player: PlayerDTO;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ROLE_ICON = {
  BAT: Swords,
  BOWL: Crosshair,
  AR: Award,
  WK: Shield,
};

const ROLE_COLORS = {
  BAT: { bg: '#0F2540', accent: '#38BDF8', label: 'BAT' },
  BOWL: { bg: '#2A1810', accent: '#FB923C', label: 'BOWL' },
  AR: { bg: '#102A24', accent: '#34D399', label: 'AR' },
  WK: { bg: '#26200D', accent: '#FBBF24', label: 'WK' },
};

export function PlayerAvatar({ player, size = 'lg', className = '' }: PlayerAvatarProps) {
  const initials = player.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const roleStyle = ROLE_COLORS[player.role];
  const prevTeam = player.previousFranchiseCode
    ? FRANCHISE_BY_CODE[player.previousFranchiseCode]
    : undefined;
  const Icon = ROLE_ICON[player.role];

  const primary = prevTeam?.primaryColor ?? roleStyle.bg;
  const accent = prevTeam?.accentColor ?? roleStyle.accent;

  if (size === 'sm') {
    return (
      <div
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 font-broadcast text-sm font-bold text-white ${className}`}
        style={{
          background: `linear-gradient(145deg, ${primary} 0%, #0C1220 120%)`,
        }}
      >
        {initials}
        <span
          className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-stadium-950 text-[8px] font-bold"
          style={{ backgroundColor: roleStyle.accent, color: '#090D16' }}
        >
          {player.overallRating}
        </span>
      </div>
    );
  }

  if (size === 'md') {
    return (
      <div
        className={`relative flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-white/10 overflow-hidden ${className}`}
        style={{
          background: `linear-gradient(160deg, ${primary}CC 0%, #0C1220 110%)`,
        }}
      >
        <span className="font-broadcast text-2xl font-extrabold text-white tracking-wider">
          {initials}
        </span>
        <span className="text-[10px] text-white/80 font-medium leading-none mt-0.5">
          {countryFlag(player.countryCode)} {player.countryCode}
        </span>
      </div>
    );
  }

  // Large broadcast spotlight card avatar
  return (
    <div
      className={`relative flex h-40 w-36 sm:h-44 sm:w-40 shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/15 p-3 shadow-2xl ${className}`}
      style={{
        background: `linear-gradient(165deg, ${primary}E6 0%, #0D1526 78%, #070B14 100%)`,
      }}
    >
      {/* Subtle geometric diagonal jersey stripe */}
      <div
        className="pointer-events-none absolute -right-8 top-6 h-40 w-16 rotate-[28deg] opacity-15"
        style={{ backgroundColor: accent }}
      />

      {/* Top row: Rating + Country */}
      <div className="relative z-10 flex items-start justify-between">
        <div className="flex flex-col leading-none">
          <span className="font-broadcast text-3xl font-extrabold text-white tabular-nums">
            {player.overallRating}
          </span>
          <span className="text-[9px] font-bold uppercase tracking-widest text-white/70 mt-0.5">
            OVR
          </span>
        </div>
        <span
          className="rounded-md bg-black/35 px-1.5 py-0.5 text-sm leading-none backdrop-blur-sm border border-white/10"
          title={player.country}
        >
          {countryFlag(player.countryCode)}
        </span>
      </div>

      {/* Stylized silhouette & monogram */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto">
        <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full border-2 border-white/25 bg-black/25 backdrop-blur-sm">
          <span className="font-broadcast text-3xl sm:text-4xl font-extrabold text-white tracking-wider">
            {initials}
          </span>
        </div>
      </div>

      {/* Bottom role pill */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white">
          <Icon className="w-3.5 h-3.5" style={{ color: roleStyle.accent }} />
          <span>{roleStyle.label}</span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
          {player.isOverseas ? 'OS' : 'IND'}
        </span>
      </div>
    </div>
  );
}
