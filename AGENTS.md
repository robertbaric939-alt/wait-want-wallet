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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Item rules (status, savings total, form validation) live as pure functions in `src/lib/items.ts`, tested in `src/test/items.test.ts`. Why: the dashboard, list and detail pages must agree.
- Data access goes through `src/lib/items-queries.ts` using the browser client; row-level security scopes every row to its owner. Why: no server function is needed for per-user CRUD.
- The database sets `wait_until` and `decided_at` and blocks deciding before the wait ends (triggers on `items`); the client never decides these. Why: the browser clock is untrusted.
- "Ready to decide" is derived from `status` + `wait_until` at read time, never stored. Why: it changes with time alone.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate redirecting to `/login`); sign-in pages are `/login` and `/register`. Why: the owner named these paths.
- `src/routes/__root.tsx` holds the only auth state listener. Why: extra listeners thrash the router and cache.
- Colors come from tokens in `src/styles.css`, including `status-*` and `status-*-ink` pairs. Why: one place to tune the palette.
