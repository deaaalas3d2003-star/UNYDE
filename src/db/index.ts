import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/lib/env";

declare global {
  var __unydeSql: ReturnType<typeof postgres> | undefined;
}

// Reuse one pool across hot reloads in development.
const client =
  globalThis.__unydeSql ?? postgres(env.DATABASE_URL, { max: 10, onnotice: () => {} });
if (process.env.NODE_ENV !== "production") globalThis.__unydeSql = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type DB = typeof db;
export { schema };
