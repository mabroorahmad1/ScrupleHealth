export function TeamShieldIllustration() {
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
          <linearGradient id="team-lead-fill" x1="82" y1="36" x2="140" y2="146" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-bright)" />
            <stop offset="55%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-strong)" />
          </linearGradient>
          <linearGradient id="team-side-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="110" cy="154" rx="64" ry="8" fill="var(--accent)" fillOpacity="0.09" />

        {/* Left staff silhouette */}
        <circle cx="58" cy="76" r="15" fill="url(#team-side-fill)" />
        <path
          d="M32 138 C32 114, 44 102, 58 102 C72 102, 84 114, 84 138 Z"
          fill="url(#team-side-fill)"
        />

        {/* Right staff silhouette */}
        <circle cx="162" cy="76" r="15" fill="url(#team-side-fill)" />
        <path
          d="M136 138 C136 114, 148 102, 162 102 C176 102, 188 114, 188 138 Z"
          fill="url(#team-side-fill)"
        />

        {/* Center primary role figure */}
        <circle cx="110" cy="62" r="22" fill="url(#team-lead-fill)" />
        <path
          d="M72 144 C72 114, 88 96, 110 96 C132 96, 148 114, 148 144 Z"
          fill="url(#team-lead-fill)"
        />

        {/* Role verification shield badge */}
        <g transform="translate(122 96)">
          <path
            d="M24 2 L44 10 V26 C44 40, 35 50, 24 56 C13 50, 4 40, 4 26 V10 L24 2 Z"
            fill="var(--surface)"
            stroke="var(--line-strong)"
            strokeWidth="1.5"
          />
          <path
            d="M24 7 L39 13.5 V26 C39 37, 32 45, 24 50 C16 45, 9 37, 9 26 V13.5 L24 7 Z"
            fill="var(--accent)"
          />
          <path
            d="M17.5 27.5 L22 32 L31.5 22"
            stroke="var(--on-accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
