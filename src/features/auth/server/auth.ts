import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { anonymous } from "better-auth/plugins";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { transferPendingAnonymousJournals } from "@/features/journal/server/journal-ownership-transfer-service";

import { readAuthEnvironment } from "./auth-env";

const authEnvironment = readAuthEnvironment();

export const authOptions = {
  baseURL: authEnvironment.betterAuthUrl,
  trustedOrigins: [
    "https://myserenity.vercel.app",
    "https://mindnest.me",
    "https://www.mindnest.me",
  ],
  secret: authEnvironment.betterAuthSecret,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    usePlural: true,
  }),
  emailAndPassword: {
    enabled: false,
  },
  rateLimit: {
    enabled: true,
    storage: "memory",
    customRules: {
      "/sign-in/anonymous": {
        window: 60,
        max: 5,
      },
    },
  },
  socialProviders: {
    google: {
      clientId: authEnvironment.googleClientId,
      clientSecret: authEnvironment.googleClientSecret,
      disableDefaultScope: true,
      scope: ["openid", "email", "profile"],
      includeGrantedScopes: false,
    },
  },
  plugins: [
    anonymous({
      disableDeleteAnonymousUser: true,
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        await transferPendingAnonymousJournals(
          anonymousUser.user.id,
          newUser.user.id,
        );
      },
    }),
  ],
  advanced: {
    database: {
      generateId: "uuid",
      validateSchema: true,
    },
  },
} satisfies BetterAuthOptions;

export const auth = betterAuth(authOptions);
