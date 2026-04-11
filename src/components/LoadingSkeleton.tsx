"use client";

/** Skeleton de carga para la tabla de análisis */
export function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      {/* Winner card skeleton */}
      <div className="card p-5 border-l-4 border-l-gray-200">
        <div className="flex gap-4">
          <div className="w-16 h-16 rounded-lg bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-1/3" />
            <div className="h-7 bg-gray-200 rounded w-1/4" />
            <div className="h-3 bg-gray-200 rounded w-2/3" />
          </div>
          <div className="w-16 h-16 bg-gray-200 rounded-full" />
        </div>
      </div>

      {/* Table skeleton */}
      <div className="card overflow-hidden">
        <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
          <div className="h-4 bg-gray-200 rounded w-48" />
        </div>
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="flex gap-4 px-4 py-4 border-b border-gray-100 last:border-0"
          >
            <div className="w-10 h-10 bg-gray-200 rounded-lg flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 bg-gray-200 rounded w-1/3" />
              <div className="h-3 bg-gray-200 rounded w-1/4" />
            </div>
            <div className="h-5 bg-gray-200 rounded w-20" />
            <div className="h-5 bg-gray-200 rounded-full w-16" />
            <div className="h-5 bg-gray-200 rounded w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}
