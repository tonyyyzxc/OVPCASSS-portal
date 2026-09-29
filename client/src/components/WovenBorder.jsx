export default function WovenBorder({ className = "" }) {
  return (
    <svg
      className={className}
      width="100%"
      height="20"
      preserveAspectRatio="none"
      viewBox="0 0 200 20"
    >
      <defs>
        <pattern
          id="woven-zigzag"
          x="0"
          y="0"
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <polyline
            points="0,0 5,10 10,0 15,10 20,0"
            fill="none"
            stroke="white"
            strokeWidth="2"
          />
          <polyline
            points="0,20 5,10 10,20 15,10 20,20"
            fill="none"
            stroke="white"
            strokeWidth="2"
          />
          <rect
            x="8"
            y="7"
            width="4"
            height="4"
            fill="white"
            transform="rotate(45 10 9)"
          />
        </pattern>
      </defs>
      <rect width="200" height="20" fill="url(#woven-zigzag)" />
    </svg>
  );
}
