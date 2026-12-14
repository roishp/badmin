import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth-helpers";

const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Nama tampilan minimal 2 karakter")
    .max(50, "Nama tampilan maksimal 50 karakter"),
  skillLevel: z.enum(["Beginner", "Intermediate", "Pro"]),
});

const SKILL_COOLDOWN_DAYS = 7;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid" },
      { status: 400 }
    );
  }

  const { displayName, skillLevel } = parsed.data;
  const isChangingSkill =
    user.skillLevel !== null && user.skillLevel !== skillLevel;

  if (isChangingSkill && user.globalRole !== "superadmin" && user.skillUpdatedAt) {
    const msSinceUpdate = Date.now() - user.skillUpdatedAt.getTime();
    const daysSinceUpdate = msSinceUpdate / (1000 * 60 * 60 * 24);
    if (daysSinceUpdate < SKILL_COOLDOWN_DAYS) {
      const remainingDays = Math.ceil(SKILL_COOLDOWN_DAYS - daysSinceUpdate);
      return NextResponse.json(
        {
          error: `Level bermain baru saja diperbarui. Anda dapat mengubah level lagi dalam ${remainingDays} hari (atau hubungi admin komunitas).`,
        },
        { status: 429 }
      );
    }
  }

  const [updated] = await db
    .update(users)
    .set({
      displayName,
      skillLevel,
      skillUpdatedAt:
        user.skillLevel === null || isChangingSkill
          ? new Date()
          : user.skillUpdatedAt,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id))
    .returning();

  return NextResponse.json({ user: updated });
}
