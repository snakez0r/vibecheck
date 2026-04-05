import { NextResponse } from "next/server";
import { spotifyRedirectUriFromRequest } from "@/lib/spotifyRedirectUri";

export async function GET(request: Request) {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const redirectUri = spotifyRedirectUriFromRequest(request);

  if (!clientId) {
    return NextResponse.json(
      { error: "Missing Spotify client ID in environment." },
      { status: 500 }
    );
  }

  const scope = [
    "user-read-currently-playing",
    "user-read-playback-state",
    "user-modify-playback-state",
  ].join(" ");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope,
  });

  const spotifyAuthUrl = `https://accounts.spotify.com/authorize?${params.toString()}`;

  return NextResponse.redirect(spotifyAuthUrl);
}