import { LABEL_STATUS, WARNA_STATUS_LEMBUT, type StatusHadir } from "@/lib/absensi";
import { cn } from "@/lib/utils";

export function LencanaStatus({ status, className }: { status: StatusHadir; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold",
        WARNA_STATUS_LEMBUT[status],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {LABEL_STATUS[status]}
    </span>
  );
}
