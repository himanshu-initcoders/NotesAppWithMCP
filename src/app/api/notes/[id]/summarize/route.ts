import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getNoteById, updateNote } from "@/lib/db/queries";
import { summarizeNote } from "@/lib/ai";

// POST /api/notes/[id]/summarize
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const note = await getNoteById(params.id, session.user.id);
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!note.content.trim()) {
    return NextResponse.json(
      { error: "Note has no content to summarize" },
      { status: 400 }
    );
  }

  const summary = await summarizeNote(
    `Title: ${note.title}\n\n${note.content}`
  );

  // Save summary back to note
  const updated = await updateNote(params.id, session.user.id, { summary });

  return NextResponse.json({ summary, note: updated });
}
