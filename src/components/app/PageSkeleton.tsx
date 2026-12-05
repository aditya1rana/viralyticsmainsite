/**
 * Shown the moment a dashboard link is clicked, while the page's data loads. It keeps the title and
 * content positions of a real page, so nothing jumps when the content arrives.
 */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="mb-8">
        <div className="h-10 w-56 rounded-xl bg-panel-2 sm:h-12" />
        <div className="mt-3 h-4 w-full max-w-md rounded-lg bg-panel" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 rounded-[22px] bg-panel" />
        ))}
      </div>
      <div className="mt-4 h-72 rounded-[22px] bg-panel" />
    </div>
  );
}
