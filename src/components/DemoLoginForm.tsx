"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

const DEMO_ACCOUNTS = [
  { email: "admin@senayansmash.id", label: "Coach Budi (Admin • Pro)" },
  { email: "rina@senayansmash.id", label: "Rina W (Admin Bandung • Intermediate)" },
  { email: "sari@senayansmash.id", label: "Sari (Member • Beginner)" },
  { email: "demo.player@badmin.id", label: "Pemain Demo (Member • Intermediate)" },
];

export function DemoLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await signIn("demo", {
      email,
      redirect: false,
    });

    setLoading(false);
    if (res?.error) {
      setError("Gagal masuk dengan akun demo.");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form
      onSubmit={handleDemoLogin}
      className="mt-6 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-left"
    >
      <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
        Mode Demo Lokal (Development)
      </p>
      <p className="mt-1 text-xs text-amber-700">
        Pilih akun uji coba di bawah untuk mencoba alur admin atau member tanpa kredensial Google OAuth.
      </p>
      <select
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-3 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
      >
        {DEMO_ACCOUNTS.map((acc) => (
          <option key={acc.email} value={acc.email}>
            {acc.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="mt-3 w-full rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50"
      >
        {loading ? "Memproses..." : "Masuk sebagai Akun Demo"}
      </button>
    </form>
  );
}
