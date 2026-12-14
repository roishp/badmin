import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { communities, mabarSessions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import {
  getCurrentUser,
  isCommunityAdmin,
  isProfileComplete,
} from "@/lib/auth-helpers";
import { SkillBadge } from "@/components/SkillBadge";
import { CommunityCardActions } from "@/components/CommunityCardActions";
import { CreateSessionForm } from "@/components/CreateSessionForm";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Shield,
  ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const complete = user ? isProfileComplete(user) : false;

  const community = await db.query.communities.findFirst({
    where: eq(communities.id, id),
    with: {
      members: {
        with: {
          user: true,
        },
      },
      sessions: {
        orderBy: [desc(mabarSessions.sessionDate)],
        with: {
          registrations: true,
        },
      },
    },
  });

  if (!community) {
    notFound();
  }

  const membership = user
    ? community.members.find((m) => m.userId === user.id)
    : null;
  const isAdmin = user
    ? await isCommunityAdmin(user.id, community.id, user.globalRole)
    : false;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Beranda</span>
      </Link>

      {/* Community Header */}
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <MapPin className="h-3.5 w-3.5" />
                {community.city}
              </span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                  <Shield className="h-3 w-3" />
                  Admin Komunitas
                </span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {community.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {community.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Users className="h-4 w-4 text-slate-400" />
                {community.members.length} Anggota
              </span>
              {community.defaultVenue && (
                <span>GOR Utama: {community.defaultVenue}</span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-3 sm:min-w-[260px]">
            {isAdmin && (
              <CreateSessionForm
                communityId={community.id}
                defaultVenue={community.defaultVenue}
              />
            )}
            <CommunityCardActions
              communityId={community.id}
              isLoggedIn={Boolean(user)}
              profileComplete={complete}
              isMember={Boolean(membership)}
              role={membership?.role ?? null}
            />
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Sessions List */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-900">
            Jadwal Sesi Mabar
          </h2>
          {community.sessions.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              Belum ada sesi mabar di komunitas ini.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {community.sessions.map((s) => {
                const checkedCount = s.registrations.filter(
                  (r) => r.checked
                ).length;
                return (
                  <Link
                    key={s.id}
                    href={`/sessions/${s.id}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          s.status === "ongoing"
                            ? "bg-amber-100 text-amber-800"
                            : s.status === "completed"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {s.status === "ongoing"
                          ? "Sedang Berlangsung"
                          : s.status === "completed"
                            ? "Selesai"
                            : "Pendaftaran Dibuka"}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {s.courtCount
                          ? `${s.courtCount} Lapangan`
                          : "Lapangan belum diatur"}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-slate-900">
                      {s.title}
                    </h3>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {s.sessionDate.toLocaleDateString("id-ID", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {s.location}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-800">
                          {s.registrations.length} / {s.maxPlayers} Terdaftar
                        </span>
                        <span className="text-emerald-700">
                          {checkedCount} Hadir (Checked)
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        Buka Sesi <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Members List */}
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Anggota Komunitas ({community.members.length})
          </h2>
          <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-xs">
            {community.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {m.user.displayName ?? m.user.name ?? m.user.email}
                  </p>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    {m.role === "admin" ? "Admin / Organizer" : "Member"}
                  </p>
                </div>
                <SkillBadge level={m.user.skillLevel} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
