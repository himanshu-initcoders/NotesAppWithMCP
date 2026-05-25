import "dotenv/config";
import { createHash } from "node:crypto";
import express from "express";
import type { Request, Response } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  boolean,
} from "drizzle-orm/pg-core";
import { eq, and, ilike, or, sql, desc } from "drizzle-orm";
import { z } from "zod";

// ─── DB Schema (inline — mcp-server is a standalone package) ─────────────────
const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

const notes = pgTable("notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull().default(""),
  tags: text("tags").array().default([]),
  isPinned: boolean("is_pinned").default(false).notNull(),
  color: varchar("color", { length: 50 }).default("default"),
  summary: text("summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

const apiKeys = pgTable("api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull().default("Default"),
  keyHash: text("key_hash").notNull().unique(),
  keyPrefix: varchar("key_prefix", { length: 16 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastUsedAt: timestamp("last_used_at"),
});

// ─── DB Connection ────────────────────────────────────────────────────────────
const connection = postgres(process.env.DATABASE_URL!);
const db = drizzle(connection);

// ─── Auth helpers ─────────────────────────────────────────────────────────────
function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

async function authenticate(req: Request): Promise<string | null> {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;

  const raw = auth.slice(7).trim();
  if (!raw) return null;

  const keyHash = hashKey(raw);
  const [row] = await db
    .select({ id: apiKeys.id, userId: apiKeys.userId })
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, keyHash));

  if (!row) return null;

  // Update last_used_at without awaiting (fire-and-forget)
  db.update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, row.id))
    .catch(() => {});

  return row.userId;
}

// ─── AI summary helper ────────────────────────────────────────────────────────
async function generateSummary(content: string): Promise<string> {
  const provider = process.env.AI_PROVIDER ?? "gemini";

  if (provider === "openrouter") {
    const { default: OpenAI } = await import("openai");
    const client = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY!,
    });
    const res = await client.chat.completions.create({
      model: process.env.OPENROUTER_MODEL ?? "anthropic/claude-3.5-sonnet",
      messages: [
        { role: "system", content: "Summarize notes in 2-3 sentences." },
        { role: "user", content },
      ],
      max_tokens: 300,
    });
    return res.choices[0]?.message?.content ?? "Summary unavailable.";
  }

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  const result = await model.generateContent(
    `Summarize in 2-3 sentences:\n\n${content}`
  );
  return result.response.text();
}

// ─── Register MCP tools (per-request, userId closed over) ────────────────────
function registerTools(server: McpServer, userId: string) {
  // create_note
  server.tool(
    "create_note",
    "Create a new note in the user's account",
    {
      title: z.string().min(1).max(500).describe("Note title"),
      content: z.string().optional().default("").describe("Note body"),
      tags: z.array(z.string()).optional().default([]).describe("Tags for the note"),
    },
    async ({ title, content, tags }) => {
      const [note] = await db
        .insert(notes)
        .values({ userId, title, content: content ?? "", tags: tags ?? [] })
        .returning();

      return {
        content: [
          {
            type: "text",
            text: `Note created successfully!\n\nID: ${note.id}\nTitle: ${note.title}\nTags: ${note.tags?.join(", ") || "none"}`,
          },
        ],
      };
    }
  );

  // search_notes
  server.tool(
    "search_notes",
    "Search notes by keyword across title, content, and tags",
    {
      query: z.string().min(1).describe("Keyword to search for"),
    },
    async ({ query }) => {
      const results = await db
        .select()
        .from(notes)
        .where(
          and(
            eq(notes.userId, userId),
            or(
              ilike(notes.title, `%${query}%`),
              ilike(notes.content, `%${query}%`),
              sql`${notes.tags}::text ilike ${"%" + query + "%"}`
            )
          )
        )
        .orderBy(desc(notes.updatedAt));

      if (results.length === 0) {
        return {
          content: [{ type: "text", text: `No notes found matching "${query}".` }],
        };
      }

      const list = results
        .map(
          (n, i) =>
            `${i + 1}. [${n.id}] ${n.title}\n   Tags: ${n.tags?.join(", ") || "none"}\n   Updated: ${new Date(n.updatedAt).toLocaleDateString()}\n   ${n.content.slice(0, 150)}${n.content.length > 150 ? "…" : ""}`
        )
        .join("\n\n");

      return {
        content: [
          {
            type: "text",
            text: `Found ${results.length} note(s) matching "${query}":\n\n${list}`,
          },
        ],
      };
    }
  );

  // get_note
  server.tool(
    "get_note",
    "Fetch the full content of a note by its ID",
    {
      noteId: z.string().uuid().describe("UUID of the note"),
    },
    async ({ noteId }) => {
      const [note] = await db
        .select()
        .from(notes)
        .where(and(eq(notes.id, noteId), eq(notes.userId, userId)));

      if (!note) {
        return {
          content: [{ type: "text", text: `Note ${noteId} not found.` }],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text",
            text: `Title: ${note.title}\nID: ${note.id}\nTags: ${note.tags?.join(", ") || "none"}\nPinned: ${note.isPinned}\nCreated: ${new Date(note.createdAt).toLocaleDateString()}\nUpdated: ${new Date(note.updatedAt).toLocaleDateString()}\n\n${note.content}`,
          },
        ],
      };
    }
  );

  // delete_note
  server.tool(
    "delete_note",
    "Permanently delete a note by its ID",
    {
      noteId: z.string().uuid().describe("UUID of the note to delete"),
    },
    async ({ noteId }) => {
      const [deleted] = await db
        .delete(notes)
        .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
        .returning({ id: notes.id, title: notes.title });

      if (!deleted) {
        return {
          content: [{ type: "text", text: `Note ${noteId} not found or already deleted.` }],
          isError: true,
        };
      }

      return {
        content: [{ type: "text", text: `Deleted note "${deleted.title}" (${deleted.id}).` }],
      };
    }
  );

  // summarize_note
  server.tool(
    "summarize_note",
    "Generate an AI summary for a note and save it back",
    {
      noteId: z.string().uuid().describe("UUID of the note to summarize"),
    },
    async ({ noteId }) => {
      const [note] = await db
        .select()
        .from(notes)
        .where(and(eq(notes.id, noteId), eq(notes.userId, userId)));

      if (!note) {
        return {
          content: [{ type: "text", text: `Note ${noteId} not found.` }],
          isError: true,
        };
      }

      if (!note.content.trim()) {
        return {
          content: [{ type: "text", text: `Note "${note.title}" has no content to summarize.` }],
          isError: true,
        };
      }

      const summary = await generateSummary(
        `Title: ${note.title}\n\n${note.content}`
      );

      await db
        .update(notes)
        .set({ summary, updatedAt: new Date() })
        .where(eq(notes.id, noteId));

      return {
        content: [
          {
            type: "text",
            text: `Summary for "${note.title}":\n\n${summary}`,
          },
        ],
      };
    }
  );

  // list_notes
  server.tool(
    "list_notes",
    "List all notes for the user with title and last-updated date",
    {},
    async () => {
      const allNotes = await db
        .select({
          id: notes.id,
          title: notes.title,
          tags: notes.tags,
          isPinned: notes.isPinned,
          updatedAt: notes.updatedAt,
        })
        .from(notes)
        .where(eq(notes.userId, userId))
        .orderBy(desc(notes.isPinned), desc(notes.updatedAt));

      if (allNotes.length === 0) {
        return { content: [{ type: "text", text: "You have no notes yet." }] };
      }

      const list = allNotes
        .map(
          (n, i) =>
            `${i + 1}. [${n.id}] ${n.isPinned ? "📌 " : ""}${n.title}\n   Tags: ${n.tags?.join(", ") || "none"} · Updated: ${new Date(n.updatedAt).toLocaleDateString()}`
        )
        .join("\n");

      return {
        content: [{ type: "text", text: `Your notes (${allNotes.length}):\n\n${list}` }],
      };
    }
  );
}

// ─── Express App ──────────────────────────────────────────────────────────────
const app = express();
app.use(express.json());

// POST /mcp — main MCP endpoint (Streamable HTTP, stateless per-request)
app.post("/mcp", async (req: Request, res: Response) => {
  const userId = await authenticate(req);

  if (!userId) {
    res.status(401).json({
      jsonrpc: "2.0",
      error: { code: -32001, message: "Unauthorized: invalid or missing API key" },
      id: null,
    });
    return;
  }

  const server = new McpServer({
    name: "notes-app",
    version: "1.0.0",
  });

  registerTools(server, userId);

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless — one server per request
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("[MCP] Error handling request:", err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal error" },
        id: null,
      });
    }
  } finally {
    await transport.close().catch(() => {});
  }
});

// GET /mcp — required by the MCP spec for SSE upgrade / health from MCP clients
app.get("/mcp", async (req: Request, res: Response) => {
  const userId = await authenticate(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized: invalid or missing API key" });
    return;
  }

  const server = new McpServer({ name: "notes-app", version: "1.0.0" });
  registerTools(server, userId);

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (err) {
    console.error("[MCP] GET error:", err);
    if (!res.headersSent) res.status(500).end();
  } finally {
    await transport.close().catch(() => {});
  }
});

// DELETE /mcp — session teardown (stateless, always 200)
app.delete("/mcp", (_req: Request, res: Response) => {
  res.status(200).json({ message: "Session closed" });
});

// Health check (no auth required)
app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    server: "notes-app MCP",
    transport: "Streamable HTTP",
    tools: ["create_note", "search_notes", "get_note", "delete_note", "summarize_note", "list_notes"],
  });
});

const PORT = process.env.MCP_PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`MCP Server running on http://localhost:${PORT}`);
  console.log(`Endpoint: http://localhost:${PORT}/mcp`);
  console.log(`Health:   http://localhost:${PORT}/health`);
});
