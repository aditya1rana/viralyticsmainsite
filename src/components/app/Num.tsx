/**
 * A figure whose digits roll up into place when it appears: "$5,094.90", "12.4K", "3m 20s". Pure CSS, so the
 * server sends the finished number and nothing flashes while the page's script loads. Words pass through.
 */
export function Num({ value, className = "" }: { value: string; className?: string }) {
  if (!/\d/.test(value) || value.length > 16) return <span className={className}>{value}</span>;
  let k = 0;
  return (
    <span className={className}>
      <span className="sr-only select-none">{value}</span>
      <span aria-hidden className="roll tabular-nums">
        {[...value].map((ch, i) => {
          if (ch < "0" || ch > "9") return <span key={i}>{ch}</span>;
          const n = Number(ch);
          // The digits it passes on the way. A zero still makes one turn, so no figure sits still.
          const before = n === 0 ? "9" : Array.from({ length: n }, (_, d) => d).join("\n");
          return (
            <i key={i} style={{ "--n": n || 1, "--k": k++ } as React.CSSProperties}>
              <b data-s={before}>{ch}</b>
            </i>
          );
        })}
      </span>
    </span>
  );
}
