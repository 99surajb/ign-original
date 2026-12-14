interface ScoreHexagonProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const getScoreColor = (score: number) => {
  if (score >= 8) return '#10b981'; // emerald — great
  if (score >= 6) return '#f59e0b'; // amber — okay
  return '#BF1313'; // crimson — poor
};

const SIZES: Record<string, { width: string; height: string; fontSize: string }> = {
  sm: { width: '40px', height: '40px', fontSize: 'var(--text-xs)' },
  md: { width: '60px', height: '60px', fontSize: 'var(--text-lg)' },
  lg: { width: '80px', height: '80px', fontSize: 'var(--text-xl)' },
};

export function ScoreHexagon({ score, size = 'md', className }: ScoreHexagonProps) {
  const color = getScoreColor(score);
  const s = SIZES[size];

  return (
    <div
      className={className}
      style={{
        width: s.width,
        height: s.height,
        backgroundColor: color,
        clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#ffffff',
        fontFamily: 'var(--font-display)',
        fontWeight: 'var(--font-weight-extrabold)',
        fontSize: s.fontSize,
        lineHeight: '1',
        textAlign: 'center',
        flexShrink: 0,
      }}
    >
      {score}
    </div>
  );
}

ScoreHexagon.displayName = 'ScoreHexagon';

export { getScoreColor };
