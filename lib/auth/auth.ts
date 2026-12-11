import { connectDB } from "@/lib/db/connect";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { loginSchema } from "@/schemas/auth.schema";
import {
  checkRateLimit,
  getClientIp,
  resetRateLimit,
} from "@/lib/security/rate-limit";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_PER_IP = 20;
const LOGIN_MAX_PER_EMAIL = 8;

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    CredentialsProvider({
      name: "Admin Credentials",

      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials, req) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        // Best-effort brute-force brake (per server instance).
        // Add a Vercel Firewall rate-limit rule for a hard limit.
        const ip = getClientIp(
          (req?.headers ?? {}) as Record<string, unknown>
        );
        const emailKey = `login:email:${email.toLowerCase()}`;

        const ipLimit = checkRateLimit(
          `login:ip:${ip}`,
          LOGIN_MAX_PER_IP,
          LOGIN_WINDOW_MS
        );
        const emailLimit = checkRateLimit(
          emailKey,
          LOGIN_MAX_PER_EMAIL,
          LOGIN_WINDOW_MS
        );

        if (ipLimit.limited || emailLimit.limited) {
          return null;
        }

        await connectDB();

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
          return null;
        }

        if (user.role !== "admin") {
          return null;
        }

        const passwordMatches = await bcrypt.compare(
          password,
          user.password
        );

        if (!passwordMatches) {
          return null;
        }

        resetRateLimit(emailKey);

        return {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
      }

      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};