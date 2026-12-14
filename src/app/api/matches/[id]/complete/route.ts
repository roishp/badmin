import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { matches } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";

const completeSchema = z.object({
  teamAScore: z.coerce.number().int().min(0).max(99).optional(),
  teamBScore: z.coerce.number().int().min(0).max(99).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const match = await db.query.matches.findFirst({
    where: eq(matches.id, matchId),
    with: {
      session: true,
    },
  });
  if (!match) {
    return NextResponse.json(
      { error: "Pertandingan tidak ditemukan." },
      { status: 404 }
    );
  }

  const admin = await isCommunityAdmin(
    user.id,
    match.session.communityId,
    user.globalRole
  );
  if (!admin) {
    return NextResponse.json(
      { error: "Hanya admin komunitas yang dapat menyelesaikan pertandingan." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Skor tidak valid." }, { status: 400 });
  }

  const [updated] = await db
    .update(matches)
    .set({
      status: "completed",
      teamAScore: parsed.data.teamAScore ?? null,
      teamBScore: parsed.data.teamBScore ?? null,
      completedAt: new Date(),
    })
    .where(eq(matches.id, matchId))
    .returning();

  return NextResponse.json({ match: updated });
}
