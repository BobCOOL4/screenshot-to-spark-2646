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
- All demo data comes from one seeded store (src/lib/mock/seed.ts + src/lib/store.tsx, persisted to localStorage); pages derive metrics via computeMetrics, never their own mock data — keeps every page consistent.
- Seed uses a deterministic PRNG, never Math.random — SSR and client must render the same data.
- Performance fees are computed only from experiment-attributed incremental conversions (src/lib/billing.ts) — product requirement.
- UI strings live in src/lib/i18n-dict.ts (zh default, en); use t(key), no hard-coded copy.
- Navigation and module phases (P0/P1/P2) are defined once in src/lib/nav.ts.
- Every simulated business operation is an event in src/lib/engine.ts (applyAction): it updates all linked entities and writes one audit entry — keeps modules in sync and auditable.
- Billing params live in store state (billingParams), not constants; computeBilling takes them as an argument — prices are Demo values and must stay editable.
- Store state carries a schema version; bump SCHEMA_VERSION (seed.ts) and the storage key when the shape changes so stale localStorage is ignored.
- Modules dispatch through useSimulate (components/common) for unified success/failed/blocked toasts; shared UI (DataTable, DetailDrawer, FormDialog, ConfirmDialog, StatusTag, SimMark, pickers, Records) lives in src/components/common.
- Enum labels use tr(`e.<value>`) / tr(`act.<action>`) from src/lib/i18n-dict-p2.ts; unknown keys fall back to the raw value.
- User-center views (lifecycle buckets, auto tags, value tier, priority, ops buckets) are derived in src/lib/customers.ts, never stored — keeps them consistent after every event.
- Auto tags (TagDef.auto) are computed from data and cannot be attached, removed or deleted by hand; only manual tags live in Customer.tags.
- Phase 3+ UI strings go in src/lib/i18n-dict-p3.ts and are read with tr(key).
- KYC-agent views (blocker, intent, pool status, trends, per-strategy/channel stats) are derived in src/lib/kyc.ts; preset strategies A–F, knowledge and templates live in src/lib/kyc-content.ts — one source for every KYC page.
- Phase 4+ (KYC agent) strings go in src/lib/i18n-dict-p4.ts, read with tr(key).
- Preset strategies and knowledge items carry preset=true and cannot be deleted; all saved copy passes checkContent — compliance requirement.
