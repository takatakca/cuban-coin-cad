/** Decorative Canada → Cuba value corridor. Purely presentational. */
export function CorridorMap({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 300"
      role="img"
      aria-label="Illustration of a payment corridor between Canada and Cuba"
      className={className}
    >
      <defs>
        <linearGradient id="cc-corridor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--maple)" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--havana)" stopOpacity="0.9" />
        </linearGradient>
        <radialGradient id="cc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--maple)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--maple)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* latitude hairlines */}
      {[40, 90, 140, 190, 240].map((y) => (
        <line
          key={y}
          x1="20"
          y1={y}
          x2="460"
          y2={y}
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
      ))}
      {[60, 140, 220, 300, 380, 440].map((x) => (
        <line
          key={x}
          x1={x}
          y1="20"
          y2="270"
          x2={x}
          stroke="currentColor"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      ))}

      {/* corridor arc */}
      <path
        d="M110 70 C 200 60, 300 130, 372 218"
        fill="none"
        stroke="url(#cc-corridor)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M110 70 C 200 60, 300 130, 372 218"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="cc-dash"
      />

      {/* endpoints */}
      <circle cx="110" cy="70" r="46" fill="url(#cc-glow)" />
      <circle cx="110" cy="70" r="7" fill="var(--maple)" />
      <circle cx="110" cy="70" r="14" fill="var(--maple)" opacity="0.3" className="cc-pulse-soft" />
      <circle cx="372" cy="218" r="46" fill="url(#cc-glow)" opacity="0.6" />
      <circle cx="372" cy="218" r="7" fill="var(--havana)" />
      <circle
        cx="372"
        cy="218"
        r="14"
        fill="var(--havana)"
        opacity="0.3"
        className="cc-pulse-soft"
      />

      <text
        x="110"
        y="46"
        textAnchor="middle"
        fontSize="12"
        fill="currentColor"
        opacity="0.75"
        letterSpacing="2"
      >
        CANADA
      </text>
      <text
        x="372"
        y="248"
        textAnchor="middle"
        fontSize="12"
        fill="currentColor"
        opacity="0.75"
        letterSpacing="2"
      >
        CUBA
      </text>
      <text
        x="240"
        y="128"
        textAnchor="middle"
        fontSize="11"
        fill="currentColor"
        opacity="0.5"
        letterSpacing="3"
      >
        CCT → CCPT
      </text>
    </svg>
  );
}
