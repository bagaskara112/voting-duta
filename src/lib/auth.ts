import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";

const DEFAULT_ADMIN_EMAILS = ["tikusjalan54@gmail.com"];

function getConfiguredAdminEmails(): Set<string> | null {
  const raw = process.env.ADMIN_EMAILS;
  if (!raw || !raw.trim()) {
    return null;
  }
  const parsed = raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return parsed.length > 0 ? new Set(parsed) : null;
}

function resolveRole(email?: string | null, currentRole?: "ADMIN" | "VOTER"): "ADMIN" | "VOTER" {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return currentRole ?? "VOTER";

  const configuredAdmins = getConfiguredAdminEmails();
  if (configuredAdmins) {
    return configuredAdmins.has(normalized) ? "ADMIN" : "VOTER";
  }

  // Fallback jika ADMIN_EMAILS belum terbaca (server belum restart / belum diset di hosting):
  // pertahankan admin default dan admin yang sudah ada di database.
  if (DEFAULT_ADMIN_EMAILS.includes(normalized) || currentRole === "ADMIN") {
    return "ADMIN";
  }
  return "VOTER";
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    // ==========================================
    // Google Provider — untuk voter & admin
    // ==========================================
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
  },
  
  trustHost: true,

  pages: {
    signIn: "/login",
    error: "/login",
  },

  callbacks: {
    // ==========================================
    // signIn: Handle Google login — create/update user in DB
    // ==========================================
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        try {
          const rawEmail = profile?.email ?? user.email;
          if (!rawEmail) {
            return false;
          }

          const email = rawEmail.trim().toLowerCase();

          const existingUser = await prisma.user.findFirst({
            where: {
              email: { equals: email, mode: "insensitive" },
            },
          });

          const assignedRole = resolveRole(email, existingUser?.role);

          const dbUser = existingUser
            ? await prisma.user.update({
                where: { id: existingUser.id },
                data: {
                  name: profile?.name || user.name || "User",
                  image: (profile as { picture?: string })?.picture || user.image,
                  role: assignedRole,
                },
              })
            : await prisma.user.create({
                data: {
                  name: profile?.name || user.name || "User",
                  email,
                  googleId: account.providerAccountId,
                  image: (profile as { picture?: string })?.picture || user.image,
                  role: assignedRole,
                  hasVoted: false,
                },
              });

          // Log the login
          await prisma.voteLog.create({
            data: {
              userId: dbUser.id,
              action: "login",
              description: `${dbUser.name} telah masuk ke sistem.`,
            },
          });

          return true;
        } catch (error) {
          console.error("Error during Google sign in:", error);
          return false;
        }
      }

      // Admin login via credentials — always allow (already authorized)
      return true;
    },

    // ==========================================
    // jwt: Attach user data to JWT token
    // ==========================================
    async jwt({ token, user, account }) {
      if (user && account?.provider === "google") {
        const lookupEmail = (token.email || user.email)?.trim().toLowerCase();
        if (lookupEmail) {
          const dbUser = await prisma.user.findFirst({
            where: {
              email: { equals: lookupEmail, mode: "insensitive" },
            },
          });
          if (dbUser) {
            token.id = dbUser.id;
            token.email = dbUser.email;
            token.role = dbUser.role;
            token.hasVoted = dbUser.hasVoted;
          }
        }
      }

      // Sync role with ADMIN_EMAILS & refresh hasVoted on active requests
      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { id: true, email: true, role: true, hasVoted: true },
        });
        if (dbUser) {
          const expectedRole = resolveRole(dbUser.email, dbUser.role);
          if (dbUser.role !== expectedRole) {
            await prisma.user.update({
              where: { id: dbUser.id },
              data: { role: expectedRole },
            });
          }
          token.role = expectedRole;
          token.hasVoted = dbUser.hasVoted;
        }
      }

      return token;
    },

    // ==========================================
    // session: Expose user data to client
    // ==========================================
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.hasVoted = token.hasVoted;
      }
      return session;
    },
  },
});
