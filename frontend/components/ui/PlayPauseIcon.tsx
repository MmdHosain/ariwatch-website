export function PlayPauseIcon({
  paused,
  className = "w-4 h-4",
}: {
  paused: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {paused ? (
        <path d="M4.5 2.75L13 8L4.5 13.25V2.75Z" />
      ) : (
        <>
          <rect x="4" y="2.5" width="2" height="11" rx="0.5" />
          <rect x="10" y="2.5" width="2" height="11" rx="0.5" />
        </>
      )}
    </svg>
  );
}
