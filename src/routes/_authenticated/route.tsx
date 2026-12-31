import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { penggunaMasuk } from "@/lib/sesi";
import { akunNonaktif } from "@/lib/nonaktif";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const user = await penggunaMasuk(context.queryClient);
    if (!user) throw redirect({ to: "/auth" });
    if (await akunNonaktif(context.queryClient, user.id)) throw redirect({ to: "/nonaktif" });
    return { user };
  },
  component: () => <Outlet />,
});
