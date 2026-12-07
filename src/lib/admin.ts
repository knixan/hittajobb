/** Rollen som ger tillgång till /admin. Samma namn som better-auths admin-plugin. */
export const ADMIN_ROLE = "admin";

/**
 * Sant om användarens roll innehåller admin. better-auth sparar flera roller
 * kommaseparerade, t.ex. "user,admin".
 *
 * Tolkar rollen exakt som better-auths behörighetskontroll: inga mellanslag
 * tas bort och stora bokstäver räknas. Annars kunde "Admin" öppna /admin
 * medan better-auth nekade varje åtgärd där.
 */
export function hasAdminRole(role: string | null | undefined) {
  if (!role) return false;
  return role.split(",").includes(ADMIN_ROLE);
}

/**
 * better-auths admin-routes över HTTP. Appen anropar admin-funktionerna bara
 * från server actions (auth.api.*), som inte går via routern, så alla
 * HTTP-ingångar stängs. Impersonering och lösenordsbyte åt andra går då inte
 * att nå alls.
 */
export const DISABLED_ADMIN_PATHS = [
  "/admin/set-role",
  "/admin/get-user",
  "/admin/create-user",
  "/admin/update-user",
  "/admin/list-users",
  "/admin/list-user-sessions",
  "/admin/unban-user",
  "/admin/ban-user",
  "/admin/impersonate-user",
  "/admin/stop-impersonating",
  "/admin/revoke-user-session",
  "/admin/revoke-user-sessions",
  "/admin/remove-user",
  "/admin/set-user-password",
  "/admin/has-permission",
];
