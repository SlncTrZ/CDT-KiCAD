/**
 * Project management tools for KiCAD MCP server
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerProjectTools(server: McpServer, callKicadScript: Function) {
  // Create project tool
  server.tool(
    "create_project",
    "Create a new KiCAD project. Side-effects: Creates a new KiCad project (directory plus .kicad_pro, .kicad_sch and .kicad_pcb files) at the given path. Disambiguation: create_project creates a NEW KiCad project. To open an existing project use open_project; to create a new SCHEMATIC only use create_schematic; to create a board from a schematic use create_board_from_schematic.",
    {
      path: z.string().describe("Project directory path"),
      name: z.string().describe("Project name"),
    },
    async (args: { path: string; name: string }) => {
      const result = await callKicadScript("create_project", args);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );

  // Open project tool
  server.tool(
    "open_project",
    "Open an existing KiCAD project. Side-effects: Loads the project into the session; no files are modified. Disambiguation: open_project opens an existing PROJECT. To open a single board file use open_board; to create a new project use create_project.",
    {
      filename: z.string().describe("Path to .kicad_pro or .kicad_pcb file"),
    },
    async (args: { filename: string }) => {
      const result = await callKicadScript("open_project", args);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );

  server.tool(
    "open_board",
    "Open a specific .kicad_pcb board file and refresh the MCP in-memory board state. Side-effects: Loads the board file into the session and refreshes the in-memory board state; the file itself is not modified. Disambiguation: open_board opens a single .kicad_pcb file. To open a whole project use open_project.",
    {
      boardPath: z.string().describe("Path to the .kicad_pcb file to open"),
    },
    async (args: { boardPath: string }) => {
      const result = await callKicadScript("open_board", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    "reload_board",
    "Reload the current or specified .kicad_pcb from disk, discarding stale in-memory board state. Side-effects: Discards unsaved in-memory board state and reloads the board from disk. Disambiguation: reload_board reloads the board from disk, discarding stale in-memory state. To discard with explicit discard semantics use discard_or_reload; to close the project use close_project.",
    {
      boardPath: z
        .string()
        .optional()
        .describe("Optional .kicad_pcb path; defaults to current board"),
    },
    async (args: { boardPath?: string }) => {
      const result = await callKicadScript("reload_board", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  // Close project tool
  server.tool(
    "close_project",
    "Close the currently loaded KiCAD project: optionally save, then drop the in-memory board and clear session state. Use this to hand control back so the user (or the agent) can edit project files directly without the MCP later clobbering those changes on save. Side-effects: Optionally saves the board, then drops the in-memory board and clears session state. With save=false, unsaved changes are discarded. Disambiguation: close_project closes the loaded project (optionally saving). To discard in-memory state and reload from disk use discard_or_reload; to save without closing use save_project.",
    {
      save: z
        .boolean()
        .optional()
        .describe(
          "Save the board to disk before closing (default true). If false and there are unsaved changes, the close proceeds but the response warns they were discarded.",
        ),
      forceExternalChanges: z
        .boolean()
        .optional()
        .describe("Save despite external changes to the loaded SWIG board file"),
      force: z.boolean().optional().describe("Backward-compatible alias for forceExternalChanges"),
    },
    async (args: { save?: boolean; force?: boolean; forceExternalChanges?: boolean }) => {
      const result = await callKicadScript("close_project", args);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );

  // Save project tool
  server.tool(
    "save_project",
    "Save the current KiCAD project. Refuses to overwrite the board file if its " +
      "contents changed on disk since load (external edit) unless force is true." + " Side-effects: Overwrites the project and board files on disk with the in-memory state. Disambiguation: save_project saves the whole PROJECT (and board). To save only the board use save_board; to save under a new path use save_as.",
    {
      path: z.string().optional().describe("Optional new path to save to"),
      force: z
        .boolean()
        .optional()
        .describe(
          "Overwrite the loaded board file even if its on-disk contents changed externally",
        ),
      forceExternalChanges: z
        .boolean()
        .optional()
        .describe("Explicit alias for force; takes precedence when both are provided"),
      overwrite: z
        .boolean()
        .optional()
        .describe("Replace an existing destination when path points to a different file"),
      operationId: z
        .string()
        .optional()
        .describe(
          "Stable semantic operation ID. Reuse the same value after an uncertain timeout; never mint a new ID for a blind retry.",
        ),
    },
    async (args: {
      path?: string;
      force?: boolean;
      forceExternalChanges?: boolean;
      overwrite?: boolean;
      operationId?: string;
    }) => {
      const result = await callKicadScript("save_project", args);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );

  server.tool(
    "save_board",
    "Save the current PCB board. Refuses to overwrite external disk edits unless force=true. Side-effects: Overwrites the .kicad_pcb file on disk with the in-memory board. Disambiguation: save_board saves the current BOARD only. To save the whole project use save_project; to save under a new path use save_as.",
    {
      boardPath: z.string().optional().describe("Optional destination .kicad_pcb path"),
      force: z
        .boolean()
        .optional()
        .describe("Overwrite even if the board changed externally on disk"),
      forceExternalChanges: z.boolean().optional().describe("Explicit alias for force"),
      overwrite: z
        .boolean()
        .optional()
        .describe("Replace boardPath if it already exists and differs from the current board"),
    },
    async (args: {
      boardPath?: string;
      force?: boolean;
      forceExternalChanges?: boolean;
      overwrite?: boolean;
    }) => {
      const result = await callKicadScript("save_board", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    "save_as",
    "Save the current PCB board to a new .kicad_pcb path. Side-effects: Writes the in-memory board to a new .kicad_pcb path; the original file is untouched. Disambiguation: save_as saves the board to a NEW path. To overwrite the current file use save_board or save_project.",
    {
      boardPath: z.string().describe("Destination .kicad_pcb path"),
      overwrite: z.boolean().optional().describe("Replace the destination if it already exists"),
      force: z
        .boolean()
        .optional()
        .describe("Allow saving over external changes to the loaded file"),
      forceExternalChanges: z
        .boolean()
        .optional()
        .describe("Explicit alias for force; takes precedence when both are provided"),
    },
    async (args: {
      boardPath: string;
      overwrite?: boolean;
      force?: boolean;
      forceExternalChanges?: boolean;
    }) => {
      const result = await callKicadScript("save_as", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    "is_dirty",
    "Return whether the MCP knows the loaded board has unsaved memory changes or external disk changes. Side-effects: None. Read-only. Disambiguation: is_dirty only REPORTS whether the board has unsaved changes. To save use save_project or save_board.",
    {},
    { readOnlyHint: true },
    async () => {
      const result = await callKicadScript("is_dirty", {});
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    "discard_or_reload",
    "Discard the current in-memory PCB state and reload the board from disk. Side-effects: Destructive: discards unsaved in-memory PCB state and reloads the board from disk. Disambiguation: discard_or_reload discards in-memory PCB state and reloads from disk. To reload without the discard semantics use reload_board.",
    {
      boardPath: z
        .string()
        .optional()
        .describe("Optional .kicad_pcb path; defaults to current board"),
    },
    async (args: { boardPath?: string }) => {
      const result = await callKicadScript("discard_or_reload", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  // Get project info tool
  server.tool(
    "get_project_info",
    "Get information about the current KiCAD project. Side-effects: None. Read-only. Disambiguation: get_project_info reports project info. For BOARD info (dimensions, layers, DRC) use get_board_info.",
    {},
    { readOnlyHint: true },
    async () => {
      const result = await callKicadScript("get_project_info", {});
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );

  server.tool(
    "snapshot_project",
    "Create a recovery checkpoint manifest with source identity/revision and SHA-256 hashes for copied project resources. Recovery checkpoints exclude prompt/session logs by default. Side-effects: Writes checkpoint copies of project resources plus a manifest (with SHA-256 hashes) to disk; the project itself is not modified. Disambiguation: snapshot_project CREATES a recovery checkpoint. To restore one use restore_checkpoint.",
    {
      step: z.string().optional().describe("Optional step identifier used in the checkpoint name"),
      label: z.string().optional().describe("Optional short checkpoint label"),
      checkpointId: z
        .string()
        .optional()
        .describe("Optional stable checkpoint ID; generated when omitted"),
      scope: z.string().optional().describe("Checkpoint scope label (default: project)"),
      projectPath: z
        .string()
        .optional()
        .describe("Project directory; defaults to the currently loaded board directory"),
    },
    async (args: {
      step?: string;
      label?: string;
      checkpointId?: string;
      scope?: string;
      projectPath?: string;
    }) => {
      const result = await callKicadScript("snapshot_project", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.tool(
    "restore_checkpoint",
    "Restore a recovery checkpoint only after manifest/resource hash validation, then reopen the restored board and verify semantic read-back. checkpointed_atomic is true only after all verification succeeds. Side-effects: Destructive: overwrites project files from the checkpoint, then reopens the restored board and verifies semantic read-back. Disambiguation: restore_checkpoint RESTORES a recovery checkpoint (destructive). To create one use snapshot_project.",
    {
      checkpointPath: z.string().describe("Path to a checkpoint directory containing manifest.json"),
      projectPath: z
        .string()
        .optional()
        .describe("Optional restore target; defaults to the current/source project directory"),
    },
    async (args: { checkpointPath: string; projectPath?: string }) => {
      const result = await callKicadScript("restore_checkpoint", args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    },
  );
}
