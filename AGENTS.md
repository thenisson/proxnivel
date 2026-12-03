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
- Operation profit is computed by a DB trigger (compute_operation_profit); src/lib/finance.ts calcProfit mirrors it for previews — keep both in sync.
- bank_settings is append-only history; the newest row is current. bank_since resets only when initial_bank changes.
- App data is read/written from the browser Supabase client under RLS (owner-only policies); pages live under src/routes/_authenticated.
- Cross-user ranking reads use only the authenticated `get_consistency_ranking` database projection; it returns consistency fields, names and photos, never financial rows or emails.
- Gamification is calculated from all source operations on every read, using São Paulo calendar days and chronological zero-floor scoring; this avoids duplicate awards and makes historical corrections deterministic without changing financial management.
- Consecutive WIN streaks require adjacent calendar days; an unoperated day breaks the streak, and a last WIN yesterday remains current until today ends.
- Ranking photos live in a private bucket with authenticated read and owner-folder writes, reusing the existing profile; signed URLs keep uploads out of public storage.
- Operation create, edit and delete invalidate ranking queries; the ranking also refreshes while open to reflect other participants without database polling jobs.
- Database gamification rules are regression-tested with read-only SQL fixtures in `src/test/gamification.sql`; never persist simulated ranking data.
- Ranking photos: storage reads are owner-only; the getRanking server function signs current profile photos with the admin client so no cross-user storage policy is needed.
