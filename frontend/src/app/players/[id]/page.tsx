/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { User as UserIcon, Activity, Star } from 'lucide-react';

export default function PlayerProfile({ params }: { params: { id: string } }) {
  const [player, setPlayer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlayer();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPlayer = async () => {
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/players/${params.id}`);
      setPlayer(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading profile...</div>;
  if (!player) return <div className="p-8 text-center text-red-400">Player profile not found. Note: Ensure the user has a Player profile initialized.</div>;

  const { user, stats, battingStyle, bowlingStyle } = player;

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-[#1e293b] rounded-3xl border border-[#334155] shadow-2xl overflow-hidden mb-8">
        <div className="h-32 bg-gradient-to-r from-primary/20 to-accent/20 relative"></div>
        <div className="px-8 pb-8 relative">
          <div className="absolute -top-16 w-32 h-32 bg-[#0f172a] rounded-full border-4 border-[#1e293b] flex items-center justify-center shadow-xl">
            <UserIcon className="w-16 h-16 text-slate-400" />
          </div>
          <div className="pt-20">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-white">{user.name}</h1>
              {user.isTemp && <span className="px-3 py-1 bg-accent/20 text-accent text-[10px] rounded-full uppercase tracking-wider font-bold">Temp Account</span>}
            </div>
            <div className="flex gap-4 mt-2 text-sm text-slate-400">
              {battingStyle && <span>🏏 {battingStyle} Bat</span>}
              {bowlingStyle && <span>⚾ {bowlingStyle} Bowl</span>}
              {!battingStyle && !bowlingStyle && <span>New Player</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Career Stats */}
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
        <Star className="w-6 h-6 text-accent" /> Career Stats
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] flex flex-col items-center justify-center text-center hover:border-primary/50 transition-colors">
          <Activity className="w-8 h-8 text-primary mb-2" />
          <div className="text-4xl font-black text-white">{stats.matches}</div>
          <div className="text-sm text-slate-400 uppercase tracking-widest mt-1">Matches</div>
        </div>
        <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] flex flex-col items-center justify-center text-center hover:border-accent/50 transition-colors">
          <div className="text-4xl font-black text-white">{stats.runs}</div>
          <div className="text-sm text-slate-400 uppercase tracking-widest mt-1">Runs</div>
        </div>
        <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] flex flex-col items-center justify-center text-center hover:border-blue-500/50 transition-colors">
          <div className="text-4xl font-black text-white">{stats.wickets}</div>
          <div className="text-sm text-slate-400 uppercase tracking-widest mt-1">Wickets</div>
        </div>
      </div>
    </div>
  );
}
