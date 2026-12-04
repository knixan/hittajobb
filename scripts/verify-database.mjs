import "dotenv/config";

import pg from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new pg.Pool({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 10_000,
});

try {
  const { rows } = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = current_schema()
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `);

  const tableNames = rows.map(({ table_name: tableName }) => tableName);
  const expectedTables = [
    "Job",
    "JobMatch",
    "JobSource",
    "SearchProfile",
    "SearchProfileSource",
    "account",
    "ai_request",
    "gemini_credential",
    "session",
    "user",
    "verification",
  ];
  const missingTables = expectedTables.filter(
    (tableName) => !tableNames.includes(tableName),
  );

  console.log(`PostgreSQL connection: OK (${tableNames.length} tables)`);

  if (missingTables.length > 0) {
    console.log(`Application schema: pending (${missingTables.length} tables)`);
    process.exitCode = 1;
  } else {
    console.log("Application schema: OK");
  }
} finally {
  await pool.end();
}
