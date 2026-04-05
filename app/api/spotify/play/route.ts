import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    return NextResponse.json(
      { error: "Not authenticated (no access token found)" },
      { status: 401 }
    );
  }

  let body: { track_uri?: string; position_ms?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { track_uri, position_ms } = body;
  if (!track_uri || typeof track_uri !== "string") {
    return NextResponse.json({ error: "track_uri is required" }, { status: 400 });
  }
  if (typeof position_ms !== "number" || !Number.isFinite(position_ms)) {
    return NextResponse.json({ error: "position_ms must be a finite number" }, { status: 400 });
  }

  const res = await fetch("https://api.spotify.com/v1/me/player/play", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      uris: [track_uri],
      position_ms: Math.max(0, Math.floor(position_ms)),
    }),
  });

  if (res.status === 204) {
    return NextResponse.json({ ok: true });
  }

  let detail: unknown;
  try {
    detail = await res.json();
  } catch {
    detail = await res.text();
  }

  return NextResponse.json(
    { error: "Spotify playback request failed", status: res.status, detail },
    { status: res.status >= 400 ? res.status : 502 }
  );
}
