export default function ResumeStrengthRing({ percentage = 0 }) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const totalTicks = 36;
  const activeTicks = Math.round((clamped / 100) * totalTicks);
  const cx = 100;
  const cy = 100;
  const innerR = 64;
  const outerR = 84;

  const ticks = Array.from({ length: totalTicks }, (_, idx) => {
    // Start at top (-90 deg) and sweep clockwise
    const angleDeg = -90 + (idx * 360) / totalTicks;
    const angleRad = (angleDeg * Math.PI) / 180;
    const x1 = cx + innerR * Math.cos(angleRad);
    const y1 = cy + innerR * Math.sin(angleRad);
    const x2 = cx + outerR * Math.cos(angleRad);
    const y2 = cy + outerR * Math.sin(angleRad);
    const isFilled = idx < activeTicks;

    return (
      <line
        key={idx}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={isFilled ? '#6D4AFF' : '#EDE9FE'}
        strokeWidth="6.5"
        strokeLinecap="round"
      />
    );
  });

  return (
    <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 200 200" className="w-full h-full">
        {ticks}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-xs font-medium text-slate-400">Resume Strength</span>
        <span className="text-4xl font-bold text-slate-900 tracking-tight mt-0.5">{clamped}%</span>
      </div>
    </div>
  );
}
