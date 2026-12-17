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

## CentralIA architecture

- Site release uses an atomic operator-only database function to consume a valid saved-content approval, enforce the kill switch, append the audit and expose an immutable public copy; social publishing stays on its separate simulated path.

- Pure agent logic (contracts, gates, parsers, calculators) lives in `src/lib/core/` with no I/O, so it is unit-testable and shared by client and server.
- Server-only orchestration lives in `src/lib/server/*.server.ts`; browser-callable entry points are `src/lib/api/*.functions.ts`, all guarded by `requireOperator` because every agent action is operator-only.
- Audit and approval hashes use the Python-compatible canonical JSON in `src/lib/core/canonical.ts` and exact timestamps (`ts_exact`); never re-serialize stored audit `detail` text, or the imported hash chain breaks.
- Audit, approval and kill-switch writes go through database functions (append-only triggers); do not write those tables directly from app code.
- Research, summary, funnel analysis and saved-content stages append completion records through Runtime.auditStage; a missing audit write cannot be reported as a completed stage.
- LLM calls go through `src/lib/server/llm.server.ts`: Groq when `GROQ_API_KEY` is set, Lovable AI otherwise, so the provider can switch without touching agents.
- Server function results must be plain JSON; wrap agent outcomes with `outcomeDto`/`toJson` from `src/lib/core/json.ts`.
- Runtime settings and per-agent preferences are read from operator-only tables on each request; custom prompts supplement rather than replace fixed contracts and gates, and private keys stay in Cloud Secrets.
- Every tool name, its owning agent, required parameters and sequencing come from the single registry in `src/lib/core/toolRegistry.ts`; no other layer may hardcode a tool name, so monitor rules, permission seeds and studio dispatch stay in sync.
- The CloneStudio client (`src/lib/server/studio.server.ts`) is the only place that reaches the service: http only on loopback, https only for a host the operator listed in `STUDIO_ALLOWED_HOSTS`, no redirects, a hard response ceiling, and answers reduced to allowlisted fields. Any new studio capability is added through the closed action -> gate -> monitor -> permission path, never as a direct call.
- Remote Studio calls require Cloudflare Access service credentials from Cloud Secrets bound to an exact HTTPS origin; local calls never send them, and only non-secret readiness states reach the UI, preventing credential disclosure on host changes.

- The console uses graphite-blue surfaces and amber accents through shared semantic tokens; agent cards keep presentation-only descriptions and never change dispatch.
- Shared visual styling uses semantic tokens and console primitives; the app shell owns grouped navigation and an accessible mobile drawer so agent pages stay consistent without changing execution logic.
- Sales and funnel share a scoped commerce workspace and a read-only result presenter; local theme tokens and existing server actions keep storefront styling separate from execution and tenant data.
- Shopify catalog reads use operator-guarded loaders; human-operated carts use the public Storefront API and persisted Zustand state, never agent tools or Admin credentials. Shopify prices and API-returned checkout URLs remain authoritative; no invented products or automated orders.
- Studio presentation derives import fields from its existing action contracts and keeps session outcomes separate from persisted agent logs; developer UI never bypasses the supervised service client.

## Commercial Phase 2 boundaries

- Commercial tables use active tenant memberships and composite tenant foreign keys, never the global operator role as a data-access bypass; this preserves isolation without changing the legacy operator agents.
- Commercial events and approvals use separate tenant-scoped tables and protected database functions; this leaves the imported legacy audit chain byte-compatible.
- Commercial table privileges are explicitly revoked before minimum grants are assigned; inherited default privileges otherwise retain unsafe operations such as truncate.
- Database guards check the shared kill switch, immutable tenant identity, catalog limits and approval consumption; invariants therefore apply even before the later application orchestration exists.
- Commercial audit appends acquire a per-tenant transaction lock before allocating an exact, monotonically increasing timestamp; concurrent mutations retain a verifiable hash order.
- Private commercial attachments use organization/user/file paths and authenticated short-lived signed URLs; no public URLs are issued.
- Commercial pages use shared organization-scoped queries and strict server functions with requireOperator, membership validation and existing database guards; atomic multi-record saves use commercial_save_record.
- Document HMACs are tenant-bound, computed server-side and written only through the service-role-only commercial_store_document RPC after actor, membership and kill checks; tokens and plaintext are never returned, and legacy document columns remain blocked.
- Commercial agent analysis derives its tool from the central registry, passes ToolMonitor and tenant grants, and completes only with an atomic commercial audit; automation definitions remain non-executable drafts.
- Commercial user references are plain UUIDs rather than foreign keys into managed auth tables; identity existence must be validated by later membership provisioning.
- Keep real database permission regressions in src/test/*.database.sql and execute them through Cloud data-query tools inside rollback-contained transactions; fixtures must not become migrations or permanent auth accounts.

- Follow-up and report rules live in core/followUp.ts; customer activities use authenticated tenant-scoped writes and existing audit triggers, never message delivery.
- Profit planning uses core/profitability.ts; service packages use the guarded product RPC, keeping costs private and avoiding double taxation of final prices.
