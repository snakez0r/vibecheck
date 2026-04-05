/**
 * Spotify requires the same redirect_uri in /authorize and in the token exchange.
 * Derive it from the request so it always matches the URL the user actually hit
 * (avoids env typos, http vs https, localhost vs 127.0.0.1, etc.).
 */
export function spotifyRedirectUriFromRequest(request: Request): string {
  const url = new URL(request.url);
  return `${url.origin}/api/auth/callback/spotify`;
}
