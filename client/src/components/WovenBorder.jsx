export default function WovenBorder({ className = "" }) {
  return (
    <svg
      className={className}
      width="100%"
      height="24"
      preserveAspectRatio="none"
      viewBox="0 0 24 24"
    >
      <defs>
        <pattern
          id="woven-diamond"
          x="0"
          y="0"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <polyline
            points="0,0 6,12 12,0 18,12 24,0"
            fill="none"
            stroke="white"
            strokeWidth="2.5"
          />
          <polyline
            points="0,24 6,12 12,24 18,12 24,24"
            fill="none"
            stroke="white"
            strokeWidth="2.5"
          />
          <polygon
            points="12,7 16,12 12,17 8,12"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>
      <rect width="100%" height="24" fill="url(#woven-diamond)" />
    </svg>
  );
}
