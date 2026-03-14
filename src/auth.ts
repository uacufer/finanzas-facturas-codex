import NextAuth from "next-auth";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import EmailProvider from "next-auth/providers/email";
import nodemailer from "nodemailer";
import { db } from "@/db";
import { accounts, categories, sessions, users, verificationTokens } from "@/db/schema";
import { defaultCategories } from "@/lib/default-categories";

const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT ?? 587) === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASSWORD
          ? {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASSWORD,
            }
          : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true });

const emailServer = {
  host: process.env.SMTP_HOST || "localhost",
  port: Number(process.env.SMTP_PORT ?? 1025),
  auth:
    process.env.SMTP_USER && process.env.SMTP_PASSWORD
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        }
      : undefined,
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: "database" },
  providers: [
    EmailProvider({
      from: process.env.EMAIL_FROM,
      server: emailServer,
      async sendVerificationRequest({ identifier, url, provider }) {
        const { host } = new URL(url);
        await transport.sendMail({
          to: identifier,
          from: provider.from,
          subject: `Acceso a GastosOCR (${host})`,
          text: `Inicia sesión con este enlace: ${url}`,
          html: `<p>Inicia sesión con este enlace:</p><p><a href="${url}">${url}</a></p>`,
        });
        if (!process.env.SMTP_HOST) {
          console.info(`[Magic Link][${identifier}] ${url}`);
        }
      },
    }),
  ],
  pages: { signIn: "/login" },
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      const userId = user.id;

      await db.insert(categories).values(
        defaultCategories.map((category) => ({
          id: crypto.randomUUID(),
          ...category,
          userId,
          createdAt: new Date(),
          updatedAt: new Date(),
        })),
      );
    },
  },
});
