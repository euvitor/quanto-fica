import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { type Database, getDb } from "../db";
import * as schema from "../db/schema";

function resolveAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "BETTER_AUTH_SECRET é obrigatório em ambiente de produção.",
    );
  }
  return "quanto-fica-dev-fallback-secret-change-me";
}

function createAuth(db: Database) {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    secret: resolveAuthSecret(),
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  });
}

type BetterAuthInstance = ReturnType<typeof createAuth>;

let cachedAuth: BetterAuthInstance | null = null;

export function getAuth(): BetterAuthInstance | null {
  const db = getDb();
  if (!db) {
    return null;
  }
  if (!cachedAuth) {
    cachedAuth = createAuth(db);
  }
  return cachedAuth;
}
