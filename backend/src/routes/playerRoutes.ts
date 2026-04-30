import express from 'express';
import { createTempPlayer, getPlayerProfile } from '../controllers/playerController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.post('/temp', protect, createTempPlayer);
router.get('/:id', getPlayerProfile);

export default router;
