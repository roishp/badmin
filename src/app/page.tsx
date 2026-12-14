import Link from "next/link";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { desc } from "drizzle-orm";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { CommunityCardActions } from "@/components/CommunityCardActions";
import { CreateCommunityButton } from "@/components/CreateCommunityButton";
import {
  Users,
  Calendar,
  MapPin,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  Clock,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-emerald-950 via-emerald-900 to-teal-950 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_#34d399,_transparent_55%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1 text-xs font-semibold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Platform Manajemen Mabar Ganda Bulutangkis</span>
            </div>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
              Atur Mabar Lebih Rapi,{" "}
              <span className="text-emerald-300">Main Ganda Lebih Seimbang.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/85">
              Kelola komunitas, daftar hadir di GOR, dan pembagian lapangan secara otomatis. Sistem kami memastikan setiap pertandingan ganda berlangsung seru, adil, dan bebas drama.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="inline-flex items-center gap-2.5 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-emerald-950 shadow-lg transition hover:bg-emerald-50"
              >
                <span>Masuk dengan Google</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#fitur"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <span>Pelajari Cara Kerja</span>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-emerald-200/80">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Khusus Pertandingan Ganda (2v2)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Rotasi Giliran Adil &amp; Waiting List
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Tambah Lapangan Dinamis
              </span>
            </div>
          </div>

          {/* Illustrative Mockup Card (Generic, no private data leaked) */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-white">
                    <Trophy className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold">Lapangan 1 • Ronde 1</span>
                </div>
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                  Seimbang
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-950/40 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Tim A
                  </p>
                  <div className="mt-2 space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                      <span className="font-medium">Pemain 1</span>
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                        Pro
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                      <span className="font-medium">Pemain 2</span>
                      <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                        Beginner
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-950/40 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    Tim B
                  </p>
                  <div className="mt-2 space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                      <span className="font-medium">Pemain 3</span>
                      <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                        Intermediate
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white/10 px-2.5 py-1.5">
                      <span className="font-medium">Pemain 4</span>
                      <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                        Intermediate
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-950/30 px-3.5 py-2.5 text-xs text-emerald-100/80">
                <span>Otomatis dari pemain berstatus hadir</span>
                <span className="font-semibold text-emerald-300">Siap Main</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Dirancang Khusus untuk Admin &amp; Pemain Mabar
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Semua kebutuhan komunitas bulutangkis dalam satu alur kerja yang cepat di HP maupun laptop.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Users className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Komunitas &amp; Ngelist Cepat
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Pemain cukup login dengan Google, atur level bermain (`Beginner`, `Intermediate`, atau `Pro`), lalu gabung komunitas dan daftar sesi mabar.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Absensi &amp; Lapangan Dinamis
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Admin menandai pemain yang sudah tiba di GOR. Ada tambahan lapangan mendadak? Tambah lapangan dan isi jadwalnya tanpa mengganggu pertandingan berjalan.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Matchmaking Ganda Seimbang
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Algoritma otomatis meminimalkan ketimpangan tim, menjaga keadilan giliran bermain, dan menyediakan tukar posisi manual jika diperlukan.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
          <h3 className="text-xl font-bold text-slate-900">
            Siap Bergabung ke Komunitas Mabar?
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
            Masuk dengan akun Google Anda untuk melihat daftar komunitas, jadwal mabar aktif, dan mulai bermain.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <span>Masuk Sekarang</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return <LandingPage />;
  }

  const complete = isProfileComplete(user);

  const allCommunities = await db.query.communities.findMany({
    with: {
      members: true,
      sessions: {
        orderBy: [desc(mabarSessions.sessionDate)],
      },
    },
  });

  const activeSessions = allCommunities
    .flatMap((c) =>
      c.sessions
        .filter((s) => s.status === "open" || s.status === "ongoing")
        .map((s) => ({ ...s, communityName: c.name }))
    )
    .sort((a, b) => a.sessionDate.getTime() - b.sessionDate.getTime())
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Incomplete profile gate banner */}
      {!complete && (
        <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Profil Anda belum lengkap
              </p>
              <p className="text-xs text-amber-800">
                Isi nama tampilan dan level bermain (Beginner / Intermediate / Pro) sebelum bergabung ke komunitas atau ngelist mabar.
              </p>
            </div>
          </div>
          <Link
            href="/profile"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            <span>Lengkapi Profil</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Dashboard Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 p-7 text-white shadow-lg sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-100 backdrop-blur-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Beranda Pemain • Matchmaking Ganda Seimbang</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Halo, {user.displayName ?? user.name ?? "Pemain"}!
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-emerald-100/90 sm:text-base">
            Pilih komunitas bulutangkis di bawah untuk melihat jadwal sesi mabar aktif atau buat komunitas baru Anda sendiri.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CreateCommunityButton profileComplete={complete} />
          </div>
        </div>
      </section>

      {/* Communities Grid */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Komunitas Tersedia
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Pilih komunitas di kota Anda untuk melihat jadwal mabar dan bergabung.
            </p>
          </div>
          <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-700">
            {allCommunities.length} Komunitas
          </span>
        </div>

        {allCommunities.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Belum ada komunitas terdaftar.
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {allCommunities.map((community) => {
              const membership = community.members.find(
                (m) => m.userId === user.id
              );
              const activeCount = community.sessions.filter(
                (s) => s.status === "open" || s.status === "ongoing"
              ).length;

              return (
                <article
                  key={community.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        <MapPin className="h-3 w-3 text-emerald-600" />
                        {community.city}
                      </span>
                      {activeCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <Calendar className="h-3 w-3" />
                          {activeCount} Sesi Aktif
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900">
                      <Link
                        href={`/communities/${community.id}`}
                        className="hover:text-emerald-700"
                      >
                        {community.name}
                      </Link>
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {community.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {community.members.length} Anggota
                      </span>
                      {community.defaultVenue && (
                        <span className="truncate">{community.defaultVenue}</span>
                      )}
                    </div>
                  </div>

                  <CommunityCardActions
                    communityId={community.id}
                    isLoggedIn={true}
                    profileComplete={complete}
                    isMember={Boolean(membership)}
                    role={membership?.role ?? null}
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Sessions Preview */}
      {activeSessions.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Jadwal Sesi Mabar Aktif
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Klik sesi untuk melihat daftar pemain, absensi, atau pembagian lapangan.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeSessions.map((s) => (
              <Link
                key={s.id}
                href={`/sessions/${s.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-700">
                    {s.communityName}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      s.status === "ongoing"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {s.status === "ongoing" ? "Berlangsung" : "Pendaftaran"}
                  </span>
                </div>
                <h3 className="mt-2 font-bold text-slate-900 group-hover:text-emerald-700">
                  {s.title}
                </h3>
                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {s.sessionDate.toLocaleDateString("id-ID", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{s.location}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
