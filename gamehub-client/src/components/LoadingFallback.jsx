export default function LoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: '1rem',
      }}
      role="status"
      aria-label="Loading page"
    >
      <div
        style={{
          width: '40px',
          height: '40px',
          border: '3px solid var(--border)',
          borderTopColor: 'var(--accent)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontFamily: 'Outfit, system-ui, sans-serif', fontWeight: 600 }}>
        Loading…
      </span>
    </div>
  );
}
