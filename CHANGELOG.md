# CDT-KiCAD release notes

## 0.1.5 — 2026-12-10

### TDQS fixes (Phase 2)

- All 239 tools now carry `readOnlyHint` annotations (71 read-only tools)
  and `Side-effects:` / `Disambiguation:` lines in their descriptions.
- The 19 previously undescribed tool parameters now have `.describe()`
  (notably `update_graphic`, which was 0/9).
- Tiered discovery workflow documented in `docs/TOOL_GUIDE.md`
  (essentials -> categories -> keyword search).

### CI

- Pin `networkx==3.6.1` in the Python lockfiles: CI runs Python 3.11 and
  networkx >= 3.7 requires Python >= 3.12.
- Pin `numpy==2.4.6` in the Python lockfiles: numpy 2.5.5 requires
  Python >= 3.12 (2.4.0 is yanked).
- Pin `pytest==9.1.1` in `requirements-dev.lock` (`pytest>=7.4.0,<9.2` in
  `requirements-dev.txt`): pytest 9.2.0 `MonkeyPatch.setattr` (#10644 fix)
  deletes auto-created `MagicMock` children of the shared `pcbnew` stub on
  teardown, breaking 10 behavioral tests + 1 error. 9.1.1 is the last good
  release; unpin when upstream fixes the mock interaction.

### Docs

- SDK version strings updated to the installed 1.32.2.
- KiCad 10.0 install paths added to the Python default search lists
  (9.0/8.0 kept as fallbacks).

## 0.1.4 — 2026-10-23

- Add badges, pyproject license metadata, and ready-to-install MCP client quickstart configurations (Claude Desktop & Cursor) in README for Glama Grade A.
- Synchronize provider contract and package metadata across typescript and python layers.

## 0.1.3 — independent split-host provider

- HTTP MCP service on control host delegates native commands to authenticated loopback workstation agent via SSH forward; no local Linux KiCad process.
- Remote dispatch pins runtime generation and preserves typed failure, operation receipts and uncertainty fences.
- Long-running command deadlines follow the command policy; standalone HTTP service no longer exits on stdin EOF.

## 0.1.2 — fail-fast bridge startup

- Fail promptly with a typed `provider_unavailable` error if the Python child exits before READY; remove readiness listeners and timer on settlement.
- Skipping pcbnew import validation no longer suppresses unrelated startup prerequisite failures.
- No new native KiCad target qualification or tool contract changes.

## 0.1.1 — documentation and release maintenance

- Stable source-only release/install/rollback guide and refreshed documentation index; no new KiCad native support claims.
- Verified existing 239-tool registry identity and unchanged contract v2; upstream version preserved in attribution.

## 0.1.0 — stable CDT product numbering

- Existing KiCAD capabilities retained; package version normalized to `0.1.0`.
- Canonical tag `v.0.1.0`, distinct from upstream `v2.7.0`.
- No new native KiCAD qualification implied by metadata-only changes.

## 2.7.0-cdt.1 — historical fork baseline

CDT adapts upstream `v2.7.0` to the SlncTrZ provider contract:

- Stable `kicad` identity and read-only help/status/capability tools.
- STDIO by default; opt-in authenticated Streamable HTTP and health liveness.
- 239 registered tools; 236 searchable across 20 categories, with three
  discovery controls intentionally direct-only.
- Backend/session pinning and explicit unsupported-capability behavior.
- Bounded transport responses and uncertainty handling for ambiguous outcomes.

Source snapshots and their identities are listed in
[GitHub releases](https://github.com/SlncTrZ/CDT-KiCAD/releases).
A source release is not a new native acceptance certificate.

Upstream release history is maintained in the
[upstream changelog](https://github.com/mixelpixx/KiCAD-MCP-Server/blob/main/CHANGELOG.md).
See [ATTRIBUTION](ATTRIBUTION.md) and [LICENSE](LICENSE) for origin and licensing.
