import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { mabarSessions, sessionRegistrations } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";

const attendanceSchema = z.object({
  userId: z.string().uuid(),
  checked: z.boolean(),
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
      { error: "Hanya admin komunitas yang dapat menandai kehadiran pemain." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = attendanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data absensi tidak valid." }, { status: 400 });
  }

  const [updated] = await db
    .update(sessionRegistrations)
    .set({
      checked: parsed.data.checked,
      checkedAt: parsed.data.checked ? new Date() : null,
    })
    .where(
      and(
        eq(sessionRegistrations.sessionId, sessionId),
        eq(sessionRegistrations.userId, parsed.data.userId)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Pemain belum terdaftar pada sesi ini." },
      { status: 404 }
    );
  }

  return NextResponse.json({ registration: updated });
}
