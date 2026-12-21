export function CatalogIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex h-44 w-full max-w-[240px] items-center justify-center sm:h-48"
    >
      <div className="size-36 rounded-full bg-accent-soft/85 transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105" />

      <svg
        viewBox="0 0 220 180"
        fill="none"
        className="absolute inset-0 size-full transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-1"
      >
        <defs>
          <linearGradient id="catalog-bottle-body" x1="68" y1="54" x2="150" y2="156" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--surface)" />
            <stop offset="68%" stopColor="var(--neutral-100)" />
            <stop offset="100%" stopColor="var(--neutral-200)" />
          </linearGradient>
          <linearGradient id="catalog-cap" x1="78" y1="22" x2="142" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-bright)" />
            <stop offset="45%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-strong)" />
          </linearGradient>
          <linearGradient id="catalog-capsule-blue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-bright)" />
            <stop offset="100%" stopColor="var(--accent-strong)" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="114" cy="158" rx="54" ry="8" fill="var(--accent)" fillOpacity="0.1" />

        {/* Bottle neck */}
        <rect x="86" y="44" width="48" height="14" rx="4" fill="var(--neutral-200)" />

        {/* Bottle cap with subtle vertical ridges */}
        <rect x="78" y="22" width="64" height="26" rx="7" fill="url(#catalog-cap)" />
        <g stroke="var(--on-accent)" strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round">
          <line x1="88" y1="27" x2="88" y2="43" />
          <line x1="97" y1="27" x2="97" y2="43" />
          <line x1="106" y1="27" x2="106" y2="43" />
          <line x1="115" y1="27" x2="115" y2="43" />
          <line x1="124" y1="27" x2="124" y2="43" />
          <line x1="133" y1="27" x2="133" y2="43" />
        </g>

        {/* Bottle body */}
        <rect
          x="68"
          y="54"
          width="84"
          height="100"
          rx="18"
          fill="url(#catalog-bottle-body)"
          stroke="var(--line-strong)"
          strokeWidth="1.25"
        />

        {/* Specular highlight on left shoulder */}
        <path
          d="M80 68 C78 88, 78 118, 80 140"
          stroke="var(--surface)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />

        {/* Clinical label area + pharmacy cross */}
        <rect
          x="78"
          y="74"
          width="64"
          height="62"
          rx="10"
          fill="var(--surface)"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <rect x="104" y="88" width="12" height="34" rx="3" fill="var(--accent)" />
        <rect x="93" y="99" width="34" height="12" rx="3" fill="var(--accent)" />

        {/* Back blue capsule */}
        <g transform="translate(148 136) rotate(-18)">
          <rect x="0" y="0" width="32" height="14" rx="7" fill="url(#catalog-capsule-blue)" />
          <path d="M16 0 H25 A7 7 0 0 1 25 14 H16 Z" fill="var(--surface)" stroke="var(--line-strong)" strokeWidth="1" />
        </g>

        {/* Front white & blue capsule */}
        <g transform="translate(132 146) rotate(8)">
          <rect
            x="0"
            y="0"
            width="36"
            height="15"
            rx="7.5"
            fill="var(--surface)"
            stroke="var(--line-strong)"
            strokeWidth="1.1"
          />
          <path d="M18 0 H28.5 A7.5 7.5 0 0 1 28.5 15 H18 Z" fill="url(#catalog-capsule-blue)" />
        </g>
      </svg>
    </div>
  );
}
