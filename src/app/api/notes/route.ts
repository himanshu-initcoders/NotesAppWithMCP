import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createNote, getNotesByUser, searchNotes } from "@/lib/db/queries";
import { z } from "zod";

const createNoteSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().default(""),
  tags: z.array(z.string()).default([]),
  color: z.string().default("default"),
  isPinned: z.boolean().default(false),
});

// GET /api/notes?q=search+query
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");

  const notes = q
    ? await searchNotes(session.user.id, q)
    : await getNotesByUser(session.user.id);

  return NextResponse.json({ notes });
}

// POST /api/notes
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = createNoteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const note = await createNote({ ...parsed.data, userId: session.user.id });
  return NextResponse.json({ note }, { status: 201 });
}
