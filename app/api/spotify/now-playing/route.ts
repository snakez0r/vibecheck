import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

async function getUserProfile(accessToken: string) {
  const res = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) return null;
  const data = await res.json();
  return {
    spotify_user_id: data.id,
    display_name: data.display_name,
  };
}

async function getCurrentlyPlaying(accessToken: string) {
  const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (res.status === 204) {
    // Nothing playing or playback paused
    return {
      track_name: null,
      artist_name: null,
      album_art_url: null,
      is_playing: false,
      track_uri: null,
      progress_ms: null,
      spotify_timestamp: null,
    };
  }

  if (!res.ok) {
    return {
      track_name: null,
      artist_name: null,
      album_art_url: null,
      is_playing: false,
      track_uri: null,
      progress_ms: null,
      spotify_timestamp: null,
    };
  }

  const data = await res.json();
  if (!data || !data.item) {
    return {
      track_name: null,
      artist_name: null,
      album_art_url: null,
      is_playing: false,
      track_uri: null,
      progress_ms: null,
      spotify_timestamp: null,
    };
  }

  const track = data.item;
  const progress_ms =
    typeof data.progress_ms === "number" ? data.progress_ms : null;
  const spotify_timestamp =
    typeof data.timestamp === "number" ? data.timestamp : null;
  const track_uri = typeof track.uri === "string" ? track.uri : null;

  return {
    track_name: (track.name as string) ?? null,
    artist_name: (track.artists?.length ? track.artists.map((a: any) => a.name).join(", ") : null),
    album_art_url:
      track.album?.images?.[0]?.url ??
      "https://developer.spotify.com/assets/branding-guidelines/icon4@2x.png",
    is_playing: !!data.is_playing,
    track_uri,
    progress_ms,
    spotify_timestamp,
  };
}

export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;

  if (!accessToken) {
    return new Response(
      JSON.stringify({ error: "Not authenticated (no access token found)" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  const [user, track] = await Promise.all([
    getUserProfile(accessToken),
    getCurrentlyPlaying(accessToken),
  ]);

  if (!user) {
    return new Response(
      JSON.stringify({ error: "Could not fetch user info" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({
      spotify_user_id: user.spotify_user_id,
      display_name: user.display_name,
      track_name: track.track_name,
      artist_name: track.artist_name,
      album_art_url: track.album_art_url,
      is_playing: track.is_playing,
      track_uri: track.track_uri,
      progress_ms: track.progress_ms,
      spotify_timestamp: track.spotify_timestamp,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
}