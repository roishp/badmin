import { db } from "@/db";
import {
  mabarSessions,
  matches,
  matchPlayers,
  sessionRegistrations,
  type SkillLevel,
} from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import {
  generateBalancedDoublesMatches,
  getSkillScore,
  type MatchmakingPlayer,
} from "./matchmaking";

export async function generateMatchesForFreeCourts(
  sessionId: string,
  targetCourtCount?: number
) {
  return await db.transaction(async (tx) => {
    const session = await tx.query.mabarSessions.findFirst({
      where: eq(mabarSessions.id, sessionId),
    });

    if (!session) {
      throw new Error("SESSION_NOT_FOUND");
    }

    const effectiveCourts = targetCourtCount ?? session.courtCount;
    if (!effectiveCourts || effectiveCourts < 1) {
      throw new Error("COURT_COUNT_REQUIRED");
    }

    const registrations = await tx.query.sessionRegistrations.findMany({
      where: eq(sessionRegistrations.sessionId, sessionId),
      with: {
        user: true,
      },
      orderBy: [asc(sessionRegistrations.registeredAt)],
    });

    const existingMatches = await tx.query.matches.findMany({
      where: eq(matches.sessionId, sessionId),
      with: {
        players: {
          with: {
            user: true,
          },
        },
      },
      orderBy: [asc(matches.roundNumber), asc(matches.courtNumber)],
    });

    // Identify courts currently occupied by ongoing matches
    const occupiedCourts = new Set<number>();
    const currentlyPlayingUserIds = new Set<string>();
    let maxRound = 0;

    const matchesPlayedMap = new Map<string, number>();
    const lastPlayedRoundMap = new Map<string, number>();
    const partnerHistoryMap = new Map<string, Record<string, number>>();
    const opponentHistoryMap = new Map<string, Record<string, number>>();

    const bumpHistory = (
      map: Map<string, Record<string, number>>,
      a: string,
      b: string
    ) => {
      const rec = map.get(a) ?? {};
      rec[b] = (rec[b] ?? 0) + 1;
      map.set(a, rec);
    };

    for (const m of existingMatches) {
      if (m.roundNumber > maxRound) maxRound = m.roundNumber;
      if (m.status === "ongoing") {
        occupiedCourts.add(m.courtNumber);
      }

      const teamA = m.players.filter((p) => p.team === "A");
      const teamB = m.players.filter((p) => p.team === "B");

      for (const mp of m.players) {
        if (m.status === "ongoing") {
          currentlyPlayingUserIds.add(mp.userId);
        }
        matchesPlayedMap.set(mp.userId, (matchesPlayedMap.get(mp.userId) ?? 0) + 1);
        const prevRound = lastPlayedRoundMap.get(mp.userId) ?? 0;
        if (m.roundNumber > prevRound) {
          lastPlayedRoundMap.set(mp.userId, m.roundNumber);
        }
      }

      if (teamA.length === 2) {
        bumpHistory(partnerHistoryMap, teamA[0].userId, teamA[1].userId);
        bumpHistory(partnerHistoryMap, teamA[1].userId, teamA[0].userId);
      }
      if (teamB.length === 2) {
        bumpHistory(partnerHistoryMap, teamB[0].userId, teamB[1].userId);
        bumpHistory(partnerHistoryMap, teamB[1].userId, teamB[0].userId);
      }

      for (const a of teamA) {
        for (const b of teamB) {
          bumpHistory(opponentHistoryMap, a.userId, b.userId);
          bumpHistory(opponentHistoryMap, b.userId, a.userId);
        }
      }
    }

    const freeCourts: number[] = [];
    for (let c = 1; c <= effectiveCourts; c++) {
      if (!occupiedCourts.has(c)) {
        freeCourts.push(c);
      }
    }

    if (freeCourts.length === 0) {
      return {
        createdMatches: [],
        waitingList: [],
        message: "Semua lapangan saat ini sedang digunakan.",
      };
    }

    const matchmakingPlayers: MatchmakingPlayer[] = registrations
      .filter((r) => r.user.skillLevel !== null)
      .map((r) => ({
        id: r.user.id,
        displayName: r.user.displayName ?? r.user.name ?? r.user.email,
        skillLevel: r.user.skillLevel as SkillLevel,
        checked: r.checked,
        matchesPlayed: matchesPlayedMap.get(r.user.id) ?? 0,
        lastPlayedRound: lastPlayedRoundMap.get(r.user.id) ?? null,
        partnerHistory: partnerHistoryMap.get(r.user.id) ?? {},
        opponentHistory: opponentHistoryMap.get(r.user.id) ?? {},
        isCurrentlyPlaying: currentlyPlayingUserIds.has(r.user.id),
        checkedAtMs: r.checkedAt ? r.checkedAt.getTime() : r.registeredAt.getTime(),
      }));

    const result = generateBalancedDoublesMatches(matchmakingPlayers, freeCourts);

    if (result.matches.length === 0) {
      return {
        createdMatches: [],
        waitingList: result.waitingList,
        message:
          "Pemain hadir yang tersedia kurang dari 4 orang untuk membentuk pertandingan ganda.",
      };
    }

    // If all courts were free, start a new round; if adding to ongoing courts, use current maxRound (or 1)
    const nextRound =
      occupiedCourts.size === 0 ? maxRound + 1 : Math.max(1, maxRound);

    const createdMatches = [];

    for (const gm of result.matches) {
      const [insertedMatch] = await tx
        .insert(matches)
        .values({
          sessionId,
          roundNumber: nextRound,
          courtNumber: gm.courtNumber,
          status: "ongoing",
          scoreDiff: gm.scoreDiff,
        })
        .returning();

      await tx.insert(matchPlayers).values([
        { matchId: insertedMatch.id, userId: gm.teamA[0].id, team: "A", slot: 1 },
        { matchId: insertedMatch.id, userId: gm.teamA[1].id, team: "A", slot: 2 },
        { matchId: insertedMatch.id, userId: gm.teamB[0].id, team: "B", slot: 1 },
        { matchId: insertedMatch.id, userId: gm.teamB[1].id, team: "B", slot: 2 },
      ]);

      createdMatches.push(insertedMatch);
    }

    if (session.status === "open") {
      await tx
        .update(mabarSessions)
        .set({ status: "ongoing", updatedAt: new Date() })
        .where(eq(mabarSessions.id, sessionId));
    }

    return {
      createdMatches,
      waitingList: result.waitingList,
      message: `${createdMatches.length} pertandingan baru berhasil dijadwalkan.`,
    };
  });
}

export function computeMatchScoreDiff(
  players: Array<{ team: "A" | "B"; skillLevel: SkillLevel }>
): number {
  const sumA = players
    .filter((p) => p.team === "A")
    .reduce((acc, p) => acc + getSkillScore(p.skillLevel), 0);
  const sumB = players
    .filter((p) => p.team === "B")
    .reduce((acc, p) => acc + getSkillScore(p.skillLevel), 0);
  return Math.abs(sumA - sumB);
}
