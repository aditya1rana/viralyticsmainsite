/**
 * A table of open rows (see .dtable). A heading starting with ">" is right-aligned. Every cell but the first
 * and the actions carries its column's name in `data-l`, which narrow screens show above it. `wide` is for
 * seven columns or more.
 */
export function Table({ head, wide = false, children }: { head: string[]; wide?: boolean; children: React.ReactNode }) {
  return (
    <div data-dm className="dtw">
      <table className={`dtable ${wide ? "dtable-wide" : ""}`}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className={h.startsWith(">") ? "text-right" : undefined}>
                {h.startsWith(">") ? h.slice(1) : h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
