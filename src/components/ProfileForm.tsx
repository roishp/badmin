"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SkillLevel } from "@/db/schema";
import { CheckCircle2, Info } from "lucide-react";

const SKILL_OPTIONS: Array<{
  value: SkillLevel;
  title: string;
  desc: string;
}> = [
  {
    value: "Beginner",
    title: "Beginner",
    desc: "Baru rutin bermain, fokus mengembalikan kok, servis dasar, dan rotasi ganda sederhana.",
  },
  {
    value: "Intermediate",
    title: "Intermediate",
    desc: "Sudah menguasai pukulan lob, drop shot, drive, dan paham rotasi bertahan/menyerang.",
  },
  {
    value: "Pro",
    title: "Pro",
    desc: "Tempo cepat, smash tajam, penempatan bola akurat, dan konsisten bermain kompetitif.",
  },
];

export function ProfileForm({
  initialDisplayName,
  initialSkillLevel,
  isOnboarding,
}: {
  initialDisplayName: string;
  initialSkillLevel: SkillLevel | null;
  isOnboarding: boolean;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    initialSkillLevel ?? "Intermediate"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, skillLevel }),
    });

    const data = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Gagal menyimpan profil.");
      return;
    }

    setSuccess("Profil berhasil disimpan!");
    router.refresh();
    if (isOnboarding) {
      router.push("/");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label
          htmlFor="displayName"
          className="block text-sm font-semibold text-slate-800"
        >
          Nama Tampilan / Panggilan
        </label>
        <p className="mt-0.5 text-xs text-slate-500">
          Nama ini akan tampil di daftar mabar dan papan jadwal lapangan.
        </p>
        <input
          id="displayName"
          type="text"
          required
          minLength={2}
          maxLength={50}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Contoh: Coach Budi atau Rina W"
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-800">
          Level Bermain (Wajib)
        </label>
        <p className="mt-0.5 text-xs text-slate-500">
          Digunakan oleh algoritma matchmaking untuk menyeimbangkan pasangan ganda.
        </p>

        <div className="mt-3 grid gap-3">
          {SKILL_OPTIONS.map((opt) => {
            const active = skillLevel === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSkillLevel(opt.value)}
                className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                  active
                    ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {opt.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {opt.desc}
                  </p>
                </div>
                <div
                  className={`mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300"
                  }`}
                >
                  {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p>
          <strong>Catatan Pembatasan:</strong> Demi menjaga keadilan matchmaking, perubahan level bermain secara mandiri dibatasi maksimal <strong>1 kali setiap 7 hari</strong> setelah profil awal tersimpan.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
      >
        {saving
          ? "Menyimpan..."
          : isOnboarding
            ? "Simpan Profil & Mulai Mabar"
            : "Perbarui Profil"}
      </button>
    </form>
  );
}
