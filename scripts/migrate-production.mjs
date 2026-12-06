// Körs av "npm run vercel-build" före next build. Migrerar databasen bara vid
// produktionsbygget på Vercel, så att förhandsversioner (preview) aldrig
// ändrar produktionsdatabasen.
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** Sant bara när Vercel bygger produktionsmiljön. */
export function shouldMigrate(env) {
  return env.VERCEL_ENV === "production";
}

function main() {
  if (!shouldMigrate(process.env)) {
    console.log(
      `Hoppar över prisma migrate deploy (VERCEL_ENV=${process.env.VERCEL_ENV ?? "saknas"}).`,
    );
    return;
  }

  console.log("Kör prisma migrate deploy för produktion.");
  const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  // Ett misslyckat migreringssteg stoppar bygget, så att ny kod aldrig går
  // ut mot ett gammalt schema.
  process.exit(result.status ?? 1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main();
}
