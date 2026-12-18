import { config } from "dotenv";
config({ path: process.env.ENV_FILE ?? ".env.local" });
import postgres from "postgres";

// Drops every object owned by the app role (tables, types, migration history).
// Extensions (vector, pg_trgm) are owned by the superuser and are kept.
async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to reset in production");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
  const [{ current_user }] = await sql`select current_user`;
  await sql.unsafe(`DROP OWNED BY "${current_user}" CASCADE`);
  await sql.end();
  console.log("✓ database reset");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
