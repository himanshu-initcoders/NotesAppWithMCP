// MCP Client — calls our standalone MCP server
// The MCP server runs on http://localhost:3001 (or MCP_SERVER_URL)

const MCP_URL = process.env.MCP_SERVER_URL ?? "http://localhost:3001";
const MCP_KEY = process.env.MCP_API_KEY ?? "";

interface MCPRequest {
  tool: string;
  params: Record<string, unknown>;
  userId: string;
}

interface MCPResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

async function callMCP<T>(
  tool: string,
  params: Record<string, unknown>,
  userId: string
): Promise<MCPResponse<T>> {
  const body: MCPRequest = { tool, params, userId };

  const res = await fetch(`${MCP_URL}/invoke`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${MCP_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    return { success: false, error: err };
  }

  return res.json();
}

// ─── MCP Tool Wrappers ────────────────────────────────────────────────────────

export async function mcp_create_note(
  userId: string,
  title: string,
  content: string,
  tags?: string[]
) {
  return callMCP("create_note", { title, content, tags }, userId);
}

export async function mcp_search_notes(userId: string, query: string) {
  return callMCP("search_notes", { query }, userId);
}

export async function mcp_get_note(userId: string, noteId: string) {
  return callMCP("get_note", { noteId }, userId);
}

export async function mcp_delete_note(userId: string, noteId: string) {
  return callMCP("delete_note", { noteId }, userId);
}

export async function mcp_summarize_note(userId: string, noteId: string) {
  return callMCP("summarize_note", { noteId }, userId);
}
