/**
 * Shown the moment a dashboard link is clicked, while the page's data loads. It keeps the title and
 * content positions of a real page, so nothing jumps when the content arrives.
 */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-11">
        <div className="skel h-10 w-60 rounded-lg sm:h-14 sm:w-80" />
        <div className="skel mt-4 h-4 w-full max-w-sm rounded" />
      </div>
      <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`border-t border-line-2 pt-4 ${i === 2 ? "hidden md:block" : ""}`}>
            <div className="skel h-3.5 w-24 rounded" />
            <div className="skel mt-3 h-9 w-32 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="mt-12 border-t border-line-2 pt-5">
        <div className="skel h-5 w-40 rounded" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line py-5">
            <div className="skel h-9 w-9 shrink-0 rounded-full" />
            <div className="skel h-4 rounded" style={{ width: `${46 - i * 7}%` }} />
            <div className="skel ml-auto h-4 w-16 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
