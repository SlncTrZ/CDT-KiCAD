import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { KiCADMcpServer } from "../src/server.js";

const pythonBridge = fileURLToPath(new URL("../python/kicad_interface.py", import.meta.url));

/**
 * Read-only tools, per the repo's own SAFE_READ classification
 * (src/operation-receipts.ts): get_/list_/find_/search_/check_/validate_/
 * is_/system_ prefixes, plus `help` (SAFE_READ_COMMANDS). Every other tool
 * is treated as mutating: exports write files, render tools have a file
 * mode, and everything else changes board, schematic, library or session
 * state. Tools that are read-only in effect (or read-only by default) but
 * outside the prefix rule deliberately carry no readOnlyHint until the
 * prefix rule itself is extended: generate_netlist, query_traces,
 * query_zones, digikey_test_connection, digikey_check_library_availability,
 * digikey_search_parts, suggest_jlcpcb_alternatives,
 * batch_list_symbol_pins, lint_offgrid, estimate_airwire_lengths.
 */
const READ_ONLY_TOOLS = new Set<string>([
  "check_clearance", "check_courtyard_overlaps", "check_freerouting", "check_kicad_ui", "check_placement_clearance", "find_component",
  "find_duplicate_symbols", "find_orphaned_wires", "find_overlapping_elements", "find_wires_crossing_symbols", "get_backend_state", "get_board_2d_view",
  "get_board_extents", "get_board_info", "get_board_origin", "get_category_tools", "get_component_geometry", "get_component_list",
  "get_component_pads", "get_component_properties", "get_datasheet_url", "get_design_rules", "get_drc_violations", "get_elements_in_region",
  "get_footprint_info", "get_jlcpcb_database_stats", "get_jlcpcb_part", "get_layer_list", "get_net_at_point", "get_net_connections",
  "get_net_pads", "get_nets_list", "get_pad_position", "get_pads", "get_project_info", "get_ratsnest",
  "get_registry_part", "get_schematic_component", "get_schematic_pin_locations", "get_schematic_view", "get_schematic_view_region", "get_sheet_properties",
  "get_symbol_info", "get_wire_connections", "help", "is_dirty", "list_floating_labels", "list_footprint_libraries",
  "list_graphics", "list_libraries", "list_library_footprints", "list_library_symbols", "list_library_table", "list_schematic_components",
  "list_schematic_labels", "list_schematic_nets", "list_schematic_texts", "list_schematic_wires", "list_symbol_libraries", "list_symbol_pins",
  "list_symbols_in_library", "list_tool_categories", "search_footprints", "search_jlcpcb_parts", "search_parts_registry", "search_symbols",
  "search_tools", "system_capabilities", "system_status", "validate_schematic", "validate_symbol_library",
]);

function loadTools(): Record<string, any> {
  const host = new KiCADMcpServer(pythonBridge, "error");
  const target = new McpServer({ name: "test-kicad", version: "0.0.0" });
  host.registerAllOn(target);
  return (target as any)._registeredTools;
}

/** Description on a zod schema, unwrapping .optional() / .default(). */
function zodDescription(schema: any): string | undefined {
  let cur = schema;
  const seen = new Set<unknown>();
  while (cur && typeof cur === "object" && !seen.has(cur)) {
    seen.add(cur);
    const def = cur._def;
    if (!def || typeof def !== "object") return undefined;
    if (typeof def.description === "string" && def.description.trim() !== "") {
      return def.description;
    }
    cur = def.innerType;
  }
  return undefined;
}

describe("tool annotations (TDQS P1/P2/P3)", () => {
  it("registers 239 tools", () => {
    expect(Object.keys(loadTools())).toHaveLength(239);
  });

  it("every tool description carries Side-effects and Disambiguation lines", () => {
    const tools = loadTools();
    const missing: string[] = [];
    for (const [name, tool] of Object.entries(tools)) {
      const desc = typeof tool.description === "string" ? tool.description : "";
      if (
        desc.length < 20 ||
        !desc.includes("Side-effects:") ||
        !desc.includes("Disambiguation:")
      ) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it("readOnlyHint is true exactly for the read-only tools", () => {
    const tools = loadTools();
    const wrong: string[] = [];
    for (const [name, tool] of Object.entries(tools)) {
      const hint = (tool as any).annotations?.readOnlyHint;
      if (READ_ONLY_TOOLS.has(name) ? hint !== true : hint === true) {
        wrong.push(name);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("every top-level parameter (except the injected audit reason) is described", () => {
    const tools = loadTools();
    let total = 0;
    const undescribed: string[] = [];
    for (const [name, tool] of Object.entries(tools)) {
      const shape = tool.inputSchema?._def?.shape;
      const params = typeof shape === "function" ? shape() : shape;
      if (!params || typeof params !== "object") continue;
      for (const [param, schema] of Object.entries(params)) {
        if (param === "reason") continue;
        total += 1;
        if (!zodDescription(schema)) undescribed.push(`${name}.${param}`);
      }
    }
    expect(total).toBe(1055);
    expect(undescribed).toEqual([]);
  });
});
