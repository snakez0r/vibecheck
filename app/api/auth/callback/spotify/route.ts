import { NextResponse } from "next/server";
import { spotifyRedirectUriFromRequest } from "@/lib/spotifyRedirectUri";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const redirectUri = spotifyRedirectUriFromRequest(request);

  if (!code || !clientId || !clientSecret) {
    return NextResponse.json(
      { error: "Missing required parameters for Spotify authentication." },
      { status: 400 }
    );
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  // Prepare body as x-www-form-urlencoded
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Authorization": `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    const errorData = await tokenRes.json();
    return NextResponse.json(
      { error: "Failed to obtain Spotify access token.", details: errorData },
      { status: 500 }
    );
  }

  const tokenData = await tokenRes.json();
  const { access_token, refresh_token } = tokenData;

  if (!access_token || !refresh_token) {
    return NextResponse.json(
      { error: "Spotify did not return expected tokens." },
      { status: 500 }
    );
  }

  // Set cookies using the Response object (not cookies() from next/headers)
  const response = NextResponse.redirect(new URL("/dashboard", url));
  response.cookies.set("access_token", access_token, {
    httpOnly: true,
    secure: true,
    path: "/",
    sameSite: "lax",
    maxAge: 3600, // 1 hour
  });
  response.cookies.set("refresh_token", refresh_token, {
    httpOnly: true,
    secure: true,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  return response;
}