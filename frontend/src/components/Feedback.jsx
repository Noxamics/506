export function PageLoader({ label = 'Memuat kenangan...' }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader-mark">✳</span>
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">✳</span>
      <h3>Ada yang tidak tersambung.</h3>
      <p>{message || 'Coba muat ulang halaman ini.'}</p>
      {onRetry ? (
        <button type="button" className="pill-button light" onClick={onRetry}>
          Coba lagi <span>↗</span>
        </button>
      ) : null}
    </div>
  );
}
