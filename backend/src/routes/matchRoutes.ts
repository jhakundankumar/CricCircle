import express from 'express';
import { createMatch, getMatch, updateMatch, getMyMatches } from '../controllers/matchController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.post('/', protect, createMatch);
router.get('/my-matches', protect, getMyMatches);
router.get('/:id', getMatch);
router.put('/:id', protect, updateMatch);

export default router;
