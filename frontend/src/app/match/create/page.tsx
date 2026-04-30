/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Play, Shield, Users, Calendar, CircleDot } from 'lucide-react';

export default function CreateAdvancedMatchPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Data
  const [myTeams, setMyTeams] = useState<any[]>([]);
  const [allTeams, setAllTeams] = useState<any[]>([]);

  // Selections
  const [teamA, setTeamA] = useState<any>(null);
  const [teamB, setTeamB] = useState<any>(null);
  const [playingXIA, setPlayingXIA] = useState<string[]>([]);
  const [playingXIB, setPlayingXIB] = useState<string[]>([]);
  
  // Temp Players
  const [tempPlayerA, setTempPlayerA] = useState('');
  const [tempPlayerB, setTempPlayerB] = useState('');
  
  // Match Details
  const [format, setFormat] = useState('T20');
  const [overs, setOvers] = useState(20);
  const [scheduledDate, setScheduledDate] = useState('');
  const [tossWinner, setTossWinner] = useState('');
  const [tossDecision, setTossDecision] = useState('bat');

  useEffect(() => {
    if (user) {
      axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/teams/my-teams`, { headers: { Authorization: `Bearer ${user.token}` } })
        .then(res => setMyTeams(res.data));
      axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/teams`)
        .then(res => setAllTeams(res.data));
    }
  }, [user]);

  const togglePlayer = (teamSide: 'A' | 'B', playerId: string) => {
    if (teamSide === 'A') {
      setPlayingXIA(prev => prev.includes(playerId) ? prev.filter(id => id !== playerId) : [...prev, playerId]);
    } else {
      setPlayingXIB(prev => prev.includes(playerId) ? prev.filter(id => id !== playerId) : [...prev, playerId]);
    }
  };

  const handleAddTempPlayer = async (teamSide: 'A' | 'B') => {
    const name = teamSide === 'A' ? tempPlayerA : tempPlayerB;
    const teamId = teamSide === 'A' ? teamA._id : teamB._id;
    if (!name.trim() || !user) return;

    try {
      const playerRes = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/players/temp`, { name }, { headers: { Authorization: `Bearer ${user.token}` } });
      const tempUserObjId = playerRes.data.user._id;

      await axios.post(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/teams/${teamId}/players`, { playerId: tempUserObjId }, { headers: { Authorization: `Bearer ${user.token}` } });
      
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/teams/${teamId}`);
      
      if (teamSide === 'A') {
        setTeamA(res.data);
        setTempPlayerA('');
        setPlayingXIA(prev => [...prev, tempUserObjId]);
      } else {
        setTeamB(res.data);
        setTempPlayerB('');
        setPlayingXIB(prev => [...prev, tempUserObjId]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      const payload = {
        teamAId: teamA._id,
        teamBId: teamB._id,
        playingXIA,
        playingXIB,
        format,
        overs,
        tossWinner: tossWinner || undefined,
        tossDecision: tossWinner ? tossDecision : undefined,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined
      };

      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/matches`, payload, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      router.push(`/match/${res.data._id}`);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto flex items-center justify-center">
      <div className="w-full bg-[#1e293b] p-8 rounded-3xl border border-[#334155] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl"></div>

        <div className="relative z-10">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Schedule Match</h1>
            <p className="text-slate-400">Step {step} of 3</p>
          </div>

          <div className="flex gap-2 mb-8">
            {[1, 2, 3].map(s => (
              <div key={s} className={`h-2 flex-1 rounded-full ${step >= s ? 'bg-primary' : 'bg-[#334155]'}`} />
            ))}
          </div>

          <form onSubmit={handleCreate}>
            {/* STEP 1: Select Teams */}
            {step === 1 && (
              <div className="space-y-6 animate-in fade-in">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-primary uppercase tracking-wider flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Team A (Your Team)
                  </label>
                  <select 
                    required
                    value={teamA?._id || ''}
                    onChange={(e) => setTeamA(myTeams.find(t => t._id === e.target.value))}
                    className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="">Select your team</option>
                    {myTeams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-accent uppercase tracking-wider flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Team B (Opponent)
                  </label>
                  <select 
                    required
                    value={teamB?._id || ''}
                    onChange={(e) => setTeamB(allTeams.find(t => t._id === e.target.value))}
                    className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50"
                  >
                    <option value="">Select opponent team</option>
                    {allTeams.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
                <button 
                  type="button" 
                  disabled={!teamA || !teamB || teamA._id === teamB._id}
                  onClick={() => {
                    // Fetch full team data to get squads for step 2
                    axios.get(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/teams/${teamA._id}`).then(res => setTeamA(res.data));
                    axios.get(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/teams/${teamB._id}`).then(res => setTeamB(res.data));
                    setStep(2);
                  }}
                  className="w-full bg-primary hover:bg-primary-dark text-black font-bold py-3 rounded-xl transition-all disabled:opacity-50 mt-4"
                >
                  Next: Select Playing XI
                </button>
              </div>
            )}

            {/* STEP 2: Select Playing XI */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h3 className="text-primary font-bold mb-4">{teamA?.name} Squad</h3>
                    <p className="text-xs text-slate-400 mb-2">Selected: {playingXIA.length}</p>
                    <div className="flex gap-2 mb-4">
                      <input type="text" value={tempPlayerA} onChange={e => setTempPlayerA(e.target.value)} placeholder="Add missing player..." className="flex-1 bg-[#0f172a] text-sm text-white px-3 py-2 rounded-lg border border-[#334155] focus:outline-none focus:border-primary" />
                      <button type="button" onClick={() => handleAddTempPlayer('A')} className="bg-[#334155] text-white px-3 py-2 rounded-lg text-sm hover:bg-slate-600">Add</button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                      {teamA?.players?.map((p: any) => {
                        if (!p || !p._id) return null;
                        return (
                        <label key={p._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#0f172a] cursor-pointer border border-transparent hover:border-[#334155]">
                          <input 
                            type="checkbox" 
                            checked={playingXIA.includes(p._id)}
                            onChange={() => togglePlayer('A', p._id)}
                            className="w-4 h-4 rounded text-primary bg-transparent border-[#334155]"
                          />
                          <span className="text-sm text-slate-200">{p.name || 'Unknown'} {p.isTemp && '(Temp)'}</span>
                        </label>
                      )})}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-accent font-bold mb-4">{teamB?.name} Squad</h3>
                    <p className="text-xs text-slate-400 mb-2">Selected: {playingXIB.length}</p>
                    <div className="flex gap-2 mb-4">
                      <input type="text" value={tempPlayerB} onChange={e => setTempPlayerB(e.target.value)} placeholder="Add missing player..." className="flex-1 bg-[#0f172a] text-sm text-white px-3 py-2 rounded-lg border border-[#334155] focus:outline-none focus:border-accent" />
                      <button type="button" onClick={() => handleAddTempPlayer('B')} className="bg-[#334155] text-white px-3 py-2 rounded-lg text-sm hover:bg-slate-600">Add</button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                      {teamB?.players?.map((p: any) => {
                        if (!p || !p._id) return null;
                        return (
                        <label key={p._id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#0f172a] cursor-pointer border border-transparent hover:border-[#334155]">
                          <input 
                            type="checkbox" 
                            checked={playingXIB.includes(p._id)}
                            onChange={() => togglePlayer('B', p._id)}
                            className="w-4 h-4 rounded text-accent bg-transparent border-[#334155]"
                          />
                          <span className="text-sm text-slate-200">{p.name || 'Unknown'} {p.isTemp && '(Temp)'}</span>
                        </label>
                      )})}
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 mt-8">
                  <button type="button" onClick={() => setStep(1)} className="px-6 py-3 border border-[#334155] rounded-xl text-white hover:bg-[#0f172a]">Back</button>
                  <button type="button" onClick={() => setStep(3)} disabled={playingXIA.length === 0 || playingXIB.length === 0} className="flex-1 bg-primary text-black font-bold py-3 rounded-xl hover:bg-primary-dark disabled:opacity-50">Next: Match Details</button>
                </div>
              </div>
            )}

            {/* STEP 3: Match Details */}
            {step === 3 && (
              <div className="space-y-6 animate-in fade-in">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Format</label>
                    <select value={format} onChange={(e) => setFormat(e.target.value)} className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50">
                      <option value="T10">T10</option>
                      <option value="T20">T20</option>
                      <option value="One Day">One Day</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overs</label>
                    <input type="number" value={overs} onChange={(e) => setOvers(Number(e.target.value))} className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2"><Calendar className="w-4 h-4"/> Schedule Date (Optional)</label>
                  <input type="datetime-local" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>

                <div className="space-y-4 pt-4 border-t border-[#334155]">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <CircleDot className="w-4 h-4" /> Toss Details
                  </label>
                  <select value={tossWinner} onChange={(e) => setTossWinner(e.target.value)} className="w-full bg-[#0f172a] border border-[#334155] text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50">
                    <option value="">Toss not done yet</option>
                    <option value={teamA?._id}>{teamA?.name} won</option>
                    <option value={teamB?._id}>{teamB?.name} won</option>
                  </select>
                  {tossWinner && (
                    <div className="flex bg-[#0f172a] rounded-xl p-1 border border-[#334155]">
                      <button type="button" onClick={() => setTossDecision('bat')} className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${tossDecision === 'bat' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}>Bat</button>
                      <button type="button" onClick={() => setTossDecision('bowl')} className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${tossDecision === 'bowl' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}>Bowl</button>
                    </div>
                  )}
                </div>

                <div className="flex gap-4 mt-8">
                  <button type="button" onClick={() => setStep(2)} className="px-6 py-3 border border-[#334155] rounded-xl text-white hover:bg-[#0f172a]">Back</button>
                  <button type="submit" disabled={loading} className="flex-1 bg-primary text-black font-bold py-3 rounded-xl hover:bg-primary-dark disabled:opacity-50 flex items-center justify-center gap-2">
                    {loading ? 'Creating...' : (scheduledDate ? 'Schedule Match' : 'Start Match Now')} <Play className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
