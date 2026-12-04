import "dotenv/config";

import pg from "pg";

const testDomain = "@example.test";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  const result = await pool.query(
    'DELETE FROM "user" WHERE email LIKE $1 RETURNING email',
    [`codex-e2e-%${testDomain}`],
  );

  console.log(`Removed ${result.rowCount} isolated end-to-end test user(s).`);
} finally {
  await pool.end();
}
