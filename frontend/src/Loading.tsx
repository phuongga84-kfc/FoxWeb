import { useState } from "react";
export function Spinner() {
  return <span className="loading-spinner" aria-hidden="true" />;
}
export function LoadingState({
  label,
  compact = false,
}: {
  label: string;
  compact?: boolean;
}) {
  return (
    <div className={`loading-state ${compact ? "compact" : ""}`} role="status">
      <div className="skeleton-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <span>{label}</span>
    </div>
  );
}
export function AsyncButton({
  onAction,
  loadingText,
  children,
  disabled,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  onAction: () => Promise<unknown>;
  loadingText: string;
}) {
  const [loading, setLoading] = useState(false);
  async function run() {
    if (loading || disabled) return;
    setLoading(true);
    try {
      await onAction();
    } finally {
      setLoading(false);
    }
  }
  return (
    <button
      {...props}
      className={className}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={() => void run()}
    >
      {loading && <Spinner />}
      {loading ? loadingText : children}
    </button>
  );
}
