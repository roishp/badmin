"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserPlus, Check, ArrowRight, Lock } from "lucide-react";

export function CommunityCardActions({
  communityId,
  isLoggedIn,
  profileComplete,
  isMember,
  role,
}: {
  communityId: string;
  isLoggedIn: boolean;
  profileComplete: boolean;
  isMember: boolean;
  role: "member" | "admin" | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoinToggle() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    if (!profileComplete) {
      router.push("/profile");
      return;
    }

    setLoading(true);
    setError(null);
    const res = await fetch(`/api/communities/${communityId}/join`, {
      method: isMember ? "DELETE" : "POST",
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Gagal memproses permintaan.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="mt-5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {!isLoggedIn ? (
          <Link
            href="/login"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Masuk untuk Gabung</span>
          </Link>
        ) : !profileComplete ? (
          <Link
            href="/profile"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Isi Level Bermain Dulu</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleJoinToggle}
            disabled={loading}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              isMember
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                : "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700"
            }`}
          >
            {isMember ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>
                  {loading
                    ? "Memproses..."
                    : role === "admin"
                      ? "Tergabung (Admin)"
                      : "Tergabung • Keluar?"}
                </span>
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" />
                <span>{loading ? "Bergabung..." : "Gabung Komunitas"}</span>
              </>
            )}
          </button>
        )}

        <Link
          href={`/communities/${communityId}`}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <span>Detail & Sesi</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
