import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { DemoLoginForm } from "@/components/DemoLoginForm";
import { Trophy, ShieldCheck } from "lucide-react";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(isProfileComplete(user) ? "/" : "/profile");
  }

  const isDemoEnabled =
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEMO_LOGIN === "true";

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <Trophy className="h-6 w-6" />
        </div>

        <h1 className="mt-5 text-center text-2xl font-bold tracking-tight text-slate-900">
          Masuk ke Badmin Mabar
        </h1>
        <p className="mt-2 text-center text-sm text-slate-600">
          Gabung komunitas bulutangkis, ngelist sesi mabar, dan dapatkan pasangan ganda yang seimbang otomatis.
        </p>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/profile" });
          }}
          className="mt-7"
        >
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Lanjutkan dengan Google</span>
          </button>
        </form>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>
            Setelah login pertama, Anda akan diminta mengisi <strong>Nama Tampilan</strong> dan <strong>Level Bermain</strong> sebelum dapat bergabung ke komunitas atau mabar.
          </p>
        </div>

        {isDemoEnabled && <DemoLoginForm />}
      </div>
    </div>
  );
}
