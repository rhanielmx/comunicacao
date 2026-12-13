import type { Role } from "@prisma/client";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { signInSchema } from "@/lib/schemas/auth";
import { authenticateUser } from "@/lib/services/credentials";

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        const parsed = signInSchema.safeParse(credentials);
        if (!parsed.success) return null;
        return authenticateUser(parsed.data);
      },
    }),
  ],
  callbacks: {
    jwt({ token, user, session, trigger }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.mustChangePassword = user.mustChangePassword;
      }
      // Após a troca de senha o JWT precisa refletir mustChangePassword=false,
      // senão o proxy prende a pessoa em /login?etapa=senha.
      if (trigger === "update" && session?.user) {
        const update = session.user as {
          mustChangePassword?: boolean;
          role?: Role;
          id?: string;
        };
        if (typeof update.mustChangePassword === "boolean") {
          token.mustChangePassword = update.mustChangePassword;
        }
        if (update.role) token.role = update.role;
        if (update.id) token.id = update.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === "string" ? token.id : "";
        session.user.role = (token.role as Role | undefined) ?? "VIEWER";
        session.user.mustChangePassword =
          typeof token.mustChangePassword === "boolean"
            ? token.mustChangePassword
            : false;
      }
      return session;
    },
  },
});
