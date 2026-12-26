import { env } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { tanstackStartCookies } from 'better-auth/tanstack-start';
import { db } from '~/db';
import * as schema from '~/db/schema';
import { sendAuthEmail } from '~/lib/auth-email';
import { takeEmail } from '~/server/share';
import { verifyImportedPassword } from '~/lib/imported-password';

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL || undefined,
  secret: env.BETTER_AUTH_SECRET || undefined,
  advanced: {
    defaultCookieAttributes: {
      sameSite: 'none',
      secure: true,
      partitioned: true
    }
  },
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    password: { verify: verifyImportedPassword }
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      sendVerificationOnSignUp: true,
      disableSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        // People sign in with a password, so sign-in codes are never sent.
        if (type === 'sign-in') return;
        // The account or request is already saved. An email that can't go out
        // must not undo it, so this never throws; the page says what to do.
        try {
          if (!(await takeEmail(db))) {
            console.warn('[email] daily limit reached');
            return;
          }
          await sendAuthEmail({ email, otp, type: type === 'change-email' ? 'email-verification' : type });
        } catch (error) {
          console.warn('[email] not sent:', error instanceof Error ? error.message : 'unknown error');
        }
      }
    }),
    admin(),
    // Must be the last plugin so it can attach Set-Cookie to responses.
    tanstackStartCookies()
  ]
});
