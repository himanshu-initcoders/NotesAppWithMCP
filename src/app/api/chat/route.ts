import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { chatWithAI, type ChatMessage } from "@/lib/ai";
import {
  createNote,
  searchNotes,
  searchNotesByKeywords,
  getNotesByUser,
} from "@/lib/db/queries";
import type { Note } from "@/types";

const MAX_HISTORY_TURNS = 10;

type ChatIntent = "create_note" | "summarize_all" | "list_all" | "search";

// ─── System Prompts ───────────────────────────────────────────────────────────

const SEARCH_SYSTEM_PROMPT = `You are a helpful notes assistant. The user is searching or asking about specific notes.
Use ONLY the provided notes data to answer. Be concise and helpful.
If notes are listed in the context, describe what you found — do NOT say nothing was found.
Do NOT assume the user's message is a note title unless they clearly refer to one specific note by name.
Format your response in a friendly, readable way.`;

const SUMMARIZE_ALL_SYSTEM_PROMPT = `You are a helpful notes assistant. The user wants a summary of ALL their notes.
For EACH note listed below:
- Use the note title as a heading
- Write 2-3 sentences covering the key points and action items
Do NOT say you cannot find a matching note. If there are no notes, say so briefly.`;

const LIST_ALL_SYSTEM_PROMPT = `You are a helpful notes assistant. The user wants an overview of ALL their notes.
List each note with its title, a one-line description of the content, and when it was last updated.
Be concise and scannable.`;

const NOTE_EXTRACTION_PROMPT = `You are a note-creation assistant. Extract a structured note from the user's natural language message.
Return ONLY valid JSON (no markdown, no extra text) in this exact shape:
{"title": "...", "content": "...", "tags": ["...", "..."]}

Rules:
- "title": short, descriptive title (max 10 words). If the user states a title explicitly, use it exactly.
- "content": well-formatted note body using the information from the message. Use bullet points or short paragraphs as appropriate.
- "tags": 1–4 relevant lowercase tags derived from the content (e.g. ["work", "report", "deadline"]).`;

// ─── Stop words ───────────────────────────────────────────────────────────────

const SEARCH_STOP_WORDS = new Set([
  "the", "a", "an", "my", "your", "any", "all", "some",
  "find", "search", "look", "for", "notes", "note", "please",
  "about", "regarding", "related", "to", "on", "with", "from",
  "can", "you", "me", "i", "do", "does", "that", "this",
]);

// ─── Intent detection ─────────────────────────────────────────────────────────

function detectIntent(message: string): ChatIntent {
  const lower = message.toLowerCase();

  // Create intent — must check before search so "create a note about X" doesn't fall through to search
  if (
    /\b(create|add|make|write|save|new)\b.{0,20}\bnote\b/i.test(message) ||
    /\bnote\b.{0,20}\b(create|add|make|write|save)\b/i.test(message)
  ) {
    return "create_note";
  }

  const wantsSummarize = /\b(summari[sz]e|summary)\b/i.test(message);
  const wantsAll =
    /\b(all|every|each|entire|whole)\b/i.test(lower) ||
    /\b(my notes|available notes|notes i have)\b/i.test(lower);

  if (wantsSummarize && wantsAll) return "summarize_all";

  const wantsList = /\b(list|show|display|what are|overview of)\b/i.test(message);
  if (wantsList && wantsAll) return "list_all";

  return "search";
}

// ─── Note creation helpers ────────────────────────────────────────────────────

interface ParsedNote {
  title: string;
  content: string;
  tags: string[];
}

async function parseNoteFromMessage(message: string): Promise<ParsedNote> {
  const raw = await chatWithAI(NOTE_EXTRACTION_PROMPT, message);

  // Strip markdown code fences if the model wraps the JSON
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as Partial<ParsedNote>;
    return {
      title: (parsed.title ?? "Untitled Note").slice(0, 500),
      content: parsed.content ?? message,
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 10) : [],
    };
  } catch {
    // Fallback: use the whole message as content with a best-guess title
    const titleMatch = message.match(/title\s+(?:is\s+)?["']?([^,.!?]+)/i);
    return {
      title: titleMatch?.[1]?.trim().slice(0, 500) ?? "Untitled Note",
      content: message,
      tags: [],
    };
  }
}

// ─── Search helpers ───────────────────────────────────────────────────────────

function extractSearchQuery(message: string): string {
  const patterns = [
    /\b(?:find|search|look\s+for)\b(?:\s+(?:the|my|a|any))?\s+(?:\w+\s+)*(?:notes?\s+)(?:about|regarding|related\s+to|on|for)\s+(.+)/i,
    /\bnotes?\s+(?:about|regarding|related\s+to|on|for)\s+(.+)/i,
    /\b(?:about|regarding|related\s+to)\s+(.+)/i,
    /\b(?:find|search|look\s+for)\s+(.+)/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match?.[1]) {
      const topic = match[1].replace(/[?.!]+$/, "").trim();
      if (topic.length > 0) return topic;
    }
  }

  return message.replace(/[?.!]+$/, "").trim();
}

function extractSearchKeywords(query: string): string[] {
  return [
    ...new Set(
      query
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z0-9]/gi, "").toLowerCase())
        .filter((w) => w.length >= 2 && !SEARCH_STOP_WORDS.has(w))
    ),
  ];
}

async function runSearch(userId: string, query: string): Promise<Note[]> {
  const results = await searchNotes(userId, query);
  if (results.length > 0) return results;

  const keywords = extractSearchKeywords(query);
  if (keywords.length === 0) return results;

  return searchNotesByKeywords(userId, keywords);
}

// ─── Context builders ─────────────────────────────────────────────────────────

function formatNoteBlock(note: Note, maxContentLen = 2000): string {
  const content =
    note.content.length > maxContentLen
      ? `${note.content.slice(0, maxContentLen)}…`
      : note.content;
  const date = new Date(note.updatedAt).toLocaleDateString();
  const tags =
    note.tags && note.tags.length > 0 ? `\n   Tags: ${note.tags.join(", ")}` : "";
  const existingSummary = note.summary
    ? `\n   Saved summary: ${note.summary}`
    : "";
  return `"${note.title}" (updated ${date})${tags}${existingSummary}\n   ${content || "(empty)"}`;
}

function buildContext(intent: ChatIntent, notes: Note[], query: string): string {
  if (notes.length === 0) {
    return intent === "search"
      ? `No notes found matching "${query}".`
      : "The user has no notes yet.";
  }

  const header =
    intent === "summarize_all"
      ? `All ${notes.length} note(s) to summarize:\n\n`
      : intent === "list_all"
        ? `All ${notes.length} note(s):\n\n`
        : `Found ${notes.length} note(s) matching "${query}":\n\n`;

  return header + notes.map((n, i) => `${i + 1}. ${formatNoteBlock(n)}`).join("\n\n");
}

// ─── POST /api/chat ───────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { message, history: rawHistory } = await req.json();
  if (!message?.trim())
    return NextResponse.json({ error: "Message required" }, { status: 400 });

  const history: ChatMessage[] = Array.isArray(rawHistory)
    ? (rawHistory as ChatMessage[])
        .filter(
          (m) =>
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
        .slice(-MAX_HISTORY_TURNS * 2)
    : [];

  const intent = detectIntent(message);

  // ── Create note ──────────────────────────────────────────────────────────
  if (intent === "create_note") {
    const parsed = await parseNoteFromMessage(message);

    const note = await createNote({
      userId: session.user.id,
      title: parsed.title,
      content: parsed.content,
      tags: parsed.tags,
    });

    const confirmation = await chatWithAI(
      `You are a helpful notes assistant. The user asked to create a note and it was successfully saved.
Confirm to them what was saved in a warm, concise 2-3 sentence response. Mention the title and briefly describe the content.`,
      `The following note was just created:\n\nTitle: "${note.title}"\nContent:\n${note.content}\nTags: ${note.tags?.join(", ") || "none"}`,
      history
    );

    return NextResponse.json({
      response: confirmation,
      notes: [note],
      query: "create_note",
      created: true,
    });
  }

  // ── Search / list / summarize ─────────────────────────────────────────────
  const query = extractSearchQuery(message);

  let relevantNotes: Note[];
  if (intent === "summarize_all" || intent === "list_all") {
    relevantNotes = await getNotesByUser(session.user.id);
  } else {
    relevantNotes = await runSearch(session.user.id, query);
  }

  const systemPrompt =
    intent === "summarize_all"
      ? SUMMARIZE_ALL_SYSTEM_PROMPT
      : intent === "list_all"
        ? LIST_ALL_SYSTEM_PROMPT
        : SEARCH_SYSTEM_PROMPT;

  const notesContext = buildContext(intent, relevantNotes, query);

  const userPrompt =
    intent === "summarize_all"
      ? `User request: "${message}"\n\n${notesContext}\n\nSummarize every note listed above.`
      : intent === "list_all"
        ? `User request: "${message}"\n\n${notesContext}\n\nGive an overview of every note listed above.`
        : `User message: "${message}"\n\n${notesContext}\n\nRespond helpfully based on these results.`;

  const aiResponse = await chatWithAI(systemPrompt, userPrompt, history);

  return NextResponse.json({
    response: aiResponse,
    notes: relevantNotes,
    query: intent === "search" ? query : intent,
  });
}
