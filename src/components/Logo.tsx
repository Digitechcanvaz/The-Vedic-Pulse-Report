export function Logo({ light: _light = true }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 sm:gap-2 select-none whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0 overflow-visible w-[24px] h-[24px] sm:w-[32px] sm:h-[32px]"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill="rgba(17, 13, 51, 0.85)"
          stroke="#F5B942"
          strokeOpacity="0.48"
        />
        <path
          d="M18 5.5L20.1 13.9L28.5 16L20.1 18.1L18 26.5L15.9 18.1L7.5 16L15.9 13.9L18 5.5Z"
          fill="url(#vpLogoGold)"
          className="vp-logo-star"
        />
        <path
          d="M4.5 26.2H11.2L13.7 21.4L16.7 29.8L19.8 23.6L22.2 26.2H31.5"
          stroke="#FFE3A3"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="vp-logo-pulse"
        />
        <defs>
          <linearGradient id="vpLogoGold" x1="8" y1="6" x2="28" y2="26" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE3A3" />
            <stop offset="1" stopColor="#F5B942" />
          </linearGradient>
        </defs>
      </svg>
      <span
        className="font-display font-semibold tracking-tight text-cosmic-text whitespace-nowrap"
        style={{ fontSize: 'clamp(13.5px, 4.1vw, 24px)', lineHeight: 1.1 }}
      >
        The Vedic Pulse
      </span>
    </span>
  );
}
