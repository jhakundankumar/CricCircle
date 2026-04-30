/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageCircle, Share2, Send, Activity } from 'lucide-react';
import Link from 'next/link';

export default function SocialFeed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchFeed();
  }, []);

  const fetchFeed = async () => {
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/posts`);
      setPosts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !user) return;

    setSubmitting(true);
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/posts`, { content }, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setPosts([res.data, ...posts]);
      setContent('');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!user) return;
    try {
      // Optimistic update
      const updatedPosts = posts.map(post => {
        if (post._id === postId) {
          const hasLiked = post.likes.includes(user._id);
          const newLikes = hasLiked 
            ? post.likes.filter((id: string) => id !== user._id)
            : [...post.likes, user._id];
          return { ...post, likes: newLikes };
        }
        return post;
      });
      setPosts(updatedPosts);

      await axios.put(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}`}/api/posts/${postId}/like`, {}, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
    } catch (err) {
      console.error(err);
      fetchFeed(); // Revert on failure
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading feed...</div>;

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-2xl mx-auto">
      
      {/* Create Post Area */}
      {user && (
        <div className="bg-[#1e293b] p-4 rounded-3xl border border-[#334155] shadow-xl mb-8">
          <form onSubmit={handlePost}>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your cricket mind? Share an update!"
              className="w-full bg-transparent text-white placeholder-slate-500 resize-none outline-none text-lg p-2 min-h-[80px]"
            />
            <div className="flex justify-between items-center mt-4 pt-4 border-t border-[#334155]">
              <div className="flex gap-4 text-primary">
                <button type="button" className="p-2 hover:bg-[#0f172a] rounded-full transition-colors">
                  <Activity className="w-5 h-5" />
                </button>
              </div>
              <button
                type="submit"
                disabled={submitting || !content.trim()}
                className="bg-primary text-black font-bold px-6 py-2 rounded-full hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="w-4 h-4" /> Post
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Feed Area */}
      <div className="space-y-6">
        {posts.map(post => {
          const hasLiked = user && post.likes.includes(user._id);
          
          return (
            <div key={post._id} className="bg-[#1e293b] rounded-3xl border border-[#334155] overflow-hidden">
              {/* Post Header */}
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-tr from-primary to-accent rounded-full p-[2px]">
                    <div className="w-full h-full bg-[#0f172a] rounded-full flex items-center justify-center font-bold text-white text-xs overflow-hidden">
                      {post.author.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={post.author.avatar} alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        post.author.name.substring(0, 2).toUpperCase()
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-sm hover:underline cursor-pointer">
                      <Link href={`/players/${post.author._id}`}>{post.author.name}</Link>
                    </h3>
                    <p className="text-slate-500 text-xs">
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Post Content */}
              <div className="px-4 pb-2">
                <p className="text-slate-200 text-[15px] whitespace-pre-wrap">{post.content}</p>
              </div>

              {/* Match Highlight Attachment (If Any) */}
              {post.matchRef && (
                <div className="mx-4 mt-2 mb-4 p-4 rounded-2xl bg-gradient-to-r from-[#0f172a] to-slate-900 border border-slate-800 cursor-pointer hover:border-primary/50 transition-colors">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-primary font-bold uppercase tracking-wider">Match Update</span>
                    <span className="text-xs text-slate-500">View Live</span>
                  </div>
                  <div className="flex justify-between items-center text-white font-bold">
                    <span>{post.matchRef.teamA.name}</span>
                    <span className="text-slate-500 text-sm font-normal">vs</span>
                    <span>{post.matchRef.teamB.name}</span>
                  </div>
                </div>
              )}

              {/* Action Bar */}
              <div className="px-4 py-3 border-t border-[#334155] flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <button 
                    onClick={() => handleLike(post._id)}
                    className="flex items-center gap-2 group transition-colors"
                  >
                    <Heart className={`w-6 h-6 transition-transform group-hover:scale-110 group-active:scale-90 ${hasLiked ? 'fill-red-500 text-red-500' : 'text-slate-400 group-hover:text-red-500'}`} />
                    <span className={`text-sm font-medium ${hasLiked ? 'text-red-500' : 'text-slate-400'}`}>
                      {post.likes.length}
                    </span>
                  </button>
                  <button className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors group">
                    <MessageCircle className="w-6 h-6 group-hover:-scale-x-100 transition-transform" />
                  </button>
                  <button className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors group">
                    <Share2 className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {posts.length === 0 && !loading && (
         <div className="text-center p-12 text-slate-500 border border-[#334155] rounded-3xl bg-[#1e293b]/50">
           No posts yet. Be the first to share an update!
         </div>
      )}
    </div>
  );
}
