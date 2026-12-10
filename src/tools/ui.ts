/**
 * UI/Process management tools for KiCAD MCP server
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { logger } from "../logger.js";
import { formatKicadResult } from "./tool-response.js";

export function registerUITools(server: McpServer, callKicadScript: Function) {
  // Get MCP/KiCAD backend and loaded file state
  server.tool(
    "get_backend_state",
    "Return the active backend, realtime status, loaded project/board paths, and dirty state. Side-effects: None. Read-only. Disambiguation: get_backend_state reports the live backend and session state. For provider liveness use system_status; to reconnect use reconnect_backend; to change ownership use rebind_backend_session.",
    {},
    { readOnlyHint: true },
    async () => {
      logger.info("Getting KiCAD backend state");
      const result = await callKicadScript("get_backend_state", {});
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
    "reconnect_backend",
    "Reconnect an IPC-owned board session only when the live KiCAD document identity still matches the pinned board. Never falls back to SWIG. Side-effects: Changes session backend state (reconnects the IPC-owned session); no files are modified. Disambiguation: reconnect_backend reconnects an IPC-owned session when the live document still matches. To transfer ownership (IPC or SWIG) use rebind_backend_session; for backend state use get_backend_state.",
    {},
    async () => {
      logger.info("Reconnecting KiCAD backend session");
      const result = await callKicadScript("reconnect_backend", {});
      return formatKicadResult(result);
    },
  );

  server.tool(
    "rebind_backend_session",
    "Explicitly rebind backend ownership. IPC requires matching live document identity; SWIG requires the same board path and explicit confirmation before discarding possibly-unsaved live GUI state. Side-effects: Changes backend session ownership; an IPC-to-SWIG rebind discards possibly-unsaved live GUI state (requires confirmDiscardLiveState=true). Disambiguation: rebind_backend_session TRANSFERS backend ownership (IPC or SWIG). To reconnect the same IPC session use reconnect_backend.",
    {
      targetBackend: z.enum(["ipc", "swig"]).describe("Backend to rebind to: ipc (live KiCad GUI) or swig (direct file access)"),
      boardPath: z
        .string()
        .optional()
        .describe("Expected .kicad_pcb identity; defaults to pinned path"),
      confirmDiscardLiveState: z
        .boolean()
        .optional()
        .describe("Required for IPC->SWIG rebind because unsaved GUI edits may be discarded"),
    },
    async (args: {
      targetBackend: "ipc" | "swig";
      boardPath?: string;
      confirmDiscardLiveState?: boolean;
    }) => {
      logger.info("Explicitly rebinding KiCAD backend session");
      const result = await callKicadScript("rebind_backend_session", args);
      return formatKicadResult(result);
    },
  );

  // Check if KiCAD UI is running
  server.tool("check_kicad_ui", "Check if KiCAD UI is currently running. Side-effects: None. Read-only. Disambiguation: Use check_kicad_ui to check if KiCAD UI is currently running; use launch_kicad_ui instead to launch KiCAD UI, optionally with a project file.", {},
    { readOnlyHint: true }, async () => {
    logger.info("Checking KiCAD UI status");
    const result = await callKicadScript("check_kicad_ui", {});
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  });

  // Launch KiCAD UI
  server.tool(
    "launch_kicad_ui",
    "Launch KiCAD UI, optionally with a project file. Side-effects: Launches the KiCad GUI application (a new OS process), optionally opening a project file. Disambiguation: launch_kicad_ui starts the KiCad GUI application. To check whether it is running use check_kicad_ui; to open a project in the session use open_project.",
    {
      projectPath: z.string().optional().describe("Optional path to .kicad_pcb file to open"),
      autoLaunch: z
        .boolean()
        .optional()
        .describe("Whether to launch KiCAD if not running (default: true)"),
    },
    async (args: { projectPath?: string; autoLaunch?: boolean }) => {
      logger.info(
        `Launching KiCAD UI${args.projectPath ? " with project: " + args.projectPath : ""}`,
      );
      const result = await callKicadScript("launch_kicad_ui", args);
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

  logger.info("UI management tools registered");
}
