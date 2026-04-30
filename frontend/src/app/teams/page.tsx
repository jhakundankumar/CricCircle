/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { Trophy, Plus, Shield } from 'lucide-react';

export default function TeamsDirectory() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchTeams();
  }, [user]);

  const fetchTeams = async () => {
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/teams/my-teams`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setTeams(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/teams`, { name: newTeamName }, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      setNewTeamName('');
      setShowCreate(false);
      fetchTeams(); // Reload teams
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) return <div className="p-8 text-center">Please log in to manage teams.</div>;

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto">
      <header className="flex justify-between items-center mb-8 pb-4 border-b border-[#334155]">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Trophy className="text-primary w-8 h-8" /> 
            My Teams
          </h1>
          <p className="text-slate-400 mt-1">Manage and build your cricket legacy.</p>
        </div>
        <button 
          onClick={() => setShowCreate(!showCreate)}
          className="bg-primary hover:bg-primary-dark text-black font-bold py-2 px-4 rounded-xl transition-all flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Create Team
        </button>
      </header>

      {showCreate && (
        <div className="mb-8 bg-[#1e293b] p-6 rounded-2xl border border-primary/30 animate-in fade-in slide-in-from-top-4 duration-300">
          <h2 className="text-xl font-bold mb-4 text-white">Create New Team</h2>
          <form onSubmit={handleCreateTeam} className="flex gap-4">
            <input
              type="text"
              required
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Enter Team Name (e.g. Royal Challengers)"
              className="flex-1 bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button type="submit" className="bg-white text-black font-bold px-6 py-3 rounded-xl hover:bg-slate-200 transition-colors">
              Save Team
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <p className="text-slate-400">Loading teams...</p>
      ) : teams.length === 0 ? (
        <div className="text-center p-12 bg-[#1e293b]/50 rounded-2xl border border-dashed border-[#334155]">
          <Shield className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-300 mb-2">No teams yet</h3>
          <p className="text-slate-500 text-sm">Create your first team to start managing your squad.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {teams.map(team => (
            <Link href={`/teams/${team._id}`} key={team._id}>
              <div className="bg-[#1e293b] p-6 rounded-2xl border border-[#334155] hover:border-primary/50 transition-all cursor-pointer group">
                <div className="w-16 h-16 bg-[#0f172a] rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform border border-[#334155]">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{team.name}</h3>
                <p className="text-sm text-slate-400">{team.players.length} Players</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
