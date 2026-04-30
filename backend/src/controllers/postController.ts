import { Request, Response } from 'express';
import Post from '../models/Post';

// @desc    Create a new post
// @route   POST /api/posts
// @access  Private
export const createPost = async (req: any, res: Response): Promise<void> => {
  const { content, matchRef } = req.body;

  try {
    const post = await Post.create({
      author: req.user._id,
      content,
      matchRef: matchRef || undefined,
    });

    const populatedPost = await Post.findById(post._id)
      .populate('author', 'name avatar')
      .populate({
        path: 'matchRef',
        populate: { path: 'teamA teamB', select: 'name' }
      });

    res.status(201).json(populatedPost);
  } catch (error: any) {
    console.error('Error creating post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get social feed (latest posts)
// @route   GET /api/posts
// @access  Public
export const getFeed = async (req: Request, res: Response): Promise<void> => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('author', 'name avatar')
      .populate({
        path: 'matchRef',
        populate: { path: 'teamA teamB', select: 'name' }
      });

    res.status(200).json(posts);
  } catch (error: any) {
    console.error('Error fetching feed:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Like or unlike a post
// @route   PUT /api/posts/:id/like
// @access  Private
export const likePost = async (req: any, res: Response): Promise<void> => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      res.status(404).json({ message: 'Post not found' });
      return;
    }

    const index = post.likes.indexOf(req.user._id);
    
    if (index === -1) {
      // Like
      post.likes.push(req.user._id);
    } else {
      // Unlike
      post.likes.splice(index, 1);
    }

    await post.save();
    res.status(200).json({ likes: post.likes });
  } catch (error: any) {
    console.error('Error liking post:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
