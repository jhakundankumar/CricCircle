import { Request, Response } from 'express';
import Match from '../models/Match';
import Team from '../models/Team';

// @desc    Create a new match (Advanced Engine)
// @route   POST /api/matches
// @access  Private
export const createMatch = async (req: any, res: Response): Promise<void> => {
  const { teamAId, teamBId, playingXIA, playingXIB, format, overs, tossWinner, tossDecision, scheduledDate } = req.body;

  try {
    // Advanced Scorecard Structure with Extras & Wickets
    const initialScorecard = {
      teamA: { 
        runs: 0, wickets: 0, overs: 0, balls: 0,
        extras: { wides: 0, noBalls: 0, legByes: 0, byes: 0 },
        battingStats: playingXIA.map((playerId: string) => ({ playerId, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, outStatus: 'not out' })),
        bowlingStats: playingXIA.map((playerId: string) => ({ playerId, overs: 0, balls: 0, maidens: 0, runs: 0, wickets: 0 })),
      },
      teamB: { 
        runs: 0, wickets: 0, overs: 0, balls: 0,
        extras: { wides: 0, noBalls: 0, legByes: 0, byes: 0 },
        battingStats: playingXIB.map((playerId: string) => ({ playerId, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, outStatus: 'not out' })),
        bowlingStats: playingXIB.map((playerId: string) => ({ playerId, overs: 0, balls: 0, maidens: 0, runs: 0, wickets: 0 })),
      },
      currentInnings: 1,
      target: 0,
      battingTeam: tossWinner === teamAId ? (tossDecision === 'bat' ? teamAId : teamBId) : (tossDecision === 'bat' ? teamBId : teamAId),
      striker: null,
      nonStriker: null,
      currentBowler: null,
      timeline: [] // ball by ball history
    };

    const match = await Match.create({
      teamA: teamAId,
      teamB: teamBId,
      playingXIA,
      playingXIB,
      format,
      overs,
      tossWinner,
      tossDecision,
      status: scheduledDate ? 'scheduled' : 'live',
      scheduledDate,
      scorer: req.user._id,
      scorecard: initialScorecard
    });

    const populatedMatch = await Match.findById(match._id)
      .populate('teamA teamB', 'name')
      .populate('playingXIA playingXIB', 'name avatar');

    res.status(201).json(populatedMatch);
  } catch (error: any) {
    console.error('Error creating match:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get match by ID
// @route   GET /api/matches/:id
// @access  Public
export const getMatch = async (req: Request, res: Response): Promise<void> => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('teamA teamB', 'name logo')
      .populate('scorer', 'name')
      .populate('playingXIA playingXIB', 'name avatar isTemp')
      .populate('scorecard.teamA.battingStats.playerId scorecard.teamA.bowlingStats.playerId scorecard.teamB.battingStats.playerId scorecard.teamB.bowlingStats.playerId', 'name');
      
    if (!match) {
      res.status(404).json({ message: 'Match not found' });
      return;
    }
    
    res.status(200).json(match);
  } catch (error: any) {
    console.error('Error fetching match:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update match status/scorecard
// @route   PUT /api/matches/:id
// @access  Private
export const updateMatch = async (req: any, res: Response): Promise<void> => {
  const { status, scorecard } = req.body;

  try {
    const match = await Match.findById(req.params.id);

    if (!match) {
      res.status(404).json({ message: 'Match not found' });
      return;
    }

    if (match.scorer.toString() !== req.user._id.toString()) {
      res.status(401).json({ message: 'Not authorized to update this match' });
      return;
    }

    if (status) match.status = status;
    if (scorecard) match.scorecard = scorecard;

    await match.save();

    res.status(200).json(match);
  } catch (error: any) {
    console.error('Error updating match:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user's matches (scorer or player)
// @route   GET /api/matches/my-matches
// @access  Private
export const getMyMatches = async (req: any, res: Response): Promise<void> => {
  try {
    const teams = await Team.find({ players: req.user._id }).select('_id');
    const teamIds = teams.map(t => t._id);

    const matches = await Match.find({
      $or: [
        { scorer: req.user._id },
        { teamA: { $in: teamIds } },
        { teamB: { $in: teamIds } }
      ]
    }).populate('teamA teamB', 'name logo').sort({ createdAt: -1 });

    res.status(200).json(matches);
  } catch (error: any) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
