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
      viewBox="0 0 220 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ARIWATCH"
    >
      {/* Open ring with flat bottom cut */}
      <path
        d="M 72.5 84 A 48 48 0 1 1 147.5 84 H 136.5 A 40 40 0 1 0 83.5 84 Z"
        fill={color}
      />
      {/* Upward chevron in the bottom gap */}
      <path
        d="M 96 84 L 110 70 L 124 84 H 119 L 110 75 L 101 84 Z"
        fill={color}
      />
      {/* ARIWATCH wordmark */}
      <text
        x="110"
        y="114"
        textAnchor="middle"
        fill={color}
        fontSize="24"
        fontWeight="400"
        letterSpacing="7"
        fontFamily="Inter, 'Helvetica Neue', Arial, sans-serif"
      >
        ARIWATCH
      </text>
    </svg>
  );
}
