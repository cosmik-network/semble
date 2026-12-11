/**
 * Absolute origin of the Semble API for server-side fetches.
 *
 * Server code must not read NEXT_PUBLIC_API_BASE_URL directly: in remote-API
 * dev mode it is set to '' so browser requests stay same-origin (proxied by
 * app/api/[...path]/route.ts), while server-side fetches still need the real
 * absolute origin.
 */
export function getApiBaseUrl(): string {
  return (
    process.env.API_SERVER_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://127.0.0.1:3000'
  ).replace(/\/$/, '');
}
