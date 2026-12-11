import { DrizzleAdapter } from "@auth/drizzle-adapter";
import type { Adapter } from "@auth/core/adapters";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { getDb } from "@/lib/db/client";
import {
  accounts,
  authenticators,
  sessions,
  users,
  verificationTokens,
} from "@/lib/db/schema";

const adapterMethods = [
  "createUser",
  "getUser",
  "getUserByEmail",
  "getUserByAccount",
  "updateUser",
  "deleteUser",
  "linkAccount",
  "unlinkAccount",
  "createSession",
  "getSessionAndUser",
  "updateSession",
  "deleteSession",
  "createVerificationToken",
  "useVerificationToken",
  "getAccount",
  "getAuthenticator",
  "createAuthenticator",
  "listAuthenticatorsByUserId",
  "updateAuthenticatorCounter",
] as const;

function createAdapter(): Adapter {
  return DrizzleAdapter(getDb(), {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
    authenticatorsTable: authenticators,
  });
}

let cachedAdapter: Adapter | undefined;

function loadAdapter(): Adapter {
  cachedAdapter ??= createAdapter();
  return cachedAdapter;
}

function lazyAdapter(): Adapter {
  const target: Record<string, (...args: unknown[]) => Promise<unknown>> = {};
  for (const name of adapterMethods) {
    target[name] = async (...args: unknown[]) => {
      const adapter = loadAdapter();
      const method = adapter[name] as
        | ((...args: unknown[]) => Promise<unknown>)
        | undefined;
      if (typeof method !== "function") {
        throw new Error("Auth adapter is not available");
      }
      return method.apply(adapter, args);
    };
  }
  return target as Adapter;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: lazyAdapter(),
  session: { strategy: "database" },
  providers: [Google({})],
  trustHost: true,
  callbacks: {
    session({ session, user }) {
      if (session.user) session.user.id = user.id;
      return session;
    },
  },
});
