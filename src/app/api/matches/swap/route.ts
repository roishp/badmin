import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  mabarSessions,
  matches,
  matchPlayers,
  sessionRegistrations,
  type SkillLevel,
} from "@/db/schema";
import { getCurrentUser, isCommunityAdmin } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";
import { computeMatchScoreDiff } from "@/lib/session-service";

const swapSchema = z.object({
  sessionId: z.string().uuid(),
  firstUserId: z.string().uuid(),
  secondUserId: z.string().uuid(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = swapSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data penukaran pemain tidak valid." },
      { status: 400 }
    );
  }

  const { sessionId, firstUserId, secondUserId } = parsed.data;
  if (firstUserId === secondUserId) {
    return NextResponse.json(
      { error: "Pilih dua pemain yang berbeda untuk ditukar." },
      { status: 400 }
    );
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
      { error: "Hanya admin komunitas yang dapat menukar posisi pemain." },
      { status: 403 }
    );
  }

  try {
    await db.transaction(async (tx) => {
      // Verify both players are checked-in in this session
      const regs = await tx.query.sessionRegistrations.findMany({
        where: and(
          eq(sessionRegistrations.sessionId, sessionId),
          eq(sessionRegistrations.checked, true)
        ),
      });
      const checkedSet = new Set(regs.map((r) => r.userId));
      if (!checkedSet.has(firstUserId) || !checkedSet.has(secondUserId)) {
        throw new Error("BOTH_PLAYERS_MUST_BE_CHECKED_IN");
      }

      const ongoingMatches = await tx.query.matches.findMany({
        where: and(
          eq(matches.sessionId, sessionId),
          eq(matches.status, "ongoing")
        ),
        with: {
          players: {
            with: { user: true },
          },
        },
      });

      const firstEntry = ongoingMatches
        .flatMap((m) => m.players)
        .find((p) => p.userId === firstUserId);
      const secondEntry = ongoingMatches
        .flatMap((m) => m.players)
        .find((p) => p.userId === secondUserId);

      if (!firstEntry && !secondEntry) {
        throw new Error("AT_LEAST_ONE_MUST_BE_IN_ONGOING_MATCH");
      }

      const affectedMatchIds = new Set<string>();

      if (firstEntry && secondEntry) {
        // Both are in ongoing matches (same match or different matches)
        // Temporarily avoid unique constraint collision by updating first to a placeholder?
        // Better: delete both and re-insert swapped!
        affectedMatchIds.add(firstEntry.matchId);
        affectedMatchIds.add(secondEntry.matchId);

        await tx
          .delete(matchPlayers)
          .where(eq(matchPlayers.id, firstEntry.id));
        await tx
          .delete(matchPlayers)
          .where(eq(matchPlayers.id, secondEntry.id));

        await tx.insert(matchPlayers).values([
          {
            matchId: firstEntry.matchId,
            userId: secondUserId,
            team: firstEntry.team,
            slot: firstEntry.slot,
          },
          {
            matchId: secondEntry.matchId,
            userId: firstUserId,
            team: secondEntry.team,
            slot: secondEntry.slot,
          },
        ]);
      } else {
        // One is in an ongoing match, the other is on the waiting list
        const activeEntry = (firstEntry ?? secondEntry)!;
        const waitingUserId = firstEntry ? secondUserId : firstUserId;
        affectedMatchIds.add(activeEntry.matchId);

        await tx
          .update(matchPlayers)
          .set({ userId: waitingUserId })
          .where(eq(matchPlayers.id, activeEntry.id));
      }

      // Recompute scoreDiff for all affected matches
      for (const mId of affectedMatchIds) {
        const updatedPlayers = await tx.query.matchPlayers.findMany({
          where: eq(matchPlayers.matchId, mId),
          with: { user: true },
        });
        const newDiff = computeMatchScoreDiff(
          updatedPlayers.map((p) => ({
            team: p.team,
            skillLevel: (p.user.skillLevel ?? "Beginner") as SkillLevel,
          }))
        );
        await tx
          .update(matches)
          .set({ scoreDiff: newDiff })
          .where(eq(matches.id, mId));
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menukar pemain";
    if (msg === "BOTH_PLAYERS_MUST_BE_CHECKED_IN") {
      return NextResponse.json(
        { error: "Kedua pemain harus berstatus hadir (checked) di sesi ini." },
        { status: 400 }
      );
    }
    if (msg === "AT_LEAST_ONE_MUST_BE_IN_ONGOING_MATCH") {
      return NextResponse.json(
        { error: "Minimal satu pemain harus berada di pertandingan yang sedang berjalan." },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
