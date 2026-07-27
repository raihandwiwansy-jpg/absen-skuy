import { AuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Admin Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error('Username dan password wajib diisi.')
        }

        const admin = await prisma.admin.findUnique({
          where: { username: credentials.username },
        })

        if (!admin) {
          throw new Error('Username atau password salah.')
        }

        const isValidPassword = await bcrypt.compare(
          credentials.password,
          admin.passwordHash
        )

        if (!isValidPassword) {
          throw new Error('Username atau password salah.')
        }

        return {
          id: admin.id,
          name: admin.username,
          username: admin.username,
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/admin/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.username = (user as any).username
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).username = token.username;
      }
      return session
    },
  },
  secret: process.env.NEXTAUTH_SECRET || 'marching-band-secret-key-12345',
}
