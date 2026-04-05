'use client';

import React, { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from '../utils/supabase/client';

type NowPlaying = {
  spotify_user_id: string;
  display_name: string | null;
  track_name: string | null;
  artist_name: string | null;
  album_art_url: string | null;
  is_playing: boolean;
  track_uri: string | null;
  progress_ms: number | null;
  spotify_timestamp: number | null;
};

async function requestPlaybackSync(track_uri: string, position_ms: number) {
  const res = await fetch("/api/spotify/play", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ track_uri, position_ms }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("Listen Along / play failed:", err);
  }
}

const POLL_INTERVAL = 15000;

export default function MultiplayerDashboard() {
  const [users, setUsers] = useState<NowPlaying[]>([]);
  const [loading, setLoading] = useState(true);
  const [mySpotifyUserId, setMySpotifyUserId] = useState<string | null>(null);
  const [listeningAlongSpotifyUserId, setListeningAlongSpotifyUserId] = useState<
    string | null
  >(null);
  const lastSyncedHostTrackUriRef = useRef<string | null>(null);

  // Fetch all now playing statuses
  const fetchNowPlayingStatus = useCallback(async () => {
    const { data, error } = await supabase
      .from("now_playing")
      .select("*")
      .order("display_name", { ascending: true });

    if (!error) {
      setUsers(data ?? []);
    } else {
      console.error("Error fetching now_playing table:", error);
    }
  }, []);

  // Poll Spotify and upsert personal status
  useEffect(() => {
    let interval: NodeJS.Timeout;
    let isMounted = true;

    // Fetch and upsert my current status
    async function pollAndUpsert() {
      try {
        const res = await fetch("/api/spotify/now-playing", { cache: "no-store" });
        const json = await res.json();

        if (res.ok && json && json.spotify_user_id) {
          setMySpotifyUserId(json.spotify_user_id);
          // Upsert into Supabase now_playing table
          const { error } = await supabase
            .from("now_playing")
            .upsert(
              [{
                spotify_user_id: json.spotify_user_id,
                display_name: json.display_name,
                track_name: json.track_name,
                artist_name: json.artist_name,
                album_art_url: json.album_art_url,
                is_playing: json.is_playing,
                track_uri: json.track_uri ?? null,
                progress_ms: json.progress_ms ?? null,
                spotify_timestamp: json.spotify_timestamp ?? null,
              }],
              { onConflict: 'spotify_user_id' }
            )
            .select();

          if (error) {
            console.error("Supabase upsert error:", error);
          }
        }
      } catch (e) {
        console.error("pollAndUpsert error:", e);
      }
    }

    // Poll /api/spotify/now-playing every POLL_INTERVAL
    interval = setInterval(pollAndUpsert, POLL_INTERVAL);

    // Immediate fetch on mount
    pollAndUpsert();

    // Also initially fetch the table so we have data fast
    fetchNowPlayingStatus().then(() => { isMounted && setLoading(false); });

    return () => {
      clearInterval(interval);
      isMounted = false;
    };
  }, [fetchNowPlayingStatus]);

  // Supabase realtime subscription
  useEffect(() => {
    // Subscribe to real-time updates on now_playing table
    const channel = supabase
      .channel('public:now_playing')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'now_playing' },
        () => {
          // Whenever change, refetch
          fetchNowPlayingStatus();
        }
      )
      .subscribe();

    // Also fetch initially and on mount
    fetchNowPlayingStatus();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNowPlayingStatus]);

  useEffect(() => {
    if (!listeningAlongSpotifyUserId) {
      lastSyncedHostTrackUriRef.current = null;
      return;
    }

    const host = users.find(
      (u) => u.spotify_user_id === listeningAlongSpotifyUserId
    );
    if (
      !host?.track_uri ||
      host.progress_ms == null ||
      host.spotify_timestamp == null ||
      !host.is_playing
    ) {
      return;
    }

    if (host.track_uri === lastSyncedHostTrackUriRef.current) {
      return;
    }

    lastSyncedHostTrackUriRef.current = host.track_uri;
    const timeElapsed = Date.now() - host.spotify_timestamp;
    const exactPosition = host.progress_ms + timeElapsed;
    void requestPlaybackSync(host.track_uri, exactPosition);
  }, [users, listeningAlongSpotifyUserId]);

  const handleListenAlong = (user: NowPlaying) => {
    if (user.spotify_user_id === mySpotifyUserId) return;

    if (listeningAlongSpotifyUserId === user.spotify_user_id) {
      setListeningAlongSpotifyUserId(null);
      lastSyncedHostTrackUriRef.current = null;
      return;
    }

    lastSyncedHostTrackUriRef.current = null;
    setListeningAlongSpotifyUserId(user.spotify_user_id);
  };

  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-8 text-center text-white drop-shadow-lg">🎧 Live Listening Room</h1>
      <div
        className={`
          grid gap-6
          grid-cols-1
          sm:grid-cols-2
          md:grid-cols-3
          xl:grid-cols-4
          2xl:grid-cols-6
        `}
      >
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse bg-slate-700 h-48 rounded-2xl" />
          ))
        ) : users.length === 0 ? (
          <div
            className="col-span-3 text-slate-400 text-center italic"
            style={{ gridColumn: "1 / -1" }}
          >
            Waiting for active listeners...
          </div>
        ) : (
          users.map((user) => (
            <div
              key={user.spotify_user_id}
              className={`
                bg-slate-800 rounded-2xl shadow-xl
                flex flex-col items-center p-5
                transition-all duration-300 relative
                ${user.is_playing ? "ring-4 ring-green-500 shadow-green-500/40 animate-glow" : "opacity-60"}
              `}
              style={
                user.is_playing
                  ? {
                      boxShadow: "0 0 24px 8px #22d3ee, 0 0 120px #22d3ee40",
                      border: "1px solid #22d3ee60",
                      animation: "glow 1.5s infinite alternate"
                    }
                  : undefined
              }
            >
              <div className="relative">
                <img
                  src={user.album_art_url || "https://developer.spotify.com/assets/branding-guidelines/icon4@2x.png"}
                  alt={user.track_name || "No track"}
                  className="w-20 h-20 rounded shadow mb-2"
                />
                {user.is_playing && (
                  <span className="absolute top-1 right-1 bg-green-500 text-xs text-white px-2 py-0.5 rounded-full shadow">
                    Playing
                  </span>
                )}
              </div>
              <div className="font-semibold text-white text-lg truncate w-full text-center">
                {user.display_name || "Anonymous"}
              </div>
              <div className="text-slate-300 mt-1 text-center">
                {user.track_name ? (
                  <>
                    <span className="font-semibold">{user.track_name}</span>
                    {user.artist_name && (
                      <span className="block text-xs text-slate-400 mt-1 truncate">{user.artist_name}</span>
                    )}
                  </>
                ) : (
                  <span className="italic text-xs text-slate-500">Not listening.</span>
                )}
              </div>
              {mySpotifyUserId != null &&
                user.spotify_user_id !== mySpotifyUserId && (
                  <button
                    type="button"
                    disabled={
                      !user.track_uri ||
                      user.progress_ms == null ||
                      user.spotify_timestamp == null ||
                      !user.is_playing
                    }
                    onClick={() => handleListenAlong(user)}
                    className={`
                      mt-3 w-full text-sm font-medium py-2 px-3 rounded-lg transition-colors
                      ${
                        listeningAlongSpotifyUserId === user.spotify_user_id
                          ? "bg-violet-600 text-white hover:bg-violet-500"
                          : "bg-slate-700 text-slate-100 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed"
                      }
                    `}
                  >
                    {listeningAlongSpotifyUserId === user.spotify_user_id
                      ? "Stop listen along"
                      : "Listen along"}
                  </button>
                )}
            </div>
          ))
        )}
      </div>
      <style>{`
        @keyframes glow {
          from {
            box-shadow: 0 0 24px 8px #22d3ee, 0 0 120px #22d3ee40;
          }
          to {
            box-shadow: 0 0 48px 16px #22d3ee, 0 0 200px #22d3ee30;
          }
        }
        .animate-glow {
          animation: glow 1.6s ease-in-out infinite alternate;
        }
      `}</style>
    </div>
  );
}
