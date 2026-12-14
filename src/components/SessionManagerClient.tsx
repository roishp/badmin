"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SkillLevel } from "@/db/schema";
import { SkillBadge } from "./SkillBadge";
import {
  CheckSquare,
  Square,
  Play,
  PlusCircle,
  ArrowLeftRight,
  CheckCircle2,
  UserPlus,
  UserMinus,
  Lock,
  Clock,
  AlertCircle,
} from "lucide-react";

export interface SessionPlayerDTO {
  userId: string;
  displayName: string;
  skillLevel: SkillLevel | null;
  checked: boolean;
  matchesPlayed: number;
  isCurrentlyPlaying: boolean;
}

export interface MatchDTO {
  id: string;
  roundNumber: number;
  courtNumber: number;
  status: "ongoing" | "completed";
  scoreDiff: number;
  teamAScore: number | null;
  teamBScore: number | null;
  teamA: Array<{
    userId: string;
    displayName: string;
    skillLevel: SkillLevel | null;
    slot: number;
  }>;
  teamB: Array<{
    userId: string;
    displayName: string;
    skillLevel: SkillLevel | null;
    slot: number;
  }>;
}

export function SessionManagerClient({
  sessionId,
  sessionStatus,
  maxPlayers,
  initialCourtCount,
  isLoggedIn,
  profileComplete,
  isCommunityMember,
  isRegistered,
  isAdmin,
  players,
  matches,
  waitingList,
}: {
  sessionId: string;
  sessionStatus: "open" | "ongoing" | "completed" | "cancelled";
  maxPlayers: number;
  initialCourtCount: number | null;
  isLoggedIn: boolean;
  profileComplete: boolean;
  isCommunityMember: boolean;
  isRegistered: boolean;
  isAdmin: boolean;
  players: SessionPlayerDTO[];
  matches: MatchDTO[];
  waitingList: SessionPlayerDTO[];
}) {
  const router = useRouter();
  const [courtInput, setCourtInput] = useState<string>(
    initialCourtCount ? String(initialCourtCount) : ""
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Manual swap state
  const [swapMode, setSwapMode] = useState(false);
  const [swapFirstUserId, setSwapFirstUserId] = useState<string | null>(null);

  // Optional score inputs per match
  const [scores, setScores] = useState<
    Record<string, { a: string; b: string }>
  >({});

  const ongoingMatches = matches.filter((m) => m.status === "ongoing");
  const completedMatches = matches.filter((m) => m.status === "completed");
  const checkedCount = players.filter((p) => p.checked).length;

  async function runAction(
    key: string,
    url: string,
    options: RequestInit,
    successText?: string
  ) {
    setBusyAction(key);
    setFeedback(null);
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    setBusyAction(null);

    if (!res.ok) {
      setFeedback({
        type: "error",
        text: data.error ?? "Terjadi kesalahan saat memproses permintaan.",
      });
      return null;
    }

    if (successText || data.message) {
      setFeedback({
        type: "success",
        text: data.message ?? successText ?? "Berhasil diperbarui.",
      });
    }
    router.refresh();
    return data;
  }

  async function handleToggleRegister() {
    await runAction(
      "register",
      `/api/sessions/${sessionId}/register`,
      { method: isRegistered ? "DELETE" : "POST" },
      isRegistered
        ? "Berhasil keluar dari list mabar."
        : "Berhasil masuk ke list mabar!"
    );
  }

  async function handleToggleAttendance(userId: string, nextChecked: boolean) {
    await runAction(`att-${userId}`, `/api/sessions/${sessionId}/attendance`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, checked: nextChecked }),
    });
  }

  async function handleSaveCourts(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(courtInput);
    if (!Number.isInteger(num) || num < 1) {
      setFeedback({
        type: "error",
        text: "Jumlah lapangan wajib diisi minimal 1.",
      });
      return;
    }
    await runAction(
      "courts",
      `/api/sessions/${sessionId}/courts`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtCount: num, autoFillNewCourts: false }),
      },
      `Jumlah lapangan diatur menjadi ${num}.`
    );
  }

  async function handleAddDynamicCourt() {
    const nextCourts = (initialCourtCount ?? 0) + 1;
    setCourtInput(String(nextCourts));
    await runAction(
      "add-court",
      `/api/sessions/${sessionId}/courts`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtCount: nextCourts,
          autoFillNewCourts: true,
        }),
      },
      `Lapangan ${nextCourts} ditambahkan dan jadwal lapangan baru terisi!`
    );
  }

  async function handleGenerateMatchmaking() {
    await runAction(
      "matchmaking",
      `/api/sessions/${sessionId}/matchmaking`,
      { method: "POST" }
    );
  }

  async function handleCompleteMatch(matchId: string) {
    const s = scores[matchId];
    const body: Record<string, number> = {};
    if (s?.a !== undefined && s.a !== "") body.teamAScore = Number(s.a);
    if (s?.b !== undefined && s.b !== "") body.teamBScore = Number(s.b);

    await runAction(
      `complete-${matchId}`,
      `/api/matches/${matchId}/complete`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
      "Pertandingan ditandai selesai."
    );
  }

  async function handleSwapSelect(userId: string) {
    if (!swapMode || !isAdmin) return;
    if (!swapFirstUserId) {
      setSwapFirstUserId(userId);
      return;
    }
    if (swapFirstUserId === userId) {
      setSwapFirstUserId(null);
      return;
    }

    const res = await runAction(
      "swap",
      "/api/matches/swap",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          firstUserId: swapFirstUserId,
          secondUserId: userId,
        }),
      },
      "Posisi pemain berhasil ditukar!"
    );

    if (res) {
      setSwapFirstUserId(null);
      setSwapMode(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Feedback banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-medium ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Player Registration Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <span className="text-xs font-medium text-slate-500">
              Total Ngelist
            </span>
            <p className="font-bold text-slate-900">
              {players.length} / {maxPlayers} Pemain
            </p>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">
              Hadir (Checked)
            </span>
            <p className="font-bold text-emerald-700">{checkedCount} Pemain</p>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">
              Jumlah Lapangan
            </span>
            <p className="font-bold text-slate-900">
              {initialCourtCount ? `${initialCourtCount} Lapangan` : "Belum diatur"}
            </p>
          </div>
        </div>

        <div>
          {!isLoggedIn ? (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Lock className="h-4 w-4" />
              <span>Masuk untuk Ngelist</span>
            </Link>
          ) : !profileComplete ? (
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              <Lock className="h-4 w-4" />
              <span>Isi Level Bermain Dulu</span>
            </Link>
          ) : !isCommunityMember ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
              Gabung komunitas terlebih dahulu untuk ngelist
            </span>
          ) : (
            <button
              type="button"
              disabled={
                busyAction === "register" ||
                sessionStatus === "completed" ||
                sessionStatus === "cancelled"
              }
              onClick={handleToggleRegister}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-xs transition disabled:opacity-50 ${
                isRegistered
                  ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {isRegistered ? (
                <>
                  <UserMinus className="h-4 w-4" />
                  <span>
                    {busyAction === "register"
                      ? "Memproses..."
                      : "Keluar dari List"}
                  </span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>
                    {busyAction === "register"
                      ? "Mendaftar..."
                      : "Ngelist Mabar"}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Admin Controls Panel */}
      {isAdmin && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Panel Admin Sesi &amp; Matchmaking
              </h2>
              <p className="text-xs text-slate-600">
                Centang kehadiran pemain di lokasi, isi jumlah lapangan, lalu generate jadwal ganda seimbang.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSwapMode((v) => !v);
                  setSwapFirstUserId(null);
                }}
                disabled={ongoingMatches.length === 0}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-40 ${
                  swapMode
                    ? "border-amber-500 bg-amber-500 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>
                  {swapMode ? "Batalkan Mode Tukar" : "Tukar Pemain Manual"}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {/* Court count form */}
            <form
              onSubmit={handleSaveCourts}
              className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex-1 min-w-[140px]">
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah Lapangan (Wajib &ge; 1)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={courtInput}
                  onChange={(e) => setCourtInput(e.target.value)}
                  placeholder="Contoh: 2"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busyAction === "courts"}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {busyAction === "courts" ? "Menyimpan..." : "Simpan Lapangan"}
              </button>
              {initialCourtCount && initialCourtCount >= 1 && (
                <button
                  type="button"
                  onClick={handleAddDynamicCourt}
                  disabled={busyAction === "add-court"}
                  title="Tambah 1 lapangan mendadak dan langsung isi jadwal tanpa mengganggu pertandingan berjalan"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>+1 Lapangan &amp; Isi</span>
                </button>
              )}
            </form>

            {/* Generate Matchmaking CTA */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-600">
                {!initialCourtCount || initialCourtCount < 1 ? (
                  <span className="font-semibold text-rose-600">
                    Isi jumlah lapangan terlebih dahulu sebelum generate jadwal.
                  </span>
                ) : (
                  <span>
                    Siap menjadwalkan dari{" "}
                    <strong>{checkedCount} pemain hadir</strong> ke lapangan yang tersedia.
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleGenerateMatchmaking}
                disabled={
                  !initialCourtCount ||
                  initialCourtCount < 1 ||
                  busyAction === "matchmaking"
                }
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Play className="h-4 w-4" />
                <span>
                  {busyAction === "matchmaking"
                    ? "Menghitung Matchmaking..."
                    : "Generate Jadwal Ganda Seimbang"}
                </span>
              </button>
            </div>
          </div>

          {swapMode && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-900">
              {swapFirstUserId
                ? "Pilih pemain kedua (di lapangan yang sama, lapangan lain, atau dari Waiting List) untuk ditukar posisinya."
                : "Mode Tukar Aktif: Klik pemain pertama pada kartu pertandingan atau Waiting List."}
            </div>
          )}
        </section>
      )}

      {/* Active Courts Board */}
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Pertandingan Berlangsung ({ongoingMatches.length})
        </h2>

        {ongoingMatches.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Belum ada pertandingan yang sedang berlangsung. Admin dapat menandai kehadiran pemain dan menekan &ldquo;Generate Jadwal Ganda Seimbang&rdquo;.
          </div>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {ongoingMatches.map((match) => (
                <div
                  key={match.id}
                  className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm"
                >
                  {/* Court Header */}
                  <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-700 px-5 py-3 text-white">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">
                        Lapangan {match.courtNumber}
                      </span>
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium">
                        Ronde {match.roundNumber}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        match.scoreDiff === 0
                          ? "bg-emerald-100 text-emerald-900"
                          : match.scoreDiff === 1
                            ? "bg-sky-100 text-sky-900"
                            : "bg-amber-200 text-amber-950"
                      }`}
                    >
                      {match.scoreDiff === 0
                        ? "Seimbang"
                        : match.scoreDiff === 1
                          ? "Cukup Seimbang"
                          : "Penyesuaian"}
                    </span>
                  </div>

                  {/* Teams */}
                  <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                    {/* Team A */}
                    <div className="p-4">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span>Tim A</span>
                      </div>
                      <div className="mt-2.5 space-y-2">
                        {match.teamA.map((p) => {
                          const selected = swapFirstUserId === p.userId;
                          return (
                            <button
                              key={p.userId}
                              type="button"
                              disabled={!swapMode}
                              onClick={() => handleSwapSelect(p.userId)}
                              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                                selected
                                  ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                                  : swapMode
                                    ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50/40 cursor-pointer"
                                    : "border-slate-100 bg-slate-50 cursor-default"
                              }`}
                            >
                              <span className="truncate font-semibold text-slate-800">
                                {p.displayName}
                              </span>
                              <SkillBadge level={p.skillLevel} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Team B */}
                    <div className="p-4">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span>Tim B</span>
                      </div>
                      <div className="mt-2.5 space-y-2">
                        {match.teamB.map((p) => {
                          const selected = swapFirstUserId === p.userId;
                          return (
                            <button
                              key={p.userId}
                              type="button"
                              disabled={!swapMode}
                              onClick={() => handleSwapSelect(p.userId)}
                              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition ${
                                selected
                                  ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                                  : swapMode
                                    ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50/40 cursor-pointer"
                                    : "border-slate-100 bg-slate-50 cursor-default"
                              }`}
                            >
                              <span className="truncate font-semibold text-slate-800">
                                {p.displayName}
                              </span>
                              <SkillBadge level={p.skillLevel} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Admin Complete Action */}
                  {isAdmin && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
                      <div className="flex items-center gap-1.5 text-xs">
                        <input
                          type="number"
                          min={0}
                          max={99}
                          placeholder="Skor A"
                          value={scores[match.id]?.a ?? ""}
                          onChange={(e) =>
                            setScores((prev) => ({
                              ...prev,
                              [match.id]: {
                                a: e.target.value,
                                b: prev[match.id]?.b ?? "",
                              },
                            }))
                          }
                          className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-xs"
                        />
                        <span className="font-bold text-slate-400">-</span>
                        <input
                          type="number"
                          min={0}
                          max={99}
                          placeholder="Skor B"
                          value={scores[match.id]?.b ?? ""}
                          onChange={(e) =>
                            setScores((prev) => ({
                              ...prev,
                              [match.id]: {
                                a: prev[match.id]?.a ?? "",
                                b: e.target.value,
                              },
                            }))
                          }
                          className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-xs"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCompleteMatch(match.id)}
                        disabled={busyAction === `complete-${match.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Selesai</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </section>

      {/* Waiting List + Attendance Grid */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Waiting List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Waiting List / Cadangan ({waitingList.length})
              </h2>
              <p className="text-xs text-slate-500">
                Pemain hadir yang menunggu giliran court berikutnya (urut prioritas adil).
              </p>
            </div>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>

          {waitingList.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Tidak ada pemain di waiting list saat ini.
            </p>
          ) : (
            <div className="mt-4 space-y-2">
              {waitingList.map((p, idx) => {
                const selected = swapFirstUserId === p.userId;
                return (
                  <button
                    key={p.userId}
                    type="button"
                    disabled={!swapMode}
                    onClick={() => handleSwapSelect(p.userId)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                        : swapMode
                          ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50/40 cursor-pointer"
                          : "border-slate-100 bg-slate-50 cursor-default"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 font-mono text-xs font-bold text-amber-800">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {p.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Sudah main: {p.matchesPlayed}x
                        </p>
                      </div>
                    </div>
                    <SkillBadge level={p.skillLevel} />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Registered Players & Attendance Check-in */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Daftar Pemain &amp; Absensi ({players.length})
              </h2>
              <p className="text-xs text-slate-500">
                {isAdmin
                  ? "Centang pemain yang sudah tiba di GOR agar masuk dalam matchmaking."
                  : "Hanya pemain berstatus hadir (checked) yang diproses matchmaking."}
              </p>
            </div>
          </div>

          {players.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada pemain yang ngelist di sesi ini.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {players.map((p) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isAdmin ? (
                      <button
                        type="button"
                        disabled={busyAction === `att-${p.userId}`}
                        onClick={() =>
                          handleToggleAttendance(p.userId, !p.checked)
                        }
                        className="text-emerald-600 transition hover:scale-105 disabled:opacity-50"
                        title={
                          p.checked ? "Batalkan kehadiran" : "Tandai hadir"
                        }
                      >
                        {p.checked ? (
                          <CheckSquare className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-300" />
                        )}
                      </button>
                    ) : p.checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-300" />
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {p.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {p.isCurrentlyPlaying
                          ? "Sedang bertanding"
                          : p.checked
                            ? `Hadir • Main ${p.matchesPlayed}x`
                            : "Belum hadir"}
                      </p>
                    </div>
                  </div>

                  <SkillBadge level={p.skillLevel} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Completed Matches History */}
      {completedMatches.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Riwayat Pertandingan Selesai ({completedMatches.length})
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {completedMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-700">
                    Lap {m.courtNumber} (R{m.roundNumber})
                  </span>
                  <p className="mt-1 text-slate-600">
                    {m.teamA.map((p) => p.displayName).join(" & ")}{" "}
                    <span className="font-semibold text-slate-400">vs</span>{" "}
                    {m.teamB.map((p) => p.displayName).join(" & ")}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  {m.teamAScore !== null && m.teamBScore !== null ? (
                    <span className="rounded-lg bg-white px-2.5 py-1 font-mono font-bold text-slate-800 border border-slate-200">
                      {m.teamAScore} - {m.teamBScore}
                    </span>
                  ) : (
                    <span className="text-slate-400">Selesai</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
