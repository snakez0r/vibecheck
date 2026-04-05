import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Home() {
  const cookieStore = await cookies();
  const access_token = cookieStore.get("access_token")?.value;

  // If the user is already authenticated, redirect to dashboard
  if (access_token) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black font-sans transition-all duration-300">
      <main className="flex flex-col items-center justify-center w-full p-6 gap-10">
        {/* Logo replaced with emoji fallback because logo was broken */}
        <div className="flex flex-col items-center gap-4">
          <span className="text-5xl drop-shadow-[0_0_32px_#1db95470]" role="img" aria-label="Vibe Check logo">
            🎵
          </span>
          <h1 className="text-5xl font-extrabold tracking-tight bg-gradient-to-br from-green-400 via-[#1DB954] to-emerald-600 text-transparent bg-clip-text drop-shadow-[0_0_20px_#1DB95480]">
            Vibe Check
          </h1>
          <p className="text-zinc-300 max-w-xl text-center text-xl font-medium opacity-90">
            Stay in the groove. Discover your listening vibes powered by Spotify.
          </p>
        </div>
        <div className="mt-8">
          <a
            href="/api/auth/login?callbackUrl=/dashboard"
            className="inline-flex items-center justify-center px-8 py-4 rounded-full shadow-lg bg-[#1DB954] text-black text-xl font-bold transition transform hover:scale-105 hover:shadow-[0_0_32px_#1DB954cc] focus:outline-none focus:ring-4 focus:ring-[#1DB95470] gap-3 glow-spotify"
            style={{
              boxShadow:
                "0 0 16px 4px #1db95499, 0 2px 8px 0 #000b inset",
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              width={28}
              height={28}
              viewBox="0 0 24 24"
              fill="none"
              className="mr-2"
            >
              <circle cx="12" cy="12" r="12" fill="white" />
              <path
                d="M16.53 15.75a.69.69 0 0 1-.96.21c-2.62-1.6-5.93-1.97-9.82-1.12a.69.69 0 0 1-.29-1.36c4.2-.91 7.83-.5 10.77 1.27.34.2.45.64.21.96Zm1.2-2.58a.86.86 0 0 1-1.17.26c-3-1.9-7.58-2.45-11.09-1.4a.86.86 0 1 1-.48-1.66c4-1.17 8.97-.57 12.33 1.57.4.25.52.79.26 1.23Zm.08-2.71C14.05 8.73 7.28 8.5 4.3 9.37c-.54.16-1.1-.13-1.27-.66a.96.96 0 0 1 .66-1.22c3.42-.93 10.75-.69 14.08 2.01.43.32.52.92.2 1.3a.95.95 0 0 1-1.31.18Z"
                fill="#1DB954"
              />
            </svg>
            Login with Spotify
          </a>
        </div>
      </main>
    </div>
  );
}
