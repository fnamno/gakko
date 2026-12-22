import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/_authenticated/_app/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    if (!data) throw redirect({ to: "/beranda" });
  },
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <div>
      <header className="border-b bg-card/90 px-4 py-5 pt-safe sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <Link to="/beranda" aria-label="Ke beranda"><Logo /></Link>
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">Admin sekolah</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6"><Outlet /></main>
    </div>
  );
}
