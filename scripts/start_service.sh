#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

echo "============================================================"
echo "  CDT-KiCAD: On-Demand Service Launcher (PC 171)"
echo "============================================================"

if ! command -v node &>/dev/null; then
    echo "[ERROR] Node.js is not found in PATH."
    exit 1
fi

if [ ! -f "${REPO_ROOT}/dist/index.js" ]; then
    echo "[INFO] Building TypeScript project..."
    npm run build
fi

PORT="${1:-8816}"
TRANSPORT="${2:-http}"

export KICAD_MCP_TOKEN="${KICAD_MCP_TOKEN:-cdt-kicad-session-token}"
export MCP_TRANSPORT="${TRANSPORT}"
export MCP_HOST="127.0.0.1"
export MCP_PORT="${PORT}"

echo "[INFO] Transport: ${MCP_TRANSPORT}"
echo "[INFO] Port:      ${MCP_PORT}"
echo "------------------------------------------------------------"
echo "Starting CDT-KiCAD service on PC 171..."

exec node dist/index.js
