import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { punyaPeran } from "@/lib/sesi";

export const Route = createFileRoute("/_authenticated/_app/admin")({
  beforeLoad: async ({ context }) => {
    if (!(await punyaPeran(context.queryClient, context.user.id, "admin"))) throw redirect({ to: "/beranda" });
  },
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <main>
      <Outlet />
    </main>
  );
}
