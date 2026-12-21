export function LoadingMessage({ children = 'La terre remue…' }) {
  return (
    <div className="status-message status-loading" role="status">
      <span className="status-mark" aria-hidden="true" />
      {children}
    </div>
  );
}

export function ErrorMessage({ children, onRetry }) {
  return (
    <div className="status-message status-error" role="alert">
      <span>{children}</span>
      {onRetry && (
        <button className="text-button" type="button" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function EmptyMessage({ children, className = '' }) {
  return <p className={`status-message status-empty ${className}`.trim()}>{children}</p>;
}
