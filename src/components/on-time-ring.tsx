export function OnTimeRing({ percent }: { percent: number }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, percent)) / 100) * circumference;
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36" role="img" aria-label={`${percent} percent of dated promises were kept on time`}>
      <circle cx="60" cy="60" r={radius} fill="none" stroke="#e7e1d6" strokeWidth="10" />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="#1f7a72"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference - filled}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="58" textAnchor="middle" fill="#1a2e32" fontSize="26" fontFamily="var(--font-display)">
        {percent}%
      </text>
      <text x="60" y="76" textAnchor="middle" fill="#3f5559" fontSize="10">
        on time
      </text>
    </svg>
  );
}
