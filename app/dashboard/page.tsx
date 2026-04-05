import MultiplayerDashboard from "@/components/MultiplayerDashboard";

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center font-sans">
      <main className="w-full max-w-6xl p-6 flex flex-col items-center justify-center">
        <h1 className="text-4xl md:text-5xl font-extrabold text-center bg-gradient-to-br from-green-400 via-[#1DB954] to-emerald-600 text-transparent bg-clip-text drop-shadow-[0_0_16px_#1DB95488] mb-10 mt-8">
          Dashboard
        </h1>
        <MultiplayerDashboard />
      </main>
    </div>
  );
}