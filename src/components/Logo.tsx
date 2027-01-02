import { cn } from "@/lib/utils";
import "@/tema.css";

/** Logo GAKKO: tanda "gaku" (belajar) dalam gelembung ungu. Hurufnya lewat CSS agar tidak bisa terseleksi. */
export function Logo({ className, terang = false }: { className?: string; terang?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "logo-gaku grid size-12 shrink-0 place-items-center rounded-full text-2xl font-bold",
          terang ? "bg-brand-deep-foreground/15 text-brand-deep-foreground ring-1 ring-brand-deep-foreground/25" : "bg-gradient-primary text-primary-foreground shadow-glow",
        )}
      />
      <span className="select-none text-2xl font-extrabold tracking-tight">GAKKO</span>
    </div>
  );
}