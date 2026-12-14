import "next-auth";
import type { SkillLevel } from "@/db/schema";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      displayName: string | null;
      skillLevel: SkillLevel | null;
      globalRole: "user" | "superadmin";
    };
  }
}
