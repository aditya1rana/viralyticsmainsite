/** Budget meter. `value` is the share already used (0..1); the lit ticks are what's still open. */
export function Meter({ value, ticks = 48, height = 22, className = "" }: { value: number; ticks?: number; height?: number; className?: string }) {
  const used = Math.round(Math.min(1, Math.max(0, value)) * ticks);
  const open = ticks - used;
  return (
    <div
      className={`meter ${className}`}
      style={{ "--ticks": ticks, "--meter-h": `${height}px` } as React.CSSProperties}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((1 - Math.min(1, value)) * 100)}
      aria-label="Budget still open"
    >
      {Array.from({ length: ticks }, (_, i) => (
        <i
          key={i}
          data-on={i < open ? "" : undefined}
          data-hot={i < open && open <= ticks * 0.15 ? "" : undefined}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
