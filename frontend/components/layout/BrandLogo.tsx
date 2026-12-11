interface BrandLogoProps {
  className?: string;
  showText?: boolean;
  color?: string;
}

/**
 * ARIWATCH brand mark and wordmark matching the official logo.
 */
export function BrandLogo({
  className = 'h-12 w-auto',
  showText = true,
  color = 'currentColor',
}: BrandLogoProps) {
  if (!showText) {
    return (
      <svg
        viewBox="0 0 120 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="ARIWATCH"
      >
        <path
          d="M 22.5 84 A 48 48 0 1 1 97.5 84 H 86.5 A 40 40 0 1 0 33.5 84 Z"
          fill={color}
        />
        <path
          d="M 46 84 L 60 70 L 74 84 H 69 L 60 75 L 51 84 Z"
          fill={color}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 280 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ARIWATCH"
    >
      {/* Open ring with flat bottom cut + upward chevron */}
      <g transform="translate(140, 4) scale(0.62) translate(-110, -6)">
        <path
          d="M 72.5 84 A 48 48 0 1 1 147.5 84 H 136.5 A 40 40 0 1 0 83.5 84 Z"
          fill={color}
        />
        <path
          d="M 96 84 L 110 70 L 124 84 H 119 L 110 75 L 101 84 Z"
          fill={color}
        />
      </g>
      {/* ARIWATCH wordmark */}
      <text
        x="140"
        y="96"
        textAnchor="middle"
        fill={color}
        fontSize="36"
        fontWeight="600"
        letterSpacing="6"
        fontFamily="'Manrope', 'Avenir Next', 'Optima', 'Century Gothic', sans-serif"
      >
        ARIWATCH
      </text>
    </svg>
  );
}
