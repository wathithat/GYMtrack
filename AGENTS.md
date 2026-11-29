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

## Workout tracker
- Workout state lives in src/lib/workout-store.tsx (useReducer context); each action maps to a future Supabase write — why: swap persistence without touching UI.
- Pure calculations (plates, totals, previous sets) live in src/lib/workout-logic.ts with tests in src/test — why: testable rules.
- Mock data uses fixed dates; Date.now only in effects/handlers — why: avoid SSR hydration mismatch.
- Exercise definitions are seeded from src/lib/exercise-library.ts into workout state; UI resolves definitions from that state — why: custom exercises work in logging, history, and selectors without separate lookup paths.
- Shared exercise browsing and overlays live in src/components/exercises; exercise history and record calculations stay pure in src/lib/exercise-logic.ts — why: the tab and workout selector share behavior and testable calculations.
