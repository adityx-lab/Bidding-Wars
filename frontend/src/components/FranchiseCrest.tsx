import { FRANCHISE_BY_CODE } from '@shared/constants';

interface FranchiseCrestProps {
  code: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  primaryColor?: string;
  secondaryColor?: string;
  className?: string;
}

const SIZES = {
  xs: { box: 'w-6 h-6', text: 'text-[9px]' },
  sm: { box: 'w-8 h-8', text: 'text-[10px]' },
  md: { box: 'w-10 h-10', text: 'text-xs' },
  lg: { box: 'w-12 h-12', text: 'text-sm' },
  xl: { box: 'w-16 h-16', text: 'text-base' },
};

export function FranchiseCrest({
  code,
  size = 'md',
  primaryColor,
  secondaryColor,
  className = '',
}: FranchiseCrestProps) {
  const preset = FRANCHISE_BY_CODE[code];
  const primary = primaryColor ?? preset?.primaryColor ?? '#334155';
  const secondary = secondaryColor ?? preset?.secondaryColor ?? '#F59E0B';
  const s = SIZES[size];

  // Contrast-aware label color for bright yellow crests (CSK)
  const upper = primary.toUpperCase();
  const isLightPrimary = upper === '#F9CD05' || upper === '#EAB308' || upper === '#FACC15';
  const label = code.slice(0, 4);
  const labelScale = label.length >= 4 ? 'text-[7.5px]' : s.text;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${s.box} ${className}`}
      title={preset?.name ?? code}
    >
      <svg viewBox="0 0 48 52" className="w-full h-full drop-shadow-sm" aria-hidden="true">
        <defs>
          <linearGradient id={`crest-${code}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor="#090D16" stopOpacity="0.65" />
          </linearGradient>
        </defs>
        <path
          d="M24 2 L43 9 V25 C43 37.5 34.5 45.2 24 50 C13.5 45.2 5 37.5 5 25 V9 Z"
          fill={primary}
          stroke={secondary}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M24 2 L43 9 V25 C43 37.5 34.5 45.2 24 50 Z"
          fill="#000000"
          fillOpacity="0.16"
        />
        <path
          d="M24 5.5 L39.5 11.2 V24.8 C39.5 35.1 32.5 41.6 24 45.8 C15.5 41.6 8.5 35.1 8.5 24.8 V11.2 Z"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
      </svg>
      <span
        className={`absolute font-broadcast font-extrabold tracking-wide leading-none ${
          size === 'xs' && label.length >= 4
            ? 'text-[6px]'
            : size === 'sm' && label.length >= 4
              ? 'text-[8px]'
              : label.length >= 4
                ? 'text-[10px]'
                : labelScale
        } ${isLightPrimary ? 'text-slate-950' : 'text-white'}`}
        style={{ paddingBottom: '2px' }}
      >
        {label}
      </span>
    </div>
  );
}
