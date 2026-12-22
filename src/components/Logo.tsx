import { cn } from "@/lib/utils";

/** Logo GAKKO: tanda "学" (gaku — belajar) dalam kotak indigo membulat. */
export function Logo({ className, terang = false }: { className?: string; terang?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-2xl text-lg font-bold",
          terang ? "bg-primary-foreground/15 text-primary-foreground ring-1 ring-primary-foreground/25" : "bg-gradient-primary text-primary-foreground shadow-glow",
        )}
      >
        学
      </span>
      <span className="text-xl font-extrabold tracking-tight">GAKKO</span>
    </div>
  );
}
