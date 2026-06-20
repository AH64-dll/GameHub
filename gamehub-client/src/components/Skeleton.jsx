export function Skeleton({ width, height, borderRadius, style }) {
  return (
    <div
      className="skeleton"
      style={{
        width: width || '100%',
        height: height || '1rem',
        borderRadius: borderRadius || '6px',
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function PostSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-row">
        <Skeleton width="36px" height="36px" borderRadius="50%" />
        <div style={{ flex: 1 }}>
          <Skeleton width="40%" height="0.85rem" />
          <Skeleton width="20%" height="0.7rem" style={{ marginTop: '0.3rem' }} />
        </div>
      </div>
      <Skeleton width="100%" height="1.2rem" style={{ marginTop: '0.75rem' }} />
      <Skeleton width="80%" height="0.9rem" style={{ marginTop: '0.5rem' }} />
      <Skeleton width="60%" height="0.9rem" style={{ marginTop: '0.35rem' }} />
      <div className="skeleton-row" style={{ marginTop: '0.75rem' }}>
        <Skeleton width="60px" height="2rem" borderRadius="12px" />
        <Skeleton width="60px" height="2rem" borderRadius="12px" />
      </div>
    </div>
  );
}

export function ConversationSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-row">
        <Skeleton width="40px" height="40px" borderRadius="50%" />
        <div style={{ flex: 1 }}>
          <Skeleton width="35%" height="0.85rem" />
          <Skeleton width="60%" height="0.7rem" style={{ marginTop: '0.3rem' }} />
        </div>
      </div>
    </div>
  );
}

export function GameGridSkeleton() {
  return (
    <div className="game-grid-skeleton" aria-hidden="true">
      {[1,2,3,4,5,6].map(i => (
        <div key={i} className="skeleton-card" style={{ padding: 0 }}>
          <Skeleton width="100%" height="160px" borderRadius="8px 8px 0 0" />
          <div style={{ padding: '0.75rem' }}>
            <Skeleton width="80%" height="0.9rem" />
            <Skeleton width="50%" height="0.75rem" style={{ marginTop: '0.35rem' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
