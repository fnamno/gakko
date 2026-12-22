import { Skeleton } from "@/components/ui/skeleton";

/** Kerangka memuat halaman (skeleton shimmer). */
export function HalamanMemuat() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-6" aria-busy="true" aria-label="Memuat">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-5 w-64 max-w-full" />
      <Skeleton className="h-32 w-full rounded-3xl" />
      <DaftarMemuat />
    </div>
  );
}

export function DaftarMemuat({ baris = 4 }: { baris?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
          <Skeleton className="size-11 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
