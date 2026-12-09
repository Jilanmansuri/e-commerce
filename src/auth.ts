import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models";
import { loginSchema } from "@/lib/validations";
import type { UserRole } from "@/types";

export const isGoogleAuthConfigured = Boolean(
  process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim()
);

const providers = [
  Credentials({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) {
        return null;
      }

      await connectToDatabase();
      const user = await User.findOne({
        email: parsed.data.email.toLowerCase(),
      })
        .select("+password")
        .lean();

      if (!user || !user.password) {
        return null;
      }

      const isValid = await bcrypt.compare(parsed.data.password, user.password);
      if (!isValid) {
        return null;
      }

      return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        image: user.image || undefined,
        role: (user.role as UserRole) ?? "USER",
      };
    },
  }),
  ...(isGoogleAuthConfigured
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID!.trim(),
          clientSecret: process.env.AUTH_GOOGLE_SECRET!.trim(),
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret:
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim(),
  providers,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        await connectToDatabase();
        const email = user.email.toLowerCase();
        let dbUser = await User.findOne({ email });
        if (!dbUser) {
          dbUser = await User.create({
            name: user.name || email.split("@")[0],
            email,
            image: user.image || "",
            role: "USER",
          });
        } else if (!dbUser.image && user.image) {
          dbUser.image = user.image;
          await dbUser.save();
        }
        user.id = String(dbUser._id);
        user.role = (dbUser.role as UserRole) ?? "USER";
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? token.sub ?? "");
        session.user.role = (token.role as UserRole) ?? "USER";
      }
      return session;
    },
  },
});
