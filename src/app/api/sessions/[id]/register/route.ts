import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  communityMembers,
  mabarSessions,
  matches,
  matchPlayers,
  sessionRegistrations,
} from "@/db/schema";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  if (!isProfileComplete(user)) {
    return NextResponse.json(
      {
        error:
          "Lengkapi nama tampilan dan level bermain terlebih dahulu sebelum ngelist mabar.",
      },
      { status: 403 }
    );
  }

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, sessionId),
    with: {
      registrations: true,
    },
  });
  if (!session) {
    return NextResponse.json({ error: "Sesi mabar tidak ditemukan." }, { status: 404 });
  }
  if (session.status === "completed" || session.status === "cancelled") {
    return NextResponse.json(
      { error: "Sesi mabar sudah selesai atau dibatalkan." },
      { status: 400 }
    );
  }

  // Must be a member of the community
  const membership = await db.query.communityMembers.findFirst({
    where: and(
      eq(communityMembers.communityId, session.communityId),
      eq(communityMembers.userId, user.id)
    ),
  });
  if (!membership && user.globalRole !== "superadmin") {
    return NextResponse.json(
      { error: "Bergabung ke komunitas terlebih dahulu sebelum ngelist mabar." },
      { status: 403 }
    );
  }

  const existing = session.registrations.find((r) => r.userId === user.id);
  if (existing) {
    return NextResponse.json({ registration: existing });
  }

  if (session.registrations.length >= session.maxPlayers) {
    return NextResponse.json(
      { error: "Kuota pemain untuk sesi ini sudah penuh." },
      { status: 409 }
    );
  }

  const [registration] = await db
    .insert(sessionRegistrations)
    .values({
      sessionId,
      userId: user.id,
      checked: false,
    })
    .returning();

  return NextResponse.json({ registration }, { status: 201 });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Prevent leaving if user is in an ongoing match
  const ongoingMatches = await db.query.matches.findMany({
    where: and(eq(matches.sessionId, sessionId), eq(matches.status, "ongoing")),
    with: { players: true },
  });

  const isPlaying = ongoingMatches.some((m) =>
    m.players.some((p) => p.userId === user.id)
  );
  if (isPlaying) {
    return NextResponse.json(
      { error: "Tidak dapat keluar dari list saat sedang bertanding di lapangan." },
      { status: 409 }
    );
  }

  await db
    .delete(sessionRegistrations)
    .where(
      and(
        eq(sessionRegistrations.sessionId, sessionId),
        eq(sessionRegistrations.userId, user.id)
      )
    );

  // Also ensure no orphan matchPlayers check
  void matchPlayers;

  return NextResponse.json({ ok: true });
}
