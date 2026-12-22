import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/_app/admin/")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/akun" });
  },
});
