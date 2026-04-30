import { Request, Response } from 'express';
import Team from '../models/Team';

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private
export const createTeam = async (req: any, res: Response): Promise<void> => {
  const { name, logo } = req.body;

  try {
    const team = await Team.create({
      name,
      logo,
      createdBy: req.user._id,
      players: [req.user._id], // Creator is added to squad by default
    });

    res.status(201).json(team);
  } catch (error: any) {
    console.error('Error creating team:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user's teams
// @route   GET /api/teams/my-teams
// @access  Private
export const getMyTeams = async (req: any, res: Response): Promise<void> => {
  try {
    const teams = await Team.find({ players: req.user._id });
    res.status(200).json(teams);
  } catch (error: any) {
    console.error('Error fetching teams:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all teams
// @route   GET /api/teams
// @access  Public
export const getAllTeams = async (req: Request, res: Response): Promise<void> => {
  try {
    const teams = await Team.find().select('name logo players').populate('players', 'name');
    res.status(200).json(teams);
  } catch (error: any) {
    console.error('Error fetching all teams:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get team by ID
// @route   GET /api/teams/:id
// @access  Public
export const getTeamById = async (req: Request, res: Response): Promise<void> => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('createdBy', 'name')
      .populate('players', 'name avatar isTemp');

    if (!team) {
      res.status(404).json({ message: 'Team not found' });
      return;
    }

    res.status(200).json(team);
  } catch (error: any) {
    console.error('Error fetching team:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add player to team
// @route   POST /api/teams/:id/players
// @access  Private
export const addPlayerToTeam = async (req: any, res: Response): Promise<void> => {
  const { playerId } = req.body; // Expects User._id

  try {
    const team = await Team.findById(req.params.id);

    if (!team) {
      res.status(404).json({ message: 'Team not found' });
      return;
    }

    // Only creator can add players for MVP
    if (team.createdBy.toString() !== req.user._id.toString()) {
      res.status(401).json({ message: 'Not authorized to manage this team' });
      return;
    }

    if (team.players.includes(playerId)) {
      res.status(400).json({ message: 'Player already in team' });
      return;
    }

    team.players.push(playerId);
    await team.save();

    res.status(200).json({ message: 'Player added to team', team });
  } catch (error: any) {
    console.error('Error adding player:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
