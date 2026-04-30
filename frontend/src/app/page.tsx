import Link from "next/link";
import { ArrowRight, Activity, Users, Trophy } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-96 bg-primary/10 rounded-b-[100%] blur-3xl -z-10"></div>
      
      <div className="text-center max-w-3xl animate-in fade-in slide-in-from-bottom-8 duration-700">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter mb-6">
          <span className="text-white">Cric</span><span className="text-primary">Circle</span>
        </h1>
        <p className="text-xl md:text-2xl text-slate-300 mb-10 text-balance leading-relaxed">
          Every ball. Every match. Every legend.
          <br className="hidden md:block" />
          The ultimate platform to score matches and connect with your cricket community.
        </p>
        
        <Link href="/login" className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-black px-8 py-4 rounded-full font-bold text-lg transition-transform hover:scale-105 active:scale-95 shadow-lg shadow-primary/20">
          Get Started
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>

      <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-150">
        <div className="flex flex-col items-center text-center p-6 bg-[#1e293b]/50 rounded-3xl border border-[#334155]/50 backdrop-blur-sm">
          <div className="p-4 bg-primary/20 rounded-2xl mb-4 text-primary">
            <Activity className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">Live Scoring</h3>
          <p className="text-slate-400">Ball-by-ball real-time scoring that anyone can take over seamlessly.</p>
        </div>
        <div className="flex flex-col items-center text-center p-6 bg-[#1e293b]/50 rounded-3xl border border-[#334155]/50 backdrop-blur-sm">
          <div className="p-4 bg-accent/20 rounded-2xl mb-4 text-accent">
            <Trophy className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">Team Management</h3>
          <p className="text-slate-400">Create your squad, track stats, and build your local cricket legacy.</p>
        </div>
        <div className="flex flex-col items-center text-center p-6 bg-[#1e293b]/50 rounded-3xl border border-[#334155]/50 backdrop-blur-sm">
          <div className="p-4 bg-blue-500/20 rounded-2xl mb-4 text-blue-400">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">Social Feed</h3>
          <p className="text-slate-400">Share scorecards, photos, and match highlights like Instagram.</p>
        </div>
      </div>
    </div>
  );
}
