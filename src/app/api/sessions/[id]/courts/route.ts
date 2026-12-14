import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";
import { generateMatchesForFreeCourts } from "@/lib/session-service";

const courtsSchema = z.object({
  courtCount: z.coerce
    .number()
    .int()
    .min(1, "Jumlah lapangan minimal 1")
    .max(20, "Maksimal 20 lapangan"),
  autoFillNewCourts: z.boolean().optional().default(false),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, sessionId),
  });
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }

  const admin = await isCommunityAdmin(
    user.id,
    session.communityId,
    user.globalRole
  );
  if (!admin) {
    return NextResponse.json(
      { error: "Hanya admin komunitas yang dapat mengatur jumlah lapangan." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = courtsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Jumlah lapangan tidak valid." },
      { status: 400 }
    );
  }

  const [updatedSession] = await db
    .update(mabarSessions)
    .set({
      courtCount: parsed.data.courtCount,
      updatedAt: new Date(),
    })
    .where(eq(mabarSessions.id, sessionId))
    .returning();

  let matchmakingResult = null;
  if (parsed.data.autoFillNewCourts) {
    matchmakingResult = await generateMatchesForFreeCourts(
      sessionId,
      parsed.data.courtCount
    );
  }

  return NextResponse.json({
    session: updatedSession,
    matchmaking: matchmakingResult,
  });
}
