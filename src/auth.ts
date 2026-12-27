import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  events: {
    signOut: async (message) => {
      const token = "token" in message ? message.token : null;
      if (!token?.sub) return;
      const user = await prisma.user.findUnique({ where: { id: token.sub }, select: { name: true, email: true } });
      await prisma.activityLog.create({
        data: {
          eventType: "LOGOUT",
          description: `Wylogowanie użytkownika ${user?.email ?? token.sub}`,
          userId: token.sub,
          userName: user?.name ?? "Nieznany użytkownik",
        },
      });
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        if (!user?.active) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        await prisma.activityLog.create({
          data: {
            eventType: "LOGIN",
            description: `Pomyślne logowanie użytkownika ${user.email}`,
            userId: user.id,
            userName: user.name,
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          accessLevel: user.accessLevel,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessLevel = user.accessLevel;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role as UserRole;
        session.user.accessLevel = token.accessLevel as number;
      }
      return session;
    },
  },
});
