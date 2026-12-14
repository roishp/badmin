import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const isDemoLoginEnabled =
  process.env.NODE_ENV !== "production" &&
  process.env.ENABLE_DEMO_LOGIN === "true";

const providers = [
  Google({
    clientId: process.env.AUTH_GOOGLE_ID ?? "",
    clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
  }),
  ...(isDemoLoginEnabled
    ? [
        Credentials({
          id: "demo",
          name: "Demo Login (Lokal)",
          credentials: {
            email: { label: "Email", type: "email" },
          },
          async authorize(credentials) {
            const email =
              typeof credentials?.email === "string"
                ? credentials.email.trim().toLowerCase()
                : "";
            if (!email) return null;

            let user = await db.query.users.findFirst({
              where: eq(users.email, email),
            });

            if (!user) {
              const [created] = await db
                .insert(users)
                .values({
                  email,
                  name: email.split("@")[0],
                })
                .returning();
              user = created;
            }

            return {
              id: user.id,
              email: user.email,
              name: user.name,
              image: user.image,
            };
          },
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers,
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
