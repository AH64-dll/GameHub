import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import VoteButtons from './VoteButtons';
import CommentItem from './CommentItem';
import { votePost } from '../api/postsApi';
import { getCommentsByPost, addComment } from '../api/commentsApi';
import { useAuth } from '../context/AuthContext';
import './PostCard.css';

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function getInitials(name) {
  return name ? name[0].toUpperCase() : '?';
}

export default function PostCard({ post }) {
  const { isAuthenticated } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [commentsError, setCommentsError] = useState('');

  useEffect(() => {
    if (!showComments) return;
    let cancelled = false;
    setCommentsLoading(true);
    setCommentsError('');
    getCommentsByPost(post.id)
      .then(data => { if (!cancelled) setComments(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setCommentsError('Failed to load comments.'); })
      .finally(() => { if (!cancelled) setCommentsLoading(false); });
    return () => { cancelled = true; };
  }, [showComments, post.id]);

  if (!post) return null;
  const isEdited = !!post.updatedAt;

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    if (!commentText.trim()) return;
    setCommenting(true);
    try {
      const newComment = await addComment({ postId: post.id, content: commentText });
      setComments(prev => [...prev, newComment]);
      post.commentCount = (post.commentCount || 0) + 1;
      setCommentText('');
    } catch {
      setCommentsError('Failed to post comment.');
    } finally {
      setCommenting(false);
    }
  };

  return (
    <article className="post-card">
      <div className="post-card-content">
        <div className="post-card-meta">
          <Link to={`/profile/${post.username}`} className="post-card-author-row">
            {post.profilePictureUrl ? (
              <img src={post.profilePictureUrl} alt="" className="post-card-avatar" />
            ) : (
              <span className="post-card-avatar post-card-avatar--initials">{getInitials(post.username)}</span>
            )}
            <span className="post-card-author">{post.username}</span>
          </Link>
          <span className="post-card-time">{timeAgo(post.createdAt)}</span>
          {isEdited && <span className="post-card-edited">edited</span>}
          {post.gameTitle && (
            <Link to={`/feed?gameId=${post.gameId}`} className="post-card-game">
              {post.gameTitle}
            </Link>
          )}
        </div>
        <Link to={`/posts/${post.id}`} className="post-card-title">
          {post.title}
        </Link>
        <p className="post-card-preview">{post.contentPreview}</p>
        <div className="post-card-footer">
          <VoteButtons
            score={post.score}
            userVote={post.userVote}
            onVote={(voteType) => votePost(post.id, voteType)}
          />
          <span
            className="post-card-comments"
            onClick={() => setShowComments(prev => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowComments(prev => !prev); } }}
            aria-expanded={showComments}
          >
            {post.commentCount} comments
          </span>
        </div>
      </div>
      {showComments && (
        <div className="post-card-comments-section">
          {commentsError && <p className="post-card-comments-error" role="alert">{commentsError}</p>}
          <div className="post-card-comment-input-wrapper">
            <form className="post-card-comment-form" onSubmit={handleCommentSubmit}>
              <input
                className="post-card-comment-input"
                type="text"
                placeholder="Write a comment…"
                aria-label="Write a comment"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                disabled={commenting}
              />
              <button type="submit" className="post-card-comment-submit" disabled={commenting || !commentText.trim()}>
                {commenting ? '…' : 'Post'}
              </button>
            </form>
          </div>
          <div className="post-card-comments-list">
            {commentsLoading ? (
              <p className="post-card-comments-placeholder">Loading comments…</p>
            ) : comments.length === 0 ? (
              <p className="post-card-comments-placeholder">No comments yet. Be the first to share your thoughts!</p>
            ) : (
              comments.map(c => (
                <CommentItem key={c.id} comment={c} postId={post.id} />
              ))
            )}
          </div>
        </div>
      )}
    </article>
  );
}
