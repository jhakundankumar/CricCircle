import express from 'express';
import { createPost, getFeed, likePost } from '../controllers/postController';
import { protect } from '../middleware/auth';

const router = express.Router();

router.post('/', protect, createPost);
router.get('/', getFeed);
router.put('/:id/like', protect, likePost);

export default router;
