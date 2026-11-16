function toCssLength(value) {
  return typeof value === 'number' ? `${value}px` : value;
}

function SkeletonLoader({
  width = '100%',
  height = 16,
  borderRadius = 8,
  className = '',
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton-loader ${className}`.trim()}
      style={{
        width: toCssLength(width),
        height: toCssLength(height),
        borderRadius: toCssLength(borderRadius),
      }}
    />
  );
}

export default SkeletonLoader;
