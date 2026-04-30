/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { Shield, UserPlus, User as UserIcon } from 'lucide-react';
import Link from 'next/link';

export default function TeamProfile({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const [team, setTeam] = useState<any>(null);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchTeam();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTeam = async () => {
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/teams/${params.id}`);
      setTeam(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTempPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    
    setAdding(true);
    try {
      // 1. Create temp player profile
      const playerRes = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/players/temp`, { name: newPlayerName }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      const tempUserObjId = playerRes.data.user._id;

      // 2. Add temp user ID to team
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/teams/${params.id}/players`, { playerId: tempUserObjId }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      
      setNewPlayerName('');
      fetchTeam(); // Refresh squad
    } catch (err) {
      console.error(err);
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading team profile...</div>;
  if (!team) return <div className="p-8 text-center text-red-400">Team not found.</div>;

  const isCreator = user?._id === team.createdBy._id;

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto">
      {/* Team Header */}
      <div className="bg-[#1e293b] p-8 rounded-3xl border border-[#334155] shadow-2xl relative overflow-hidden mb-8">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/10 rounded-full blur-3xl"></div>
        <div className="relative z-10 flex items-center gap-6">
          <div className="w-24 h-24 bg-[#0f172a] rounded-2xl flex items-center justify-center border-2 border-primary/50 shadow-lg">
            <Shield className="w-12 h-12 text-primary" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">{team.name}</h1>
            <p className="text-slate-400">Created by {team.createdBy.name} • {team.players.length} Players</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Squad List */}
        <div className="md:col-span-2 space-y-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-white">Squad</h2>
          </div>
          
          <div className="bg-[#1e293b] border border-[#334155] rounded-2xl overflow-hidden divide-y divide-[#334155]">
            {team.players.map((playerUser: any) => (
              <div key={playerUser._id} className="p-4 flex items-center justify-between hover:bg-[#0f172a]/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-slate-400">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium flex items-center gap-2">
                      {playerUser.name}
                      {playerUser.isTemp && <span className="px-2 py-0.5 bg-accent/20 text-accent text-[10px] rounded-full uppercase tracking-wider font-bold">Temp</span>}
                    </h3>
                  </div>
                </div>
                <Link href={`/players/${playerUser._id}`}>
                  <button className="text-sm text-primary hover:underline font-medium">View Profile</button>
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Add Player Sidebar */}
        {isCreator && (
          <div className="space-y-6">
            <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155]">
              <div className="flex items-center gap-2 mb-4 text-accent">
                <UserPlus className="w-5 h-5" />
                <h3 className="text-lg font-bold text-white">Add Player</h3>
              </div>
              <p className="text-sm text-slate-400 mb-4 text-balance">
                Add a temporary player to your squad. They can claim this profile later.
              </p>
              <form onSubmit={handleAddTempPlayer} className="space-y-4">
                <input
                  type="text"
                  required
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Player Name"
                  className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
                <button
                  type="submit"
                  disabled={adding || !newPlayerName.trim()}
                  className="w-full bg-accent hover:bg-accent-dark text-black font-bold py-3 px-4 rounded-xl transition-colors disabled:opacity-50"
                >
                  {adding ? 'Adding...' : 'Add to Squad'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
