import { redirect } from "next/navigation";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { ProfileForm } from "@/components/ProfileForm";
import { AlertTriangle, UserCog } from "lucide-react";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const complete = isProfileComplete(user);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {!complete && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-semibold">Lengkapi Profil Wajib Anda</p>
            <p className="mt-0.5 text-amber-800">
              Anda harus mengisi nama tampilan dan level bermain sebelum dapat bergabung ke komunitas atau mendaftar sesi mabar.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <UserCog className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {complete ? "Profil Pemain" : "Pengaturan Profil Awal"}
            </h1>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="mt-6">
          <ProfileForm
            initialDisplayName={user.displayName ?? user.name ?? ""}
            initialSkillLevel={user.skillLevel}
            isOnboarding={!complete}
          />
        </div>
      </div>
    </div>
  );
}
