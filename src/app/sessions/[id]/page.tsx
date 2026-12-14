import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  communityMembers,
  mabarSessions,
  matches,
  sessionRegistrations,
  type SkillLevel,
} from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";
import {
  getCurrentUser,
  isCommunityAdmin,
  isProfileComplete,
} from "@/lib/auth-helpers";
import { sortPlayersByFairness, type MatchmakingPlayer } from "@/lib/matchmaking";
import {
  SessionManagerClient,
  type MatchDTO,
  type SessionPlayerDTO,
} from "@/components/SessionManagerClient";
import { ArrowLeft, Calendar, MapPin, Shield } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const complete = user ? isProfileComplete(user) : false;

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, id),
    with: {
      community: true,
      registrations: {
        with: { user: true },
        orderBy: [asc(sessionRegistrations.registeredAt)],
      },
      matches: {
        with: {
          players: {
            with: { user: true },
          },
        },
        orderBy: [asc(matches.roundNumber), asc(matches.courtNumber)],
      },
    },
  });

  if (!session) {
    notFound();
  }

  const membership = user
    ? await db.query.communityMembers.findFirst({
        where: and(
          eq(communityMembers.communityId, session.communityId),
          eq(communityMembers.userId, user.id)
        ),
      })
    : null;

  const isAdmin = user
    ? await isCommunityAdmin(user.id, session.communityId, user.globalRole)
    : false;

  // Compute per-player stats
  const matchesPlayedMap = new Map<string, number>();
  const lastPlayedRoundMap = new Map<string, number>();
  const currentlyPlayingSet = new Set<string>();

  for (const m of session.matches) {
    for (const mp of m.players) {
      matchesPlayedMap.set(
        mp.userId,
        (matchesPlayedMap.get(mp.userId) ?? 0) + 1
      );
      const prev = lastPlayedRoundMap.get(mp.userId) ?? 0;
      if (m.roundNumber > prev) lastPlayedRoundMap.set(mp.userId, m.roundNumber);
      if (m.status === "ongoing") currentlyPlayingSet.add(mp.userId);
    }
  }

  const playersDTO: SessionPlayerDTO[] = session.registrations.map((r) => ({
    userId: r.userId,
    displayName: r.user.displayName ?? r.user.name ?? r.user.email,
    skillLevel: r.user.skillLevel,
    checked: r.checked,
    matchesPlayed: matchesPlayedMap.get(r.userId) ?? 0,
    isCurrentlyPlaying: currentlyPlayingSet.has(r.userId),
  }));

  // Waiting list = checked-in, not currently playing, sorted by fairness
  const checkedAvailable: MatchmakingPlayer[] = session.registrations
    .filter(
      (r) =>
        r.checked &&
        r.user.skillLevel !== null &&
        !currentlyPlayingSet.has(r.userId)
    )
    .map((r) => ({
      id: r.userId,
      displayName: r.user.displayName ?? r.user.name ?? r.user.email,
      skillLevel: r.user.skillLevel as SkillLevel,
      checked: true,
      matchesPlayed: matchesPlayedMap.get(r.userId) ?? 0,
      lastPlayedRound: lastPlayedRoundMap.get(r.userId) ?? null,
      checkedAtMs: r.checkedAt
        ? r.checkedAt.getTime()
        : r.registeredAt.getTime(),
    }));

  const sortedWaiting = sortPlayersByFairness(checkedAvailable).map((wp) => ({
    userId: wp.id,
    displayName: wp.displayName,
    skillLevel: wp.skillLevel,
    checked: true,
    matchesPlayed: wp.matchesPlayed,
    isCurrentlyPlaying: false,
  }));

  const matchesDTO: MatchDTO[] = session.matches.map((m) => ({
    id: m.id,
    roundNumber: m.roundNumber,
    courtNumber: m.courtNumber,
    status: m.status,
    scoreDiff: m.scoreDiff,
    teamAScore: m.teamAScore,
    teamBScore: m.teamBScore,
    teamA: m.players
      .filter((p) => p.team === "A")
      .sort((a, b) => a.slot - b.slot)
      .map((p) => ({
        userId: p.userId,
        displayName: p.user.displayName ?? p.user.name ?? p.user.email,
        skillLevel: p.user.skillLevel,
        slot: p.slot,
      })),
    teamB: m.players
      .filter((p) => p.team === "B")
      .sort((a, b) => a.slot - b.slot)
      .map((p) => ({
        userId: p.userId,
        displayName: p.user.displayName ?? p.user.name ?? p.user.email,
        skillLevel: p.user.skillLevel,
        slot: p.slot,
      })),
  }));

  const isRegistered = user
    ? session.registrations.some((r) => r.userId === user.id)
    : false;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href={`/communities/${session.communityId}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke {session.community.name}</span>
      </Link>

      {/* Session Header */}
      <div className="mt-4 mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {session.community.name}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
              session.status === "ongoing"
                ? "bg-amber-100 text-amber-800"
                : session.status === "completed"
                  ? "bg-slate-100 text-slate-600"
                  : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {session.status === "ongoing"
              ? "Sedang Berlangsung"
              : session.status === "completed"
                ? "Selesai"
                : "Pendaftaran Dibuka"}
          </span>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              <Shield className="h-3 w-3" />
              Admin Sesi
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {session.title}
        </h1>

        <div className="mt-3 flex flex-wrap gap-5 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            {session.sessionDate.toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-400" />
            {session.location}
          </span>
        </div>

        {session.notes && (
          <p className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
            <strong>Catatan:</strong> {session.notes}
          </p>
        )}
      </div>

      <SessionManagerClient
        sessionId={session.id}
        sessionStatus={session.status}
        maxPlayers={session.maxPlayers}
        initialCourtCount={session.courtCount}
        isLoggedIn={Boolean(user)}
        profileComplete={complete}
        isCommunityMember={Boolean(membership) || user?.globalRole === "superadmin"}
        isRegistered={isRegistered}
        isAdmin={isAdmin}
        players={playersDTO}
        matches={matchesDTO}
        waitingList={sortedWaiting}
      />
    </div>
  );
}
