import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { anonymous } from "better-auth/plugins";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { transferAnonymousConversations } from "@/features/chat/server/conversation-ownership-transfer-service";
import { transferPendingAnonymousJournals } from "@/features/journal/server/journal-ownership-transfer-service";

import { readAuthEnvironment } from "./auth-env";

const authEnvironment = readAuthEnvironment();

export const authOptions = {
  baseURL: authEnvironment.betterAuthUrl,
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
        const anonymousUserId = anonymousUser.user.id;
        const registeredUserId = newUser.user.id;

        await transferPendingAnonymousJournals(
          anonymousUserId,
          registeredUserId,
        );
        await transferAnonymousConversations(anonymousUserId, registeredUserId);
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
