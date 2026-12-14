import Link from "next/link";
import { signOut } from "@/auth";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { SkillBadge } from "./SkillBadge";
import { Trophy, User, LogOut, LogIn, AlertCircle } from "lucide-react";

export async function Navbar() {
  const user = await getCurrentUser();
  const complete = user ? isProfileComplete(user) : false;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-900 transition hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Trophy className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight">
                Badmin Mabar
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Doubles Matchmaker
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            <Link
              href="/"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Beranda & Komunitas
            </Link>
            {user && (
              <Link
                href="/profile"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                Profil Saya
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm transition hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                {!complete ? (
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                ) : (
                  <User className="h-4 w-4 text-slate-500" />
                )}
                <span className="max-w-[120px] truncate font-medium text-slate-800">
                  {user.displayName ?? user.name ?? user.email}
                </span>
                <span className="hidden sm:inline-flex">
                  <SkillBadge level={user.skillLevel} />
                </span>
              </Link>

              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button
                  type="submit"
                  title="Keluar"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk Google</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
