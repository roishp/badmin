import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { communities, mabarSessions } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";

const createSessionSchema = z.object({
  title: z.string().trim().min(3, "Judul sesi minimal 3 karakter").max(100),
  sessionDate: z.string().min(1, "Tanggal & waktu sesi wajib diisi"),
  location: z.string().trim().min(3, "Lokasi GOR wajib diisi").max(150),
  maxPlayers: z.coerce.number().int().min(4).max(100).default(24),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: communityId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const community = await db.query.communities.findFirst({
    where: eq(communities.id, communityId),
  });
  if (!community) {
    return NextResponse.json({ error: "Komunitas tidak ditemukan." }, { status: 404 });
  }

  const admin = await isCommunityAdmin(user.id, communityId, user.globalRole);
  if (!admin) {
    return NextResponse.json(
      { error: "Hanya admin komunitas yang dapat membuat sesi mabar." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data sesi tidak valid" },
      { status: 400 }
    );
  }

  const parsedDate = new Date(parsed.data.sessionDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: "Format tanggal tidak valid." }, { status: 400 });
  }

  const [created] = await db
    .insert(mabarSessions)
    .values({
      communityId,
      title: parsed.data.title,
      sessionDate: parsedDate,
      location: parsed.data.location,
      maxPlayers: parsed.data.maxPlayers,
      notes: parsed.data.notes || null,
      status: "open",
      createdById: user.id,
    })
    .returning();

  return NextResponse.json({ session: created }, { status: 201 });
}
