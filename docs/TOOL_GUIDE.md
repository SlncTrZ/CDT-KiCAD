# CDT-KiCAD Tool Guide (runtime contract source)

> This file is the runtime-readable operating guide for the CDT-KiCAD provider.
> The `help` tool serves this exact file content (plus version/fingerprint fields)
> so clients always read the running contract, not a stale copy.
> Fork: CDT-KiCAD adapts upstream `mixelpixx/KiCAD-MCP-Server` (MIT) to the
> SlncTrZ MCP Provider Standard. See `ATTRIBUTION.md`.

## Provider identity

- Provider ID: `kicad` (stable, lowercase ASCII).
- Gateway canonical tools: `kicad.<tool>` (e.g. `kicad.help`, `kicad.open_project`).
- Bare tool names are advertised by this provider; SlncTrZ-MCP owns namespacing.

## Transport

- Local mode (default): STDIO — `npm run build && node dist/index.js`.
- Network mode (opt-in): Streamable HTTP `POST /mcp` (MCP 2025-06-18, SDK 1.32.2).
- Health (unauthenticated, side-effect free): `GET /healthz` returns
  `{ status, provider, provider_version, contract_version }`.
- Select mode with `MCP_TRANSPORT=stdio|http|both` (default `stdio`),
  `MCP_HOST` (default `127.0.0.1`), `MCP_PORT` (default `3100`).

## Authentication (network mode)

- Primary: `Authorization: Bearer <token>`.
- Compatibility: `X-API-Key: <token>` (same single authorization layer).
- Token source: `KICAD_MCP_TOKEN` environment variable / secret manager.
  Never in URLs, tool args, logs, or Git-tracked config.
- Fail-closed: HTTP refuses to start without a token unless
  `MCP_ALLOW_UNAUTHENTICATED=1` is set explicitly for local loopback testing.
  That test mode is enforced as loopback-only (`localhost`, `127.0.0.0/8`,
  or `::1`); wildcard/LAN binds fail startup.
- Failures: `401` missing/invalid identity, `403` valid identity but denied.
- Vendor keys (`JLCPCB_*`, `DIGIKEY_*`) stay server-side env vars and are
  never accepted as tool arguments.

## Discovery tools (call by bare name locally)

- `help` — read-only operating contract (this guide + versions + fingerprint).
- `system_status` — liveness, backend, dependency reachability (no side effects).
- `system_capabilities` — machine-readable capability map (see below).
- `list_tool_categories` — browse the 20 indexed ECAD categories.
- `get_category_tools` — tools inside one category.
- `search_tools` — keyword search across 236 indexed tools.

Every ECAD tool is registered directly and callable by name; discovery is a
catalogue, never a gate. Of 239 registered tools, 236 are indexed. The three
meta-discovery controls above are intentionally excluded from their own keyword
catalogue to avoid circular self-discovery. Do not invent tool names — search
first.

## Discovery workflow (tiered)

Use the tiers in order — do not invent tool names, search first.

1. **Essentials (always visible, 39 tools).** Project lifecycle
   (`create_project`, `open_project`, `save_project`, `close_project`),
   core PCB/schematic operations, schematic <-> PCB sync
   (`sync_schematic_to_board`, `create_board_from_schematic`) and UI/backend
   controls. The full list is `directToolNames` in `src/tools/registry.ts`.
2. **Categories (20 categories, 236 tools).** Browse the catalogue with
   `list_tool_categories`, then `get_category_tools` for one category.
3. **Keyword search (236 indexed tools).** `search_tools` matches names,
   descriptions and tags; prefer it when you know roughly what you need.

The three meta-discovery controls (`list_tool_categories`,
`get_category_tools`, `search_tools`) are intentionally direct-only: they are
excluded from their own keyword catalogue to avoid circular self-discovery.

### Naming exceptions

Two single-word names are documented exceptions to the
`<domain>_<action>[_<target>]` convention: `help` (the discovery control
serving this guide) and `autoroute` (the Freerouting entry point, named after
the backend command and its own category). Both carry a `Disambiguation:`
line in their tool description.

## Capability map (honest subset)

`system_capabilities` reports this shape; unsupported means a typed refusal,
never fake success:

- `common.document.{new,open,info,save,save_as,close}` — supported (project tools).
- `common.object.{list,get,count}` — supported (board/component/schematic queries).
- `common.organization.list` — supported (layers, net classes).
- `common.transform.{move,rotate}` — supported for board components (native).
- `common.transaction.*`, `common.undo`, `common.redo` — UNSUPPORTED as
  native atomic/undo operations. Recovery is explicit: create `snapshot_project`,
  then use `restore_checkpoint`; this does not turn ordinary mutations into a
  globally atomic transaction.
- `common.import_asset` / `common.export_asset` — supported (import_*/export_*).
- `common.validate.*` / `common.inspect` / `common.measure` — supported
  (`validate_*`, `run_drc`, `run_erc`, extents/clearance queries).
- `kicad.schematic.*`, `kicad.board.*`, `kicad.routing.*`, `kicad.library.*`,
  `kicad.export.*`, `kicad.drc.*`, `kicad.parts.*` — provider extensions,
  permanently KiCAD-specific (never promoted to common unilaterally).
- `kicad.recovery.checkpoint` — supported in snapshot mode. A restore may report
  `checkpointed_atomic=true` only after manifest/hash validation, file restore,
  board reopen, and semantic read-back all succeed.

Runtime capability entries distinguish static implementation from current
availability: `implemented` says the provider has the operation;
`available_now` is computed from the current backend/session context and is
accompanied by `backend`, `reason`, and `context` fields.

Backend/session state is one of `none | swig | ipc | degraded_uncertain`.
An IPC-owned session that loses IPC stays IPC-owned and becomes
`degraded_uncertain`; it never silently reloads the saved board and continues
mutating through SWIG. The live board identity is also re-checked while an
IPC-owned session is active, so switching the KiCad GUI to another board makes
the session degraded before any mutation is routed. Mutations then fail closed
with typed `provider_unavailable`. Only explicitly classified saved-file reads
may use a SWIG/disk fallback, and their response labels the
source/backend/reason. Closing a degraded session with `save=false` is an
explicit discard and warns that unsaved GUI state may have been lost.

Use `reconnect_backend` to restore an IPC-owned session only after the live
KiCad document identity matches the pinned board. Use
`rebind_backend_session` for an explicit ownership transfer; IPC→SWIG requires
the same board identity plus `confirmDiscardLiveState=true` because unsaved GUI
state may otherwise be lost. A SWIG-pinned session never silently upgrades to
IPC. See `get_backend_state`.

## Safety rules every client must respect

1. Validate inputs before side effects; undeclared fields are rejected at every declared object boundary by strict MCP schemas.
2. Writes document persistence: `save_*` overwrites files; `delete_*` /
   `clear_board_outline` are destructive and separated from ordinary edits.
3. A timeout is NOT proof of cancellation/failure. For representative
   timeout-recoverable mutations (`move_component`, `set_board_size`,
   `save_project`, `export_pdf`), provide a stable `operationId`; receipts
   expose canonical `operation_id` with `committed | failed | uncertain`.
   Timeout marks the operation `uncertain`; a same-ID retry is not executed
   again, and dependent mutations are blocked until reconciliation resolves the receipt.
4. Reconciliation is operation-specific, not global idempotency. Component
   position/layer/rotation, board extents, persisted save identity/hash, and
   exported PDF artifact identity/hash are read back. Other timed-out mutations
   remain `uncertain`; do not mint a new operation ID and blindly retry them.
5. Recovery checkpoints contain `checkpoint_id`, scope, source identity/revision
   where available, and SHA-256/size for every included resource. Prompt/session
   logs and nested snapshots are excluded by default.
6. `restore_checkpoint` validates the checkpoint before mutation, restores only
   the source-bound project, reopens the board, then compares deterministic
   semantic state. Only that verified path may return `checkpointed_atomic=true`.
7. Caller filesystem paths are canonicalized before dispatch; `..`, absolute
   escape, symlink/junction escape, drive/case mismatch and sibling-prefix tricks
   are rejected. Project reads/writes stay under the active project root.
   Open/create and library/import/export operations may additionally use roots
   explicitly trusted by the operator via `KICAD_MCP_TRUSTED_ROOTS` (OS path-list
   separator). Temporary staging is limited to the system temp workspace.
8. Engineering interpretation (standards compliance, TCVN/QCVN, Audit Reports)
   belongs to CDT_Engineer Production Domains — this provider reports ECAD
   facts (geometry, nets, violations, measurements) only.

## Error vocabulary

Provider/backend execution failures use a JSON text payload with `success: false`,
canonical `kind`, `message`, `retryable`, and optional sanitized `details`:
`authentication_error | authorization_error | validation_error | not_found |
conflict | rate_limited | timeout | provider_unavailable | internal_error |
unsupported_capability`. These outward failures never include credentials,
tokens, Python stack traces, traceback source paths, or Python `sys.path` dumps.
MCP schema-validation failures are rejected by the SDK before handler dispatch;
they are protocol-layer validation errors and are non-retryable, rather than a
provider execution payload.

## Release acceptance evidence

Repository tooling can prepare native/negative fixture plans, weighted score
reports and evidence manifests, but those artifacts do not certify a build by
themselves. Native evidence must be rerun against the final integration HEAD on
the target KiCAD build. For the current CDT-certified target, CLI/native
execution is the release lane; GUI IPC loss remains an optional capability
check rather than a release hard gate. Any failed hard gate means
`NOT CERTIFIED` regardless of weighted score. Evidence manifests reject
prompt/credential fields and record explicit verification limitations.

## Versioning

- `provider_version` — this software build (semver + `-cdt.N` fork suffix).
- `contract_version` — this help/discovery/tool contract (`cdt-kicad-contract-v2`).
- `common_contract_version` — applied CDT common semantics (`cdt-common-v1`).
- `protocol_version` — MCP protocol / SDK compatibility declaration.
- `contract_hash` — SHA-256 over this guide's canonical content; clients and
  the gateway use it to detect contract drift.
