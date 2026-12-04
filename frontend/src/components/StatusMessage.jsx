export default function StatusMessage({ type = 'info', children, onDismiss }) {
  if (!children) {
    return null;
  }

  return (
    <div className={`status status-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onDismiss && (
        <button
          type="button"
          className="status-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          ×
        </button>
      )}
    </div>
  );
}
