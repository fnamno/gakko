import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { penggunaMasuk } from "@/lib/sesi";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const user = await penggunaMasuk(context.queryClient);
    if (!user) throw redirect({ to: "/auth" });
    return { user };
  },
  component: () => <Outlet />,
});
