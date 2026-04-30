/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { Activity, Radio, Calendar, Trophy, Star, Target, Shield, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';

export default function LiveMatchPage({ params }: { params: { id: string } }) {
  const { user } = useAuth();
  const matchId = params.id;
  const [socket, setSocket] = useState<Socket | null>(null);
  const [match, setMatch] = useState<any>(null);
  const [scorecard, setScorecard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showFullScorecard, setShowFullScorecard] = useState(true);

  // Scorer Selections
  const [selectedStriker, setSelectedStriker] = useState('');
  const [selectedNonStriker, setSelectedNonStriker] = useState('');
  const [selectedBowler, setSelectedBowler] = useState('');

  // Extras State
  const [activeExtra, setActiveExtra] = useState<string | null>(null);

  // Wicket Modal State
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [dismissalType, setDismissalType] = useState('Bowled');
  const [fielderId, setFielderId] = useState('');
  const [outBatsmanId, setOutBatsmanId] = useState('');
  const [newBatsmanId, setNewBatsmanId] = useState('');

  // Innings Modal
  const [showInningsModal, setShowInningsModal] = useState(false);

  useEffect(() => {
    const fetchMatch = async () => {
      try {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/matches/${matchId}`);
        setMatch(res.data);
        setScorecard(res.data.scorecard);
      } catch (err) {
        console.error('Failed to load match', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMatch();

    const newSocket = io(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('joinMatch', matchId);
    });

    newSocket.on('scoreUpdated', (newScorecard: any) => {
      setScorecard(newScorecard);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [matchId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading match data...</div>;
  if (!match) return <div className="min-h-screen flex items-center justify-center text-red-400">Match not found</div>;

  const isScorer = user?._id === match.scorer?._id;
  const isMatchOver = match.status === 'completed';

  const getPlayerName = (id: string, xi: any[]) => {
    if (!id) return 'Unknown';
    const player = xi.find(p => p._id === id);
    return player ? player.name : 'Unknown';
  };

  if (isMatchOver) {
    return <MatchSummaryView match={match} scorecard={scorecard} />;
  }
  
  if (match.status === 'scheduled' && !scorecard.battingTeam) {
    return (
      <div className="min-h-screen p-8 flex flex-col items-center justify-center text-center">
        <Calendar className="w-16 h-16 text-primary mb-4" />
        <h1 className="text-3xl font-bold text-white mb-2">Scheduled Match</h1>
        <p className="text-slate-400 mb-6">{match.teamA.name} vs {match.teamB.name}</p>
        <p className="text-xl text-white bg-[#1e293b] py-2 px-6 rounded-xl border border-[#334155]">
          {match.scheduledDate ? format(new Date(match.scheduledDate), 'PPP p') : 'TBD'}
        </p>
      </div>
    );
  }

  const battingTeamId = scorecard.battingTeam;
  const isTeamABatting = match.teamA._id === battingTeamId;
  const battingTeam = isTeamABatting ? match.teamA : match.teamB;
  const bowlingTeam = isTeamABatting ? match.teamB : match.teamA;
  
  const currentTeamScore = scorecard[isTeamABatting ? 'teamA' : 'teamB'];
  const battingXI = isTeamABatting ? match.playingXIA : match.playingXIB;
  const bowlingXI = isTeamABatting ? match.playingXIB : match.playingXIA;

  const syncState = (newScorecard: any) => {
    setScorecard(newScorecard);
    socket?.emit('updateScore', { matchId, scorecard: newScorecard });
  };

  const setPlayers = () => {
    if (!selectedStriker || !selectedNonStriker || !selectedBowler) return;
    const newScorecard = { ...scorecard };
    newScorecard.striker = selectedStriker;
    newScorecard.nonStriker = selectedNonStriker;
    newScorecard.currentBowler = selectedBowler;

    // Mark them as having batted so they don't get filtered out as DNB
    const teamKey = isTeamABatting ? 'teamA' : 'teamB';
    const strikerStat = newScorecard[teamKey].battingStats.find((s: any) => s.playerId === selectedStriker || s.playerId._id === selectedStriker);
    const nonStrikerStat = newScorecard[teamKey].battingStats.find((s: any) => s.playerId === selectedNonStriker || s.playerId._id === selectedNonStriker);
    if (strikerStat && strikerStat.outStatus === 'not out') strikerStat.outStatus = 'not out '; // space added to signify they batted
    if (nonStrikerStat && nonStrikerStat.outStatus === 'not out') nonStrikerStat.outStatus = 'not out ';

    syncState(newScorecard);
  };

  const checkInningsEnd = (currentScorecard: any) => {
    const teamKey = isTeamABatting ? 'teamA' : 'teamB';
    const score = currentScorecard[teamKey];
    
    if (score.wickets >= 10 || score.overs >= match.overs) {
      if (currentScorecard.currentInnings === 1) {
        currentScorecard.target = score.runs + 1;
      }
      setShowInningsModal(true);
    } else if (currentScorecard.currentInnings === 2 && currentScorecard.target && score.runs >= currentScorecard.target) {
        setShowInningsModal(true);
    }
  };

  const handleInningsTransition = async () => {
    const teamKey = isTeamABatting ? 'teamA' : 'teamB';
    const score = scorecard[teamKey];
    const isGameOver = scorecard.currentInnings === 2 || score.runs >= scorecard.target;

    if (isGameOver) {
      await axios.put(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/matches/${matchId}`, { status: 'completed', scorecard }, { headers: { Authorization: `Bearer ${user?.token}` }});
      window.location.reload();
      return;
    }
    
    const newScorecard = { ...scorecard };
    newScorecard.currentInnings = 2;
    newScorecard.battingTeam = isTeamABatting ? match.teamB._id : match.teamA._id;
    newScorecard.striker = null;
    newScorecard.nonStriker = null;
    newScorecard.currentBowler = null;
    syncState(newScorecard);
    setShowInningsModal(false);
  };

  const addRuns = (runs: number) => {
    if (!isScorer || !socket || !scorecard.striker || !scorecard.currentBowler) return;
    
    const newScorecard = { ...scorecard };
    const teamKey = isTeamABatting ? 'teamA' : 'teamB';
    const bowlKey = isTeamABatting ? 'teamB' : 'teamA';
    
    const strikerStats = newScorecard[teamKey].battingStats.find((s: any) => s.playerId === scorecard.striker || s.playerId._id === scorecard.striker);
    const bowlerStats = newScorecard[bowlKey].bowlingStats.find((s: any) => s.playerId === scorecard.currentBowler || s.playerId._id === scorecard.currentBowler);
    
    let isLegalBall = true;
    let runsToBatsman = runs;
    let runsToBowler = runs;

    if (activeExtra === 'Wide') {
      newScorecard[teamKey].extras.wides += 1 + runs;
      newScorecard[teamKey].runs += 1 + runs;
      isLegalBall = false;
      runsToBatsman = 0; 
      runsToBowler = 1 + runs;
    } else if (activeExtra === 'No Ball') {
      newScorecard[teamKey].extras.noBalls += 1;
      newScorecard[teamKey].runs += 1 + runs;
      isLegalBall = false;
      runsToBatsman = runs; 
      runsToBowler = 1 + runs;
    } else if (activeExtra === 'Leg Bye' || activeExtra === 'Bye') {
      if (activeExtra === 'Leg Bye') newScorecard[teamKey].extras.legByes += runs;
      if (activeExtra === 'Bye') newScorecard[teamKey].extras.byes += runs;
      newScorecard[teamKey].runs += runs;
      isLegalBall = true;
      runsToBatsman = 0; 
      runsToBowler = 0; 
    } else {
      newScorecard[teamKey].runs += runs;
    }

    if (isLegalBall) {
      newScorecard[teamKey].balls += 1;
      if (strikerStats) strikerStats.balls += 1;
      if (bowlerStats) bowlerStats.balls += 1;
    }

    if (strikerStats && runsToBatsman > 0) {
      strikerStats.runs += runsToBatsman;
      if (runsToBatsman === 4) strikerStats.fours += 1;
      if (runsToBatsman === 6) strikerStats.sixes += 1;
    }

    if (bowlerStats && runsToBowler > 0) {
      bowlerStats.runs += runsToBowler;
    }

    if (newScorecard[teamKey].balls === 6) {
      newScorecard[teamKey].overs += 1;
      newScorecard[teamKey].balls = 0;
      if (bowlerStats) {
        bowlerStats.overs += 1;
        bowlerStats.balls = 0;
      }
      const temp = newScorecard.striker;
      newScorecard.striker = newScorecard.nonStriker;
      newScorecard.nonStriker = temp;
      newScorecard.currentBowler = null; 
    } else if (runs % 2 !== 0 && activeExtra !== 'Wide') {
      const temp = newScorecard.striker;
      newScorecard.striker = newScorecard.nonStriker;
      newScorecard.nonStriker = temp;
    }

    setActiveExtra(null); 
    checkInningsEnd(newScorecard);
    syncState(newScorecard);
  };

  const handleWicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isScorer || !socket || !scorecard.currentBowler || !outBatsmanId) return;

    const newScorecard = { ...scorecard };
    const teamKey = isTeamABatting ? 'teamA' : 'teamB';
    const bowlKey = isTeamABatting ? 'teamB' : 'teamA';

    newScorecard[teamKey].balls += 1;
    newScorecard[teamKey].wickets += 1;
    
    const outStats = newScorecard[teamKey].battingStats.find((s: any) => s.playerId === outBatsmanId || s.playerId._id === outBatsmanId);
    if (outStats) {
      outStats.out = true;
      outStats.balls += 1; 
      
      const bowlerName = getPlayerName(scorecard.currentBowler, bowlingXI);
      const fielderName = fielderId ? getPlayerName(fielderId, bowlingXI) : '';

      if (dismissalType === 'Bowled') outStats.outStatus = `b ${bowlerName}`;
      else if (dismissalType === 'Caught') outStats.outStatus = `c ${fielderName} b ${bowlerName}`;
      else if (dismissalType === 'Run Out') outStats.outStatus = `run out (${fielderName})`;
      else if (dismissalType === 'LBW') outStats.outStatus = `lbw b ${bowlerName}`;
      else if (dismissalType === 'Stumped') outStats.outStatus = `st ${fielderName} b ${bowlerName}`;
    }

    const bowlerStats = newScorecard[bowlKey].bowlingStats.find((s: any) => s.playerId === scorecard.currentBowler || s.playerId._id === scorecard.currentBowler);
    if (bowlerStats) {
      bowlerStats.balls += 1;
      if (dismissalType !== 'Run Out') bowlerStats.wickets += 1;
    }

    if (newScorecard[teamKey].balls === 6) {
      newScorecard[teamKey].overs += 1;
      newScorecard[teamKey].balls = 0;
      if (bowlerStats) {
        bowlerStats.overs += 1;
        bowlerStats.balls = 0;
      }
      newScorecard.currentBowler = null; 
    }

    if (newScorecard.striker === outBatsmanId) newScorecard.striker = newBatsmanId;
    if (newScorecard.nonStriker === outBatsmanId) newScorecard.nonStriker = newBatsmanId;

    setShowWicketModal(false);
    setActiveExtra(null);
    
    checkInningsEnd(newScorecard);
    syncState(newScorecard);
  };

  const activeStrikerStats = currentTeamScore.battingStats.find((s: any) => s.playerId === scorecard.striker || s.playerId._id === scorecard.striker);
  const activeNonStrikerStats = currentTeamScore.battingStats.find((s: any) => s.playerId === scorecard.nonStriker || s.playerId._id === scorecard.nonStriker);
  const activeBowlerStats = scorecard[isTeamABatting ? 'teamB' : 'teamA'].bowlingStats.find((s: any) => s.playerId === scorecard.currentBowler || s.playerId._id === scorecard.currentBowler);

  const isGameOverModal = scorecard.currentInnings === 2 || scorecard[isTeamABatting ? 'teamA' : 'teamB'].runs >= scorecard.target;
  let winnerTextModal = '';
  if (isGameOverModal) {
     const isTie = scorecard.teamA.runs === scorecard.teamB.runs;
     if (isTie) {
       winnerTextModal = "Match Tied";
     } else {
       const chasingTeamId = scorecard.battingTeam;
       const chasingTeamObj = chasingTeamId === match.teamA._id ? scorecard.teamA : scorecard.teamB;
       const defendingTeamObj = chasingTeamId === match.teamA._id ? scorecard.teamB : scorecard.teamA;
       const chasingTeamName = chasingTeamId === match.teamA._id ? match.teamA.name : match.teamB.name;
       const defendingTeamName = chasingTeamId === match.teamA._id ? match.teamB.name : match.teamA.name;
  
       if (chasingTeamObj.runs > defendingTeamObj.runs) {
          winnerTextModal = `${chasingTeamName} won by ${10 - chasingTeamObj.wickets} wickets`;
       } else {
          winnerTextModal = `${defendingTeamName} won by ${defendingTeamObj.runs - chasingTeamObj.runs} runs`;
       }
     }
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-2xl mx-auto relative pb-32">
      
      {(showWicketModal || showInningsModal) && <div className="fixed inset-0 bg-black/80 z-40 backdrop-blur-sm"></div>}

      {/* Innings Modal */}
      {showInningsModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-in fade-in zoom-in duration-300">
          <div className="bg-[#1e293b] p-8 rounded-3xl border border-[#334155] shadow-2xl w-full max-w-md text-center relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl"></div>
             <Trophy className="w-16 h-16 text-primary mx-auto mb-4" />
             <h2 className="text-3xl font-bold text-white mb-2">
               {isGameOverModal ? 'Match Over!' : 'Innings Break'}
             </h2>
             {isGameOverModal ? (
                 <p className="text-slate-400 mb-6">{winnerTextModal}</p>
             ) : (
                 <p className="text-slate-400 mb-6">Target: <span className="text-white font-bold text-xl">{scorecard.target} runs</span></p>
             )}
             {isScorer && (
               <button onClick={handleInningsTransition} className="w-full bg-primary hover:bg-primary-dark text-black font-bold py-4 rounded-xl transition-colors">
                 {isGameOverModal ? 'Finish Match' : 'Start 2nd Innings'}
               </button>
             )}
          </div>
        </div>
      )}

      {/* Wicket Modal */}
      {showWicketModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-in slide-in-from-bottom-10">
          <form onSubmit={handleWicketSubmit} className="bg-[#1e293b] p-6 rounded-3xl border border-red-500/30 shadow-2xl w-full max-w-md">
            <h2 className="text-2xl font-bold text-red-500 mb-6 flex items-center gap-2"><Activity className="w-6 h-6"/> Wicket Fall!</h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-400 block mb-2">Who is out?</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setOutBatsmanId(scorecard.striker)} className={`flex-1 py-3 rounded-xl border ${outBatsmanId === scorecard.striker ? 'bg-red-500 text-white border-red-500' : 'bg-[#0f172a] text-slate-300 border-[#334155]'}`}>
                    Striker ({getPlayerName(scorecard.striker, battingXI)})
                  </button>
                  <button type="button" onClick={() => setOutBatsmanId(scorecard.nonStriker)} className={`flex-1 py-3 rounded-xl border ${outBatsmanId === scorecard.nonStriker ? 'bg-red-500 text-white border-red-500' : 'bg-[#0f172a] text-slate-300 border-[#334155]'}`}>
                    Non-Striker ({getPlayerName(scorecard.nonStriker, battingXI)})
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm text-slate-400 block mb-2">Dismissal Type</label>
                <select value={dismissalType} onChange={(e) => setDismissalType(e.target.value)} className="w-full bg-[#0f172a] text-white p-3 rounded-xl border border-[#334155]">
                  <option>Bowled</option>
                  <option>Caught</option>
                  <option>LBW</option>
                  <option>Run Out</option>
                  <option>Stumped</option>
                </select>
              </div>

              {['Caught', 'Run Out', 'Stumped'].includes(dismissalType) && (
                <div>
                  <label className="text-sm text-slate-400 block mb-2">Fielder</label>
                  <select value={fielderId} onChange={(e) => setFielderId(e.target.value)} className="w-full bg-[#0f172a] text-white p-3 rounded-xl border border-[#334155]" required>
                    <option value="">Select Fielder</option>
                    {bowlingXI.map((p: any) => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm text-slate-400 block mb-2">New Batsman In</label>
                <select value={newBatsmanId} onChange={(e) => setNewBatsmanId(e.target.value)} className="w-full bg-[#0f172a] text-white p-3 rounded-xl border border-[#334155]" required>
                  <option value="">Select New Batsman</option>
                  {battingXI.filter((p: any) => p._id !== scorecard.striker && p._id !== scorecard.nonStriker).map((p: any) => (
                    <option key={p._id} value={p._id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowWicketModal(false)} className="flex-1 py-3 text-slate-400 hover:bg-[#0f172a] rounded-xl">Cancel</button>
                <button type="submit" disabled={!outBatsmanId || !newBatsmanId || (['Caught', 'Run Out', 'Stumped'].includes(dismissalType) && !fielderId)} className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">Confirm Wicket</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Live Badge */}
      <div className="flex items-center justify-center gap-2 mb-6 bg-red-500/10 border border-red-500/20 text-red-400 py-2 px-4 rounded-full w-fit mx-auto animate-pulse">
        <Radio className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-widest">Live Match</span>
      </div>

      {/* Main Scorecard */}
      <div className="bg-[#1e293b] p-6 rounded-3xl border border-[#334155] shadow-2xl relative overflow-hidden mb-6">
        <div className="relative z-10">
          <div className="flex justify-between items-center mb-6">
            <div className={`font-bold text-lg ${isTeamABatting ? 'text-primary' : 'text-slate-400'}`}>{match.teamA.name}</div>
            <div className="text-slate-500 font-bold text-xs">VS</div>
            <div className={`font-bold text-lg ${!isTeamABatting ? 'text-accent' : 'text-slate-400'}`}>{match.teamB.name}</div>
          </div>

          <div className="text-center mb-6">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-2">
              {battingTeam.name} Innings {scorecard.currentInnings === 2 && `(Target: ${scorecard.target})`}
            </h2>
            <div className="text-6xl font-black text-white tracking-tighter mb-1 font-mono">
              {currentTeamScore?.runs || 0}<span className="text-3xl text-slate-400">/{currentTeamScore?.wickets || 0}</span>
            </div>
            <div className="text-lg text-slate-400 font-medium">Overs: <span className="text-white">{currentTeamScore?.overs || 0}.{currentTeamScore?.balls || 0}</span> / {match.overs}</div>
          </div>

          {/* Individual Stats Display */}
          <div className="grid grid-cols-2 gap-4 border-t border-[#334155] pt-4">
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-widest mb-2">Batsmen</p>
              <div className="flex justify-between items-center">
                <span className="text-sm text-white font-medium">{getPlayerName(scorecard.striker, battingXI)} <span className="text-primary">*</span></span>
                <span className="text-sm text-slate-400 font-mono">{activeStrikerStats?.runs || 0} ({activeStrikerStats?.balls || 0})</span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-sm text-slate-400">{getPlayerName(scorecard.nonStriker, battingXI)}</span>
                <span className="text-sm text-slate-500 font-mono">{activeNonStrikerStats?.runs || 0} ({activeNonStrikerStats?.balls || 0})</span>
              </div>
            </div>
            <div className="border-l border-[#334155] pl-4">
              <p className="text-xs text-slate-500 uppercase tracking-widest mb-2">Bowler</p>
              <div className="flex justify-between items-center">
                <span className="text-sm text-white font-medium">{getPlayerName(scorecard.currentBowler, bowlingXI)}</span>
                <span className="text-sm text-slate-400 font-mono">{activeBowlerStats?.wickets || 0}/{activeBowlerStats?.runs || 0}</span>
              </div>
              <div className="text-right mt-1">
                <span className="text-xs text-slate-500 font-mono">Ov: {activeBowlerStats?.overs || 0}.{activeBowlerStats?.balls || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Live Scorecard */}
      <div className="mb-6 bg-[#1e293b] rounded-3xl border border-[#334155] overflow-hidden">
        <div 
          className="bg-[#0f172a] p-4 flex justify-between items-center cursor-pointer hover:bg-slate-800 transition-colors"
          onClick={() => setShowFullScorecard(!showFullScorecard)}
        >
          <h3 className="text-white font-bold flex items-center gap-2"><Activity className="w-5 h-5 text-primary"/> Detailed Scorecard</h3>
          {showFullScorecard ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </div>
        
        {showFullScorecard && (
          <div className="p-4">
            <div className="flex justify-between text-xs text-slate-500 font-bold uppercase tracking-wider mb-2 px-2">
              <span>Batter</span>
              <span className="flex gap-4 w-32 justify-end"><span>R</span><span>B</span><span>4s</span><span>6s</span></span>
            </div>
            <div className="divide-y divide-[#334155]/50">
              {currentTeamScore.battingStats.map((stat: any) => {
                const isBatting = stat.playerId === scorecard.striker || stat.playerId === scorecard.nonStriker || stat.playerId._id === scorecard.striker || stat.playerId._id === scorecard.nonStriker;
                if (!stat.out && !isBatting && stat.balls === 0) return null; // DNB
                return (
                  <div key={stat.playerId._id || stat.playerId} className="py-2 px-2 flex justify-between items-center text-sm">
                    <div>
                      <div className="text-white font-medium flex items-center gap-1">
                        {getPlayerName(stat.playerId._id || stat.playerId, battingXI)}
                        {isBatting && <span className="text-primary">*</span>}
                      </div>
                      <div className="text-slate-500 text-xs mt-0.5">{stat.outStatus}</div>
                    </div>
                    <div className="flex gap-4 w-32 justify-end font-mono">
                      <span className="font-bold text-white w-6 text-right">{stat.runs}</span>
                      <span className="text-slate-400 w-6 text-right">{stat.balls}</span>
                      <span className="text-slate-400 w-4 text-right">{stat.fours}</span>
                      <span className="text-slate-400 w-4 text-right">{stat.sixes}</span>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-[#334155] text-sm flex justify-between px-2">
              <span className="text-slate-400">Extras</span>
              <span className="font-bold text-white">{(currentTeamScore.extras.wides + currentTeamScore.extras.noBalls + currentTeamScore.extras.legByes + currentTeamScore.extras.byes)} <span className="font-normal text-xs text-slate-500">(W {currentTeamScore.extras.wides}, NB {currentTeamScore.extras.noBalls}, LB {currentTeamScore.extras.legByes}, B {currentTeamScore.extras.byes})</span></span>
            </div>
          </div>
        )}
      </div>

      {/* Scorer Controls */}
      {isScorer && (
        <div className="space-y-6">
          {(!scorecard.striker || !scorecard.nonStriker || !scorecard.currentBowler) ? (
            <div className="bg-[#1e293b] p-6 rounded-3xl border border-accent/30 animate-in slide-in-from-bottom-4">
              <h3 className="font-bold text-accent mb-4">Select Active Players</h3>
              <div className="space-y-4">
                {!scorecard.striker && (
                  <select onChange={(e) => setSelectedStriker(e.target.value)} className="w-full bg-[#0f172a] text-white p-3 rounded-xl border border-[#334155]">
                    <option value="">Select Striker</option>
                    {battingXI.map((p: any) => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                )}
                {!scorecard.nonStriker && (
                  <select onChange={(e) => setSelectedNonStriker(e.target.value)} className="w-full bg-[#0f172a] text-white p-3 rounded-xl border border-[#334155]">
                    <option value="">Select Non-Striker</option>
                    {battingXI.map((p: any) => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                )}
                {!scorecard.currentBowler && (
                  <select onChange={(e) => setSelectedBowler(e.target.value)} className="w-full bg-[#0f172a] text-white p-3 rounded-xl border border-[#334155]">
                    <option value="">Select Bowler</option>
                    {bowlingXI.map((p: any) => <option key={p._id} value={p._id}>{p.name}</option>)}
                  </select>
                )}
                <button onClick={setPlayers} className="w-full bg-accent text-black font-bold py-3 rounded-xl">Confirm Selection</button>
              </div>
            </div>
          ) : (
            <div className="bg-[#0f172a] p-6 rounded-3xl border border-primary/30">
              <div className="flex items-center gap-2 mb-4 text-primary">
                <Activity className="w-5 h-5" />
                <h3 className="font-bold">Scorer Panel</h3>
              </div>
              
              {/* Extras Toggles */}
              <div className="flex gap-2 mb-4 overflow-x-auto custom-scrollbar pb-2">
                {['Wide', 'No Ball', 'Leg Bye', 'Bye'].map(ext => (
                  <button
                    key={ext}
                    onClick={() => setActiveExtra(activeExtra === ext ? null : ext)}
                    className={`whitespace-nowrap px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                      activeExtra === ext ? 'bg-primary text-black' : 'bg-[#1e293b] text-slate-400 border border-[#334155] hover:text-white'
                    }`}
                  >
                    {ext}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-3 mb-4">
                {[0, 1, 2, 3, 4, 6].map((run) => (
                  <button
                    key={run}
                    onClick={() => addRuns(run)}
                    className={`py-4 rounded-xl font-bold text-xl transition-all active:scale-95 ${
                      run === 4 || run === 6 
                      ? 'bg-primary text-black shadow-lg shadow-primary/20 col-span-2' 
                      : 'bg-[#1e293b] text-white hover:bg-slate-700 border border-[#334155]'
                    }`}
                  >
                    {run}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setShowWicketModal(true)}
                className="w-full py-4 bg-red-500 hover:bg-red-600 text-white font-bold text-xl rounded-xl transition-all active:scale-95 shadow-lg shadow-red-500/20"
              >
                Wicket!
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// -------------------------------------------------------------
// POST-MATCH SUMMARY COMPONENT
// -------------------------------------------------------------
function MatchSummaryView({ match, scorecard }: { match: any, scorecard: any }) {
  const getPlayerName = (id: string, xi: any[]) => {
    if (!id) return 'Unknown';
    const player = xi.find(p => p._id === id);
    return player ? player.name : 'Unknown';
  };

  const calculateAwards = () => {
    let bestBatsman: any = null;
    let maxBattingPoints = -1;
    let bestBowler: any = null;
    let maxWickets = -1;
    let minRunsConceded = 9999;
    let playerOfTheMatch: any = null;
    let maxPoints = -1;
  
    const allPlayers = [...match.playingXIA, ...match.playingXIB];
    
    allPlayers.forEach(p => {
      let runs = 0;
      let battingPoints = 0;
      let wickets = 0;
      let runsConceded = 0;
      let hasBowled = false;
      
      ['teamA', 'teamB'].forEach(team => {
        const bStat = scorecard[team].battingStats.find((s: any) => s.playerId === p._id || s.playerId._id === p._id);
        if (bStat) {
          runs += bStat.runs;
          battingPoints += (bStat.runs * 1) + (bStat.fours * 1) + (bStat.sixes * 2);
        }
        
        const bwStat = scorecard[team].bowlingStats.find((s: any) => s.playerId === p._id || s.playerId._id === p._id);
        if (bwStat && (bwStat.overs > 0 || bwStat.balls > 0)) {
          wickets += bwStat.wickets;
          runsConceded += bwStat.runs;
          hasBowled = true;
        }
      });
  
      if (battingPoints > maxBattingPoints) {
        maxBattingPoints = battingPoints;
        bestBatsman = { ...p, stat: `${battingPoints} pts` };
      }
      if (hasBowled) {
        if (wickets > maxWickets || (wickets === maxWickets && runsConceded < minRunsConceded)) {
          maxWickets = wickets;
          minRunsConceded = runsConceded;
          bestBowler = { ...p, stat: `${wickets}/${runsConceded}` };
        }
      }
      
      const points = (runs * 1) + (wickets * 25);
      if (points > maxPoints) {
        maxPoints = points;
        playerOfTheMatch = { ...p, stat: `${points} pts` };
      }
    });
  
    return { bestBatsman, bestBowler, playerOfTheMatch };
  };

  const awards = calculateAwards();

  const isTie = scorecard.teamA.runs === scorecard.teamB.runs;
  let winnerText = "Match Tied";
  if (!isTie) {
     const chasingTeamId = scorecard.battingTeam;
     const chasingTeamObj = chasingTeamId === match.teamA._id ? scorecard.teamA : scorecard.teamB;
     const defendingTeamObj = chasingTeamId === match.teamA._id ? scorecard.teamB : scorecard.teamA;
     const chasingTeamName = chasingTeamId === match.teamA._id ? match.teamA.name : match.teamB.name;
     const defendingTeamName = chasingTeamId === match.teamA._id ? match.teamB.name : match.teamA.name;

     if (chasingTeamObj.runs > defendingTeamObj.runs) {
        winnerText = `${chasingTeamName} won by ${10 - chasingTeamObj.wickets} wickets`;
     } else {
        winnerText = `${defendingTeamName} won by ${defendingTeamObj.runs - chasingTeamObj.runs} runs`;
     }
  }

  const renderInningsTable = (battingTeamObj: any, bowlingTeamObj: any, battingXI: any[], bowlingXI: any[], name: string) => (
    <div className="bg-[#1e293b] rounded-3xl border border-[#334155] overflow-hidden mb-6">
      <div className="bg-[#0f172a] p-3 md:p-4 flex justify-between items-center border-b border-[#334155]">
        <h3 className="text-white font-bold">{name} Innings</h3>
        <span className="text-white font-mono font-bold text-lg">{battingTeamObj.runs}/{battingTeamObj.wickets} <span className="text-xs text-slate-400 font-normal">({battingTeamObj.overs}.{battingTeamObj.balls})</span></span>
      </div>
      <div className="p-3 md:p-4 overflow-x-auto custom-scrollbar">
        <div className="flex justify-between text-[10px] md:text-xs text-slate-500 font-bold uppercase tracking-wider mb-2 px-2 min-w-[250px]">
          <span>Batter</span>
          <span className="flex gap-2 md:gap-4 w-24 md:w-32 justify-end"><span>R</span><span>B</span><span>4s</span><span>6s</span></span>
        </div>
        <div className="divide-y divide-[#334155]/50 min-w-[250px]">
          {battingTeamObj.battingStats.map((stat: any) => {
            const isBattingAtEnd = stat.playerId === scorecard.striker || stat.playerId === scorecard.nonStriker || stat.playerId._id === scorecard.striker || stat.playerId._id === scorecard.nonStriker;
            if (!stat.out && !isBattingAtEnd && stat.balls === 0 && stat.outStatus === 'not out') return null; // DNB
            return (
              <div key={stat.playerId._id || stat.playerId} className="py-2 px-2 flex justify-between items-center text-sm">
                <div>
                  <div className="text-white font-medium text-xs md:text-sm">{getPlayerName(stat.playerId._id || stat.playerId, battingXI)}</div>
                  <div className="text-slate-500 text-[10px] md:text-xs mt-0.5">{stat.outStatus.trim()}</div>
                </div>
                <div className="flex gap-2 md:gap-4 w-24 md:w-32 justify-end font-mono text-xs md:text-sm">
                  <span className="font-bold text-white w-5 md:w-6 text-right">{stat.runs}</span>
                  <span className="text-slate-400 w-5 md:w-6 text-right">{stat.balls}</span>
                  <span className="text-slate-400 w-4 text-right">{stat.fours}</span>
                  <span className="text-slate-400 w-4 text-right">{stat.sixes}</span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-4 pt-4 border-t border-[#334155] text-xs md:text-sm flex flex-col md:flex-row justify-between px-2 gap-2 min-w-[250px]">
          <span className="text-slate-400">Extras</span>
          <span className="font-bold text-white">{(battingTeamObj.extras.wides + battingTeamObj.extras.noBalls + battingTeamObj.extras.legByes + battingTeamObj.extras.byes)} <span className="font-normal text-[10px] md:text-xs text-slate-500">(W {battingTeamObj.extras.wides}, NB {battingTeamObj.extras.noBalls}, LB {battingTeamObj.extras.legByes}, B {battingTeamObj.extras.byes})</span></span>
        </div>
      </div>
      
      <div className="bg-[#0f172a] p-3 md:p-4 border-t border-[#334155] overflow-x-auto custom-scrollbar">
        <div className="flex justify-between text-[10px] md:text-xs text-slate-500 font-bold uppercase tracking-wider mb-2 px-2 min-w-[250px]">
          <span>Bowler</span>
          <span className="flex gap-2 md:gap-4 w-24 md:w-32 justify-end"><span>O</span><span>M</span><span>R</span><span>W</span></span>
        </div>
        <div className="divide-y divide-[#334155]/50 min-w-[250px]">
          {bowlingTeamObj.bowlingStats.map((stat: any) => {
            if (stat.overs === 0 && stat.balls === 0) return null;
            return (
              <div key={stat.playerId._id || stat.playerId} className="py-2 px-2 flex justify-between items-center text-sm">
                <div className="text-white font-medium text-xs md:text-sm">{getPlayerName(stat.playerId._id || stat.playerId, bowlingXI)}</div>
                <div className="flex gap-2 md:gap-4 w-24 md:w-32 justify-end font-mono text-xs md:text-sm">
                  <span className="text-slate-400 w-5 md:w-6 text-right">{stat.overs}.{stat.balls}</span>
                  <span className="text-slate-400 w-4 text-right">{stat.maidens}</span>
                  <span className="text-slate-400 w-5 md:w-6 text-right">{stat.runs}</span>
                  <span className="font-bold text-white w-4 text-right">{stat.wickets}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen p-2 md:p-8 max-w-2xl mx-auto animate-in fade-in">
      {/* Hero */}
      <div className="text-center py-8 md:py-12">
        <Trophy className="w-16 h-16 md:w-20 md:h-20 text-yellow-500 mx-auto mb-4 md:mb-6" />
        <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-2 px-2">{winnerText}</h1>
        <p className="text-slate-400 text-sm md:text-lg">Match Completed</p>
      </div>

      {/* Awards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4 mb-8">
        <div className="col-span-2 md:col-span-1 bg-gradient-to-br from-yellow-500/20 to-yellow-600/5 border border-yellow-500/30 p-4 rounded-3xl text-center">
          <Star className="w-6 h-6 md:w-8 md:h-8 text-yellow-500 mx-auto mb-2" />
          <h3 className="text-[10px] md:text-xs font-bold text-yellow-500/70 uppercase tracking-widest mb-1">Player of the Match</h3>
          <p className="text-white font-bold text-sm md:text-lg">{awards.playerOfTheMatch?.name}</p>
          <p className="text-yellow-500 text-xs md:text-sm font-mono">{awards.playerOfTheMatch?.stat}</p>
        </div>
        <div className="bg-[#1e293b] border border-[#334155] p-3 md:p-4 rounded-3xl text-center">
          <Target className="w-6 h-6 md:w-8 md:h-8 text-primary mx-auto mb-2" />
          <h3 className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Best Batsman</h3>
          <p className="text-white font-bold text-sm md:text-lg">{awards.bestBatsman?.name}</p>
          <p className="text-slate-400 text-xs md:text-sm font-mono">{awards.bestBatsman?.stat}</p>
        </div>
        <div className="bg-[#1e293b] border border-[#334155] p-3 md:p-4 rounded-3xl text-center">
          <Shield className="w-6 h-6 md:w-8 md:h-8 text-accent mx-auto mb-2" />
          <h3 className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Best Bowler</h3>
          <p className="text-white font-bold text-sm md:text-lg">{awards.bestBowler?.name}</p>
          <p className="text-slate-400 text-xs md:text-sm font-mono">{awards.bestBowler?.stat}</p>
        </div>
      </div>

      {/* Scorecards */}
      <h2 className="text-xl md:text-2xl font-bold text-white mb-4 md:mb-6 px-2">Final Scorecard</h2>
      {renderInningsTable(scorecard.teamA, scorecard.teamB, match.playingXIA, match.playingXIB, match.teamA.name)}
      {renderInningsTable(scorecard.teamB, scorecard.teamA, match.playingXIB, match.playingXIA, match.teamB.name)}
    </div>
  );
}
