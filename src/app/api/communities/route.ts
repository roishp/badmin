import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { communities, communityMembers } from "@/db/schema";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { eq } from "drizzle-orm";

const createCommunitySchema = z.object({
  name: z.string().trim().min(3, "Nama komunitas minimal 3 karakter").max(80),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi singkat minimal 10 karakter")
    .max(400),
  city: z.string().trim().min(2, "Kota wajib diisi").max(60),
  defaultVenue: z.string().trim().max(120).optional(),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export async function GET() {
  const all = await db.query.communities.findMany({
    with: {
      members: true,
      sessions: true,
    },
  });

  return NextResponse.json({
    communities: all.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      city: c.city,
      defaultVenue: c.defaultVenue,
      memberCount: c.members.length,
      activeSessionCount: c.sessions.filter(
        (s) => s.status === "open" || s.status === "ongoing"
      ).length,
    })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isProfileComplete(user)) {
    return NextResponse.json(
      { error: "Lengkapi nama tampilan dan level bermain terlebih dahulu." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createCommunitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data komunitas tidak valid" },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.name) || "komunitas";
  const existingSlug = await db.query.communities.findFirst({
    where: eq(communities.slug, baseSlug),
  });
  const slug = existingSlug
    ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
    : baseSlug;

  const created = await db.transaction(async (tx) => {
    const [community] = await tx
      .insert(communities)
      .values({
        slug,
        name: parsed.data.name,
        description: parsed.data.description,
        city: parsed.data.city,
        defaultVenue: parsed.data.defaultVenue || null,
        createdById: user.id,
      })
      .returning();

    await tx.insert(communityMembers).values({
      communityId: community.id,
      userId: user.id,
      role: "admin",
    });

    return community;
  });

  return NextResponse.json({ community: created }, { status: 201 });
}
