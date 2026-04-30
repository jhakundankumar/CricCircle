'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { LogOut, Trophy, Activity, Users, Calendar, Shield } from 'lucide-react';
import axios from 'axios';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [matches, setMatches] = useState<any[]>([]);
  useEffect(() => {
    // If context initialized and no user, kick to login
    // Wait for initial render to avoid hydration mismatch, though AuthContext does it client-side
    if (user === null) {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        router.push('/login');
      }
    } else if (user?.token) {
      axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/matches/my-matches`, { headers: { Authorization: `Bearer ${user.token}` }})
        .then(res => setMatches(res.data))
        .catch(err => console.error(err));
    }
  }, [user, router]);

  if (!user) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      <header className="flex justify-between items-center mb-8 border-b border-[#334155] pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-slate-400 mt-1">Welcome back, {user.name}!</p>
        </div>
        <button 
          onClick={logout}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors text-sm font-medium"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {/* Mock Stats Cards */}
        <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] hover:border-primary/50 transition-colors">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-primary/20 text-primary rounded-xl">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">Your Teams</h3>
          </div>
          <p className="text-slate-400 text-sm mb-4">Manage the teams you play for.</p>
          <button onClick={() => router.push('/teams')} className="w-full py-2 bg-[#0f172a] hover:bg-slate-800 rounded-lg text-primary text-sm font-medium transition-colors">
            View Teams
          </button>
        </div>

        <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] hover:border-accent/50 transition-colors">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-accent/20 text-accent rounded-xl">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">Live Matches</h3>
          </div>
          <p className="text-slate-400 text-sm mb-4">Start scoring or follow live games.</p>
          <button onClick={() => router.push('/match/create')} className="w-full py-2 bg-[#0f172a] hover:bg-slate-800 rounded-lg text-accent text-sm font-medium transition-colors">
            Score Match
          </button>
        </div>

        <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] hover:border-blue-500/50 transition-colors">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">Social Feed</h3>
          </div>
          <p className="text-slate-400 text-sm mb-4">Catch up with the community.</p>
          <button onClick={() => router.push('/feed')} className="w-full py-2 bg-[#0f172a] hover:bg-slate-800 rounded-lg text-blue-400 text-sm font-medium transition-colors">
            Go to Feed
          </button>
        </div>
      </div>

      <div className="mb-8 flex items-center gap-3">
        <Calendar className="w-6 h-6 text-white" />
        <h2 className="text-2xl font-bold text-white tracking-tight">Recent Matches</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {matches.map(match => (
          <div 
            key={match._id} 
            onClick={() => router.push(`/match/${match._id}`)}
            className="bg-[#1e293b] border border-[#334155] rounded-2xl p-5 hover:bg-[#283548] hover:border-primary/50 transition-all cursor-pointer shadow-lg relative overflow-hidden group"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-primary/0 group-hover:bg-primary transition-all"></div>
            <div className="flex justify-between items-center mb-4">
              <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-1 rounded-full ${match.status === 'live' ? 'bg-red-500/20 text-red-400 animate-pulse' : match.status === 'scheduled' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>
                {match.status}
              </span>
              <span className="text-slate-500 text-xs font-mono">{new Date(match.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-[#0f172a] rounded-full border border-[#334155] flex items-center justify-center shadow-inner">
                  {match.teamA?.logo ? <img src={match.teamA.logo} alt="A" className="w-8 h-8 object-contain" /> : <Shield className="w-6 h-6 text-slate-500" />}
                </div>
                <span className="text-white font-bold text-sm text-center max-w-[80px] truncate">{match.teamA?.name}</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-slate-600 font-black italic text-lg">VS</span>
                {match.status === 'completed' && match.scorecard && (
                  <span className="text-[10px] text-slate-400 bg-[#0f172a] px-2 py-0.5 rounded-full border border-[#334155]">
                    {match.scorecard.teamA.runs}/{match.scorecard.teamA.wickets} - {match.scorecard.teamB.runs}/{match.scorecard.teamB.wickets}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-[#0f172a] rounded-full border border-[#334155] flex items-center justify-center shadow-inner">
                  {match.teamB?.logo ? <img src={match.teamB.logo} alt="B" className="w-8 h-8 object-contain" /> : <Shield className="w-6 h-6 text-slate-500" />}
                </div>
                <span className="text-white font-bold text-sm text-center max-w-[80px] truncate">{match.teamB?.name}</span>
              </div>
            </div>
          </div>
        ))}
        {matches.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-500 border border-dashed border-[#334155] rounded-3xl">
            <Trophy className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p>No matches played yet.</p>
            <p className="text-sm mt-1">Start scoring your first match!</p>
          </div>
        )}
      </div>
    </div>
  );
}
