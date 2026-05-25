import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createApiKey, getApiKeysByUser } from "@/lib/db/queries";
import { z } from "zod";

const createKeySchema = z.object({
  name: z.string().min(1).max(100).default("Default"),
});

// GET /api/mcp-keys — list all API keys for the signed-in user (hashes never returned)
export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const keys = await getApiKeysByUser(session.user.id);

  return NextResponse.json({
    keys: keys.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt,
    })),
  });
}

// POST /api/mcp-keys — generate a new API key; raw key is returned ONCE
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const parsed = createKeySchema.safeParse(body);
  const name = parsed.success ? parsed.data.name : "Default";

  const { key, rawKey } = await createApiKey(session.user.id, name);

  return NextResponse.json(
    {
      key: {
        id: key.id,
        name: key.name,
        keyPrefix: key.keyPrefix,
        createdAt: key.createdAt,
        lastUsedAt: key.lastUsedAt,
      },
      rawKey,
    },
    { status: 201 }
  );
}
