import { db, pool } from "./index";
import {
  users,
  communities,
  communityMembers,
  mabarSessions,
  sessionRegistrations,
} from "./schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database Badmin Mabar...");

  // 1. Seed Users (mix of Beginner, Intermediate, Pro, and Admins)
  const seedUsersData = [
    {
      email: "admin@senayansmash.id",
      name: "Budi Santoso",
      displayName: "Coach Budi",
      skillLevel: "Pro" as const,
      globalRole: "superadmin" as const,
    },
    {
      email: "rina@senayansmash.id",
      name: "Rina Wijaya",
      displayName: "Rina W",
      skillLevel: "Intermediate" as const,
      globalRole: "user" as const,
    },
    {
      email: "dimas@senayansmash.id",
      name: "Dimas Pratama",
      displayName: "Dimas P",
      skillLevel: "Pro" as const,
      globalRole: "user" as const,
    },
    {
      email: "sari@senayansmash.id",
      name: "Sari Indah",
      displayName: "Sari",
      skillLevel: "Beginner" as const,
      globalRole: "user" as const,
    },
    {
      email: "bagas@senayansmash.id",
      name: "Bagas Saputra",
      displayName: "Bagas",
      skillLevel: "Intermediate" as const,
      globalRole: "user" as const,
    },
    {
      email: "kevin@senayansmash.id",
      name: "Kevin Gunawan",
      displayName: "Kevin G",
      skillLevel: "Pro" as const,
      globalRole: "user" as const,
    },
    {
      email: "nadia@senayansmash.id",
      name: "Nadia Putri",
      displayName: "Nadia",
      skillLevel: "Beginner" as const,
      globalRole: "user" as const,
    },
    {
      email: "fikri@senayansmash.id",
      name: "Fikri Hakim",
      displayName: "Fikri H",
      skillLevel: "Intermediate" as const,
      globalRole: "user" as const,
    },
    {
      email: "reza@senayansmash.id",
      name: "Reza Mahendra",
      displayName: "Reza M",
      skillLevel: "Pro" as const,
      globalRole: "user" as const,
    },
    {
      email: "tania@senayansmash.id",
      name: "Tania Kusuma",
      displayName: "Tania",
      skillLevel: "Intermediate" as const,
      globalRole: "user" as const,
    },
    {
      email: "andi@senayansmash.id",
      name: "Andi Kurniawan",
      displayName: "Andi K",
      skillLevel: "Beginner" as const,
      globalRole: "user" as const,
    },
    {
      email: "maya@senayansmash.id",
      name: "Maya Lestari",
      displayName: "Maya",
      skillLevel: "Intermediate" as const,
      globalRole: "user" as const,
    },
    {
      email: "demo.player@badmin.id",
      name: "Pemain Demo",
      displayName: "Pemain Demo",
      skillLevel: "Intermediate" as const,
      globalRole: "user" as const,
    },
  ];

  const insertedUsers: Record<string, string> = {};

  for (const u of seedUsersData) {
    const existing = await db.query.users.findFirst({
      where: eq(users.email, u.email),
    });

    if (existing) {
      insertedUsers[u.email] = existing.id;
    } else {
      const [created] = await db
        .insert(users)
        .values({
          ...u,
          skillUpdatedAt: new Date(),
        })
        .returning({ id: users.id });
      insertedUsers[u.email] = created.id;
    }
  }

  const adminId = insertedUsers["admin@senayansmash.id"];
  const rinaId = insertedUsers["rina@senayansmash.id"];

  // 2. Seed Communities
  const seedCommunitiesData = [
    {
      slug: "senayan-smash-club",
      name: "Senayan Smash Club",
      description:
        "Komunitas mabar ganda rutin setiap Selasa & Kamis malam di Jakarta Pusat. Terbuka untuk semua level dari Beginner hingga Pro dengan sistem rotasi adil.",
      city: "Jakarta Pusat",
      defaultVenue: "GOR Asia Afrika Senayan",
      createdById: adminId,
    },
    {
      slug: "bandung-shuttle-crew",
      name: "Bandung Shuttle Crew",
      description:
        "Mabar santai tapi kompetitif di Bandung Utara. Fokus pada permainan ganda, variasi pasangan, dan fun sparring akhir pekan.",
      city: "Bandung",
      defaultVenue: "GOR C-Tra Arena Bandung",
      createdById: rinaId,
    },
    {
      slug: "bsd-net-masters",
      name: "BSD Net Masters",
      description:
        "Komunitas bulutangkis area Tangerang Selatan. 4 lapangan karpet standar BWF dengan matchmaking seimbang otomatis.",
      city: "Tangerang Selatan",
      defaultVenue: "GOR BSD City Sector 12",
      createdById: adminId,
    },
  ];

  const insertedCommunities: Record<string, string> = {};

  for (const c of seedCommunitiesData) {
    const existing = await db.query.communities.findFirst({
      where: eq(communities.slug, c.slug),
    });

    if (existing) {
      insertedCommunities[c.slug] = existing.id;
    } else {
      const [created] = await db
        .insert(communities)
        .values(c)
        .returning({ id: communities.id });
      insertedCommunities[c.slug] = created.id;
    }
  }

  const senayanId = insertedCommunities["senayan-smash-club"];
  const bandungId = insertedCommunities["bandung-shuttle-crew"];
  const bsdId = insertedCommunities["bsd-net-masters"];

  // 3. Seed Community Memberships
  const allEmails = Object.keys(insertedUsers);
  for (const email of allEmails) {
    const userId = insertedUsers[email];
    const role = email === "admin@senayansmash.id" ? "admin" : "member";

    await db
      .insert(communityMembers)
      .values({
        communityId: senayanId,
        userId,
        role,
      })
      .onConflictDoNothing();
  }

  // Rina is admin of Bandung Shuttle Crew
  await db
    .insert(communityMembers)
    .values([
      { communityId: bandungId, userId: rinaId, role: "admin" },
      { communityId: bandungId, userId: insertedUsers["bagas@senayansmash.id"], role: "member" },
      { communityId: bandungId, userId: insertedUsers["sari@senayansmash.id"], role: "member" },
      { communityId: bsdId, userId: adminId, role: "admin" },
      { communityId: bsdId, userId: insertedUsers["kevin@senayansmash.id"], role: "member" },
    ])
    .onConflictDoNothing();

  // 4. Seed Mabar Sessions
  const existingSessions = await db.query.mabarSessions.findMany();
  if (existingSessions.length === 0) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(19, 30, 0, 0);

    const nextFriday = new Date();
    nextFriday.setDate(nextFriday.getDate() + 3);
    nextFriday.setHours(20, 0, 0, 0);

    const [senayanSession] = await db
      .insert(mabarSessions)
      .values({
        communityId: senayanId,
        title: "Mabar Malam Rabu — Ganda Seimbang",
        sessionDate: tomorrow,
        location: "GOR Asia Afrika Senayan, Lapangan 1-3",
        maxPlayers: 20,
        notes: "Shuttlecock Yonex Aerosensa 30 disediakan. Harap hadir 15 menit sebelum mulai untuk absensi.",
        courtCount: 2,
        status: "open",
        createdById: adminId,
      })
      .returning();

    await db.insert(mabarSessions).values([
      {
        communityId: bandungId,
        title: "Weekend Fun Doubles Bandung",
        sessionDate: nextFriday,
        location: "GOR C-Tra Arena Bandung",
        maxPlayers: 16,
        notes: "Terbuka untuk Beginner sampai Pro. Sepatu non-marking wajib.",
        courtCount: null,
        status: "open",
        createdById: rinaId,
      },
      {
        communityId: bsdId,
        title: "BSD Friday Night Smash",
        sessionDate: nextFriday,
        location: "GOR BSD City Sector 12",
        maxPlayers: 24,
        notes: "Patungan lapangan Rp 45.000 / orang.",
        courtCount: 3,
        status: "open",
        createdById: adminId,
      },
    ]);

    // 5. Register 10 players to Senayan session (9 checked-in so 2 courts = 8 playing + 1 waiting list!)
    const registeredEmails = [
      "admin@senayansmash.id",
      "rina@senayansmash.id",
      "dimas@senayansmash.id",
      "sari@senayansmash.id",
      "bagas@senayansmash.id",
      "kevin@senayansmash.id",
      "nadia@senayansmash.id",
      "fikri@senayansmash.id",
      "tania@senayansmash.id",
      "andi@senayansmash.id",
    ];

    for (let i = 0; i < registeredEmails.length; i++) {
      const email = registeredEmails[i];
      const isChecked = i < 9; // 9 checked in, 1 not yet checked in
      await db
        .insert(sessionRegistrations)
        .values({
          sessionId: senayanSession.id,
          userId: insertedUsers[email],
          checked: isChecked,
          checkedAt: isChecked ? new Date() : null,
        })
        .onConflictDoNothing();
    }
  }

  console.log("Seed selesai!");
}

seed()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
