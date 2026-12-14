import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;
      const email = user.email.toLowerCase();

      if (account?.provider === "google") {
        const existing = await db.query.users.findFirst({
          where: eq(users.email, email),
        });

        if (!existing) {
          await db.insert(users).values({
            email,
            name: user.name ?? null,
            image: user.image ?? null,
          });
        } else {
          await db
            .update(users)
            .set({
              name: user.name ?? existing.name,
              image: user.image ?? existing.image,
              updatedAt: new Date(),
            })
            .where(eq(users.id, existing.id));
        }
      }
      return true;
    },
    async jwt({ token }) {
      if (token.email) {
        const dbUser = await db.query.users.findFirst({
          where: eq(users.email, token.email.toLowerCase()),
        });
        if (dbUser) {
          token.userId = dbUser.id;
          token.displayName = dbUser.displayName;
          token.skillLevel = dbUser.skillLevel;
          token.globalRole = dbUser.globalRole;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = token.userId as string;
        session.user.displayName = (token.displayName as string | null) ?? null;
        session.user.skillLevel =
          (token.skillLevel as "Beginner" | "Intermediate" | "Pro" | null) ??
          null;
        session.user.globalRole =
          (token.globalRole as "user" | "superadmin") ?? "user";
      }
      return session;
    },
  },
});
