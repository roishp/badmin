import { describe, it, expect } from "vitest";
import {
  generateBalancedDoublesMatches,
  getSkillScore,
  type MatchmakingPlayer,
} from "../matchmaking";
import type { SkillLevel } from "@/db/schema";

function makePlayer(
  id: string,
  skillLevel: SkillLevel,
  overrides: Partial<MatchmakingPlayer> = {}
): MatchmakingPlayer {
  return {
    id,
    displayName: `Player ${id}`,
    skillLevel,
    checked: true,
    matchesPlayed: 0,
    lastPlayedRound: null,
    ...overrides,
  };
}

describe("Matchmaking Ganda Seimbang", () => {
  it("memetakan skor level dengan benar", () => {
    expect(getSkillScore("Beginner")).toBe(1);
    expect(getSkillScore("Intermediate")).toBe(2);
    expect(getSkillScore("Pro")).toBe(3);
  });

  it("hanya memproses pemain yang checked = true", () => {
    const players = [
      makePlayer("1", "Pro", { checked: true }),
      makePlayer("2", "Intermediate", { checked: true }),
      makePlayer("3", "Intermediate", { checked: true }),
      makePlayer("4", "Beginner", { checked: true }),
      makePlayer("5", "Pro", { checked: false }),
      makePlayer("6", "Pro", { checked: false }),
    ];

    const result = generateBalancedDoublesMatches(players, [1, 2]);
    expect(result.excludedUncheckedCount).toBe(2);
    expect(result.matches).toHaveLength(1);
    expect(result.waitingList).toHaveLength(0);
    const allIds = result.matches.flatMap((m) => [
      ...m.teamA.map((p) => p.id),
      ...m.teamB.map((p) => p.id),
    ]);
    expect(allIds).not.toContain("5");
    expect(allIds).not.toContain("6");
  });

  it("menghasilkan selisih 0 untuk Pro + Beginner vs Intermediate + Intermediate", () => {
    const players = [
      makePlayer("pro1", "Pro"),
      makePlayer("int1", "Intermediate"),
      makePlayer("int2", "Intermediate"),
      makePlayer("beg1", "Beginner"),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(1);
    const match = result.matches[0];
    expect(match.scoreDiff).toBe(0);
    expect(match.teamAScore).toBe(4);
    expect(match.teamBScore).toBe(4);
  });

  it("mengoptimalkan 2 lapangan (8 pemain) agar kedua lapangan seimbang (scoreDiff = 0)", () => {
    const players = [
      makePlayer("p1", "Pro"),
      makePlayer("p2", "Pro"),
      makePlayer("i1", "Intermediate"),
      makePlayer("i2", "Intermediate"),
      makePlayer("i3", "Intermediate"),
      makePlayer("i4", "Intermediate"),
      makePlayer("b1", "Beginner"),
      makePlayer("b2", "Beginner"),
    ];

    const result = generateBalancedDoublesMatches(players, [1, 2]);
    expect(result.matches).toHaveLength(2);
    expect(result.waitingList).toHaveLength(0);
    expect(result.matches[0].scoreDiff).toBe(0);
    expect(result.matches[1].scoreDiff).toBe(0);
  });

  it("menempatkan sisa pemain (tidak kelipatan 4) ke Waiting List", () => {
    const players = [
      makePlayer("1", "Pro"),
      makePlayer("2", "Pro"),
      makePlayer("3", "Intermediate"),
      makePlayer("4", "Intermediate"),
      makePlayer("5", "Beginner"),
      makePlayer("6", "Beginner"),
      makePlayer("7", "Intermediate"),
    ];

    const result = generateBalancedDoublesMatches(players, [1, 2]);
    expect(result.matches).toHaveLength(1);
    expect(result.waitingList).toHaveLength(3);
  });

  it("mengembalikan 0 pertandingan dan semua di waiting list jika pemain hadir < 4", () => {
    const players = [
      makePlayer("1", "Pro"),
      makePlayer("2", "Intermediate"),
      makePlayer("3", "Beginner"),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(0);
    expect(result.waitingList).toHaveLength(3);
  });

  it("memprioritaskan pemain dengan jumlah main paling sedikit & menunggu paling lama", () => {
    const players = [
      makePlayer("busy1", "Pro", { matchesPlayed: 2, lastPlayedRound: 2 }),
      makePlayer("busy2", "Intermediate", { matchesPlayed: 2, lastPlayedRound: 2 }),
      makePlayer("wait1", "Pro", { matchesPlayed: 1, lastPlayedRound: 1 }),
      makePlayer("wait2", "Beginner", { matchesPlayed: 1, lastPlayedRound: 1 }),
      makePlayer("fresh1", "Intermediate", { matchesPlayed: 0, lastPlayedRound: null }),
      makePlayer("fresh2", "Intermediate", { matchesPlayed: 0, lastPlayedRound: null }),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].scoreDiff).toBe(0);

    const playingIds = new Set([
      ...result.matches[0].teamA.map((p) => p.id),
      ...result.matches[0].teamB.map((p) => p.id),
    ]);

    expect(playingIds.has("fresh1")).toBe(true);
    expect(playingIds.has("fresh2")).toBe(true);
    expect(playingIds.has("wait1")).toBe(true);
    expect(playingIds.has("wait2")).toBe(true);
    expect(result.waitingList.map((p) => p.id)).toEqual(["busy1", "busy2"]);
  });

  it("menghindari pasangan yang sama berulang kali ketika keseimbangan skor sama", () => {
    const players = [
      makePlayer("a", "Intermediate", { partnerHistory: { b: 3 } }),
      makePlayer("b", "Intermediate", { partnerHistory: { a: 3 } }),
      makePlayer("c", "Intermediate"),
      makePlayer("d", "Intermediate"),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(1);
    const match = result.matches[0];
    const teamAIds = match.teamA.map((p) => p.id).sort();
    const teamBIds = match.teamB.map((p) => p.id).sort();
    expect(teamAIds).not.toEqual(["a", "b"]);
    expect(teamBIds).not.toEqual(["a", "b"]);
  });

  it("mendukung penambahan lapangan dinamis tanpa mengganggu pemain yang sedang bertanding", () => {
    const players = [
      makePlayer("1", "Pro", { isCurrentlyPlaying: true }),
      makePlayer("2", "Pro", { isCurrentlyPlaying: true }),
      makePlayer("3", "Intermediate", { isCurrentlyPlaying: true }),
      makePlayer("4", "Intermediate", { isCurrentlyPlaying: true }),
      makePlayer("5", "Pro", { isCurrentlyPlaying: false }),
      makePlayer("6", "Beginner", { isCurrentlyPlaying: false }),
      makePlayer("7", "Intermediate", { isCurrentlyPlaying: false }),
      makePlayer("8", "Intermediate", { isCurrentlyPlaying: false }),
      makePlayer("9", "Beginner", { isCurrentlyPlaying: false }),
    ];

    // Admin dynamically adds court 3
    const result = generateBalancedDoublesMatches(players, [3]);
    expect(result.excludedBusyCount).toBe(4);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].courtNumber).toBe(3);
    expect(result.matches[0].scoreDiff).toBe(0);
    expect(result.waitingList).toHaveLength(1);
    expect(result.waitingList[0].id).toBe("9");
  });

  it("menangani 4 lapangan (16+ pemain) dengan cepat dan seimbang", () => {
    const players: MatchmakingPlayer[] = Array.from({ length: 18 }, (_, i) => {
      const levels: SkillLevel[] = ["Beginner", "Intermediate", "Pro"];
      return makePlayer(`p${i + 1}`, levels[i % 3]);
    });

    const result = generateBalancedDoublesMatches(players, [1, 2, 3, 4]);
    expect(result.matches).toHaveLength(4);
    expect(result.waitingList).toHaveLength(2);
    for (const m of result.matches) {
      expect(m.scoreDiff).toBeLessThanOrEqual(1);
    }
  });
});
