import { NextResponse } from "next/server";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";
import { generateMatchesForFreeCourts } from "@/lib/session-service";

export async function POST(
  _req: Request,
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
      { error: "Hanya admin komunitas yang dapat menjalankan matchmaking." },
      { status: 403 }
    );
  }

  if (!session.courtCount || session.courtCount < 1) {
    return NextResponse.json(
      {
        error:
          "Admin wajib mengisi jumlah lapangan (minimal 1) sebelum menghasilkan jadwal pertandingan.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await generateMatchesForFreeCourts(sessionId);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat jadwal";
    if (message === "COURT_COUNT_REQUIRED") {
      return NextResponse.json(
        {
          error:
            "Admin wajib mengisi jumlah lapangan (minimal 1) sebelum menghasilkan jadwal pertandingan.",
        },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
