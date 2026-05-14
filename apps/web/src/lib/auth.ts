import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma, type Role } from '@dongy/db/client';
import NextAuth, { type DefaultSession } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Email from 'next-auth/providers/nodemailer';

import { env } from './env';

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string;
      roles: ReadonlyArray<{ role: Role; clinicId?: string; supplierId?: string }>;
    };
  }
}

const e = env();

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: { strategy: 'database' },
  pages: {
    signIn: '/auth/sign-in',
  },
  providers: [
    Email({
      server: {
        host: e.EMAIL_SERVER_HOST,
        port: e.EMAIL_SERVER_PORT,
        auth:
          e.EMAIL_SERVER_USER && e.EMAIL_SERVER_PASSWORD
            ? { user: e.EMAIL_SERVER_USER, pass: e.EMAIL_SERVER_PASSWORD }
            : undefined,
      },
      from: e.EMAIL_FROM,
    }),

    Credentials({
      id: 'dev-otp',
      name: 'Dev OTP',
      credentials: { email: { type: 'email' }, otp: { type: 'text' } },
      authorize: async (credentials) => {
        if (e.NODE_ENV === 'production') return null;
        const email = String(credentials?.email ?? '');
        if (!email) return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    session: async ({ session, user }) => {
      const memberships = await prisma.membership.findMany({
        where: { userId: user.id },
        select: { role: true, clinicId: true, supplierId: true },
      });
      return {
        ...session,
        user: {
          ...session.user,
          id: user.id,
          roles: memberships.map((m) => ({
            role: m.role,
            ...(m.clinicId ? { clinicId: m.clinicId } : {}),
            ...(m.supplierId ? { supplierId: m.supplierId } : {}),
          })),
        },
      };
    },
  },
  events: {
    signIn: async ({ user }) => {
      if (user?.id) {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
      }
    },
  },
});
