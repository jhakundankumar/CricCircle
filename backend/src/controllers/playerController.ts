import { Request, Response } from 'express';
import Player from '../models/Player';
import User from '../models/User';

// @desc    Create a temp player
// @route   POST /api/players/temp
// @access  Private
export const createTempPlayer = async (req: any, res: Response): Promise<void> => {
  const { name, battingStyle, bowlingStyle } = req.body;

  try {
    // Create a dummy user for the temp player
    const tempUser = await User.create({
      name,
      isTemp: true,
    });

    // Create the player profile
    const player = await Player.create({
      user: tempUser._id,
      battingStyle,
      bowlingStyle,
    });

    const populatedPlayer = await Player.findById(player._id).populate('user', 'name avatar isTemp');

    res.status(201).json(populatedPlayer);
  } catch (error: any) {
    console.error('Error creating temp player:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get player stats/profile
// @route   GET /api/players/:id
// @access  Public
export const getPlayerProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const player = await Player.findById(req.params.id).populate('user', 'name avatar isTemp');
    
    if (!player) {
      // If we don't find a player profile by Player._id, maybe they passed User._id?
      // Let's try searching by user ID
      const playerByUser = await Player.findOne({ user: req.params.id }).populate('user', 'name avatar isTemp');
      if (playerByUser) {
         res.status(200).json(playerByUser);
         return;
      }

      res.status(404).json({ message: 'Player not found' });
      return;
    }

    res.status(200).json(player);
  } catch (error: any) {
    console.error('Error fetching player:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
