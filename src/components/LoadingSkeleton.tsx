export function ServiceCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-md border border-[#DFE4E1] bg-white">
      <div className="aspect-[4/3] w-full animate-pulse bg-[#EAEFED]" />
      <div className="p-5">
        <div className="h-3 w-32 animate-pulse rounded bg-[#EAEFED]" />
        <div className="mt-3 h-5 w-3/4 animate-pulse rounded bg-[#EAEFED]" />
        <div className="mt-2.5 h-3.5 w-full animate-pulse rounded bg-[#F1F3F2]" />
        <div className="mt-1.5 h-3.5 w-5/6 animate-pulse rounded bg-[#F1F3F2]" />
        <div className="mt-5 flex items-center justify-between border-t border-[#ECEFED] pt-4">
          <div className="h-4 w-14 animate-pulse rounded bg-[#EAEFED]" />
          <div className="h-4 w-24 animate-pulse rounded bg-[#EAEFED]" />
        </div>
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 py-16">
      <div
        className="h-7 w-7 animate-spin rounded-full border-2 border-[#DFE4E1] border-t-[#1C3D31]"
        role="status"
        aria-label={label}
      />
      <p className="text-sm text-[#4B5650]">{label}</p>
    </div>
  );
}

export function TableRowsSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-[#ECEFED]">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3.5">
              <div className="h-4 w-full max-w-[140px] animate-pulse rounded bg-[#EEF1EF]" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
