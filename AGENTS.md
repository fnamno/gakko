<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Keep authenticated page navigation in the shared pathless app layout; page headers contain only page context so mobile and desktop navigation remain consistent.
- Login uses nomor induk mapped to a synthetic `<nomor>@gakko.local` email (see `src/lib/akun.ts`); public signup is disabled, accounts are created server-side with the admin client — users have no real email.
- Roles live only in `public.user_roles`; RLS uses SECURITY DEFINER helpers (`has_role`, `is_guru_kelas`, `is_guru_pelajaran`, …) to avoid recursive policies.
- A teacher's classes = classes they are wali kelas of or teach a pelajaran in; teachers write attendance only for pelajaran they teach.
- Self check-in (absen mandiri) is validated only inside the SECURITY DEFINER RPC `public.absen_mandiri` (class, open window, haversine radius, uploaded photo); murid have no direct access to `sesi_mandiri`, so the teacher's coordinates are never exposed to them.
