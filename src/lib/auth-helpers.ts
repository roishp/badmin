import { auth } from "@/auth";
import { db } from "@/db";
import { communityMembers, users } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  displayName: string | null;
  image: string | null;
  skillLevel: "Beginner" | "Intermediate" | "Pro" | null;
  skillUpdatedAt: Date | null;
  globalRole: "user" | "superadmin";
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.email) return null;

  const dbUser = await db.query.users.findFirst({
    where: eq(users.email, session.user.email.toLowerCase()),
  });

  return dbUser ?? null;
}

export function isProfileComplete(user: Pick<AuthenticatedUser, "displayName" | "skillLevel">): boolean {
  return Boolean(user.displayName && user.displayName.trim().length > 0 && user.skillLevel);
}

export async function isCommunityAdmin(
  userId: string,
  communityId: string,
  globalRole?: "user" | "superadmin"
): Promise<boolean> {
  if (globalRole === "superadmin") return true;

  const membership = await db.query.communityMembers.findFirst({
    where: and(
      eq(communityMembers.communityId, communityId),
      eq(communityMembers.userId, userId)
    ),
  });

  return membership?.role === "admin";
}
