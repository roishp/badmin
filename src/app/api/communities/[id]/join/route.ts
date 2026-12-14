import { NextResponse } from "next/server";
import { db } from "@/db";
import { communities, communityMembers } from "@/db/schema";
import { getCurrentUser, isProfileComplete } from "@/lib/auth-helpers";
import { and, eq } from "drizzle-orm";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: communityId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  if (!isProfileComplete(user)) {
    return NextResponse.json(
      {
        error:
          "Profil belum lengkap. Isi nama tampilan dan level bermain sebelum bergabung ke komunitas.",
      },
      { status: 403 }
    );
  }

  const community = await db.query.communities.findFirst({
    where: eq(communities.id, communityId),
  });
  if (!community) {
    return NextResponse.json({ error: "Komunitas tidak ditemukan." }, { status: 404 });
  }

  const existing = await db.query.communityMembers.findFirst({
    where: and(
      eq(communityMembers.communityId, communityId),
      eq(communityMembers.userId, user.id)
    ),
  });

  if (existing) {
    return NextResponse.json({ membership: existing });
  }

  const [membership] = await db
    .insert(communityMembers)
    .values({
      communityId,
      userId: user.id,
      role: "member",
    })
    .returning();

  return NextResponse.json({ membership }, { status: 201 });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: communityId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await db
    .delete(communityMembers)
    .where(
      and(
        eq(communityMembers.communityId, communityId),
        eq(communityMembers.userId, user.id)
      )
    );

  return NextResponse.json({ ok: true });
}
