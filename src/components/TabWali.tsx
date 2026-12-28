import { Link, useLocation } from "@tanstack/react-router";
import { KeyRound, MailCheck } from "lucide-react";

const TAB = [
  { to: "/izin", label: "Cek izin siswa", Ikon: MailCheck },
  { to: "/reset-sandi", label: "Reset sandi", Ikon: KeyRound },
] as const;

/** Dua menu wali kelas. */
export function TabWali() {
  const pathname = useLocation({ select: (l) => l.pathname });
  return (
    <nav
      className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1"
      aria-label="Menu wali kelas"
    >
      {TAB.map(({ to, label, Ikon }) => (
        <Link
          key={to}
          to={to}
          replace
          className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold transition-colors ${pathname === to ? "bg-card text-primary shadow-soft" : "text-muted-foreground"}`}
        >
          <Ikon className="size-4 shrink-0" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
