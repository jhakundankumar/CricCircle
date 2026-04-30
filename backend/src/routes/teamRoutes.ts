import express from 'express';
import { createTeam, getMyTeams, getAllTeams, getTeamById, addPlayerToTeam } from '../controllers/teamController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.post('/', protect, createTeam);
router.get('/', getAllTeams);
router.get('/my-teams', protect, getMyTeams);
router.get('/:id', getTeamById);
router.post('/:id/players', protect, addPlayerToTeam);

export default router;
