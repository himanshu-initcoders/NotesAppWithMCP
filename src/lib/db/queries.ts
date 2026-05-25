import { createHash, randomBytes } from "crypto";
import { db } from "./index";
import { notes, apiKeys, type NewNote, type Note, type ApiKey } from "./schema";
import { eq, and, ilike, or, desc, sql } from "drizzle-orm";

// ─── Create ───────────────────────────────────────────────────────────────────
export async function createNote(data: NewNote): Promise<Note> {
  const [note] = await db.insert(notes).values(data).returning();
  return note;
}

// ─── Read ─────────────────────────────────────────────────────────────────────
export async function getNoteById(
  id: string,
  userId: string
): Promise<Note | null> {
  const [note] = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)));
  return note ?? null;
}

export async function getNotesByUser(userId: string): Promise<Note[]> {
  return db
    .select()
    .from(notes)
    .where(eq(notes.userId, userId))
    .orderBy(desc(notes.isPinned), desc(notes.updatedAt));
}

function noteTextMatch(term: string) {
  return or(
    ilike(notes.title, `%${term}%`),
    ilike(notes.content, `%${term}%`),
    sql`${notes.tags}::text ilike ${"%" + term + "%"}`
  );
}

export async function searchNotes(
  userId: string,
  query: string
): Promise<Note[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  return db
    .select()
    .from(notes)
    .where(and(eq(notes.userId, userId), noteTextMatch(trimmed)))
    .orderBy(desc(notes.updatedAt));
}

/** Match if ANY keyword appears in title, content, or tags */
export async function searchNotesByKeywords(
  userId: string,
  keywords: string[]
): Promise<Note[]> {
  const terms = keywords.map((k) => k.trim()).filter((k) => k.length >= 2);
  if (terms.length === 0) return [];

  return db
    .select()
    .from(notes)
    .where(and(eq(notes.userId, userId), or(...terms.map(noteTextMatch))))
    .orderBy(desc(notes.updatedAt));
}

// ─── Update ───────────────────────────────────────────────────────────────────
export async function updateNote(
  id: string,
  userId: string,
  data: Partial<Pick<Note, "title" | "content" | "tags" | "isPinned" | "color" | "summary">>
): Promise<Note | null> {
  const [updated] = await db
    .update(notes)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .returning();
  return updated ?? null;
}

// ─── Delete ───────────────────────────────────────────────────────────────────
export async function deleteNote(
  id: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)));
  return (result.count ?? 0) > 0;
}

// ─── API Keys ─────────────────────────────────────────────────────────────────

function hashKey(rawKey: string): string {
  return createHash("sha256").update(rawKey).digest("hex");
}

/** Generate a new API key, store its hash, return the raw key (shown once) */
export async function createApiKey(
  userId: string,
  name: string
): Promise<{ key: ApiKey; rawKey: string }> {
  const raw = "nk_" + randomBytes(32).toString("hex");
  const keyHash = hashKey(raw);
  const keyPrefix = raw.slice(0, 10) + "...";

  const [key] = await db
    .insert(apiKeys)
    .values({ userId, name, keyHash, keyPrefix })
    .returning();

  return { key, rawKey: raw };
}

export async function getApiKeysByUser(userId: string): Promise<ApiKey[]> {
  return db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
    .orderBy(desc(apiKeys.createdAt));
}

/** Look up a user by their raw API key — used by the MCP server */
export async function lookupApiKey(
  rawKey: string
): Promise<ApiKey | null> {
  const keyHash = hashKey(rawKey);
  const [key] = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, keyHash));
  return key ?? null;
}

export async function revokeApiKey(
  id: string,
  userId: string
): Promise<boolean> {
  const result = await db
    .delete(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.userId, userId)));
  return (result.count ?? 0) > 0;
}

/** Update last_used_at — called by MCP server on each authenticated request */
export async function touchApiKey(id: string): Promise<void> {
  await db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, id));
}

// ─── Stats ────────────────────────────────────────────────────────────────────
export async function getNoteStats(userId: string) {
  const [stats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      pinned: sql<number>`count(*) filter (where ${notes.isPinned})::int`,
      thisWeek: sql<number>`count(*) filter (where ${notes.createdAt} > now() - interval '7 days')::int`,
    })
    .from(notes)
    .where(eq(notes.userId, userId));
  return stats;
}
