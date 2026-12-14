interface SkeletonLoaderProps {
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
}

export function SkeletonLoader({
  width = '100%',
  height = '1rem',
  borderRadius = 'var(--radius-md)',
}: SkeletonLoaderProps) {
  return (
    <div
      className="skeleton"
      style={{
        width,
        height,
        borderRadius,
      }}
    />
  );
}

SkeletonLoader.displayName = 'SkeletonLoader';
