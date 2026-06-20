import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getPostById, deletePost, votePost } from '../api/postsApi';
import { getCommentsByPost, addComment } from '../api/commentsApi';
import VoteButtons from '../components/VoteButtons';
import CommentItem from '../components/CommentItem';
import Spinner from '../components/Spinner';
import './PostDetailsPage.css';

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

export default function PostDetailsPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      getPostById(id),
      getCommentsByPost(id),
    ])
      .then(([postData, commentsData]) => {
        if (cancelled) return;
        setPost(postData);
        setComments(Array.isArray(commentsData) ? commentsData : []);
      })
      .catch(err => {
        if (cancelled) return;
        if (err.response?.status === 404) setNotFound(true);
        else setError('Failed to load post.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(id);
      navigate('/feed');
    } catch { setError('Failed to delete post.'); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { navigate('/login'); return; }
    if (!commentText.trim()) return;
    setCommenting(true);
    try {
      const newComment = await addComment({ postId: parseInt(id, 10), content: commentText });
      setComments(prev => [...prev, newComment]);
      setPost(prev => prev ? { ...prev, commentCount: (prev.commentCount || 0) + 1 } : prev);
      setCommentText('');
    } catch { setError('Failed to add comment.'); }
    finally { setCommenting(false); }
  };

  if (loading) return <div className="post-details-page"><Spinner /></div>;
  if (notFound) return <div className="post-details-page"><p>Post not found. <Link to="/feed">Back to feed</Link></p></div>;
  if (error) return <div className="post-details-page"><p className="error">{error}</p></div>;
  if (!post) return null;

  const isOwner = user?.userId === post.userId;
  const isEdited = !!post.updatedAt;

  return (
    <div className="post-details-page">
      <div className="post-details-container">
        <Link to="/feed" className="back-link">← Back to feed</Link>

        <article className="post-details">
          <div className="post-details-body">
            <div className="post-details-meta">
              <Link to={`/profile/${post.username ?? 'unknown'}`} className="post-details-author-row">
                {post.profilePictureUrl ? (
                  <img src={post.profilePictureUrl} alt="" className="post-details-avatar" />
                ) : (
                  <span className="post-details-avatar post-details-avatar--initials">{getInitials(post.username)}</span>
                )}
                <span>{post.username ?? 'Unknown'}</span>
              </Link>
              <span className="post-details-time-sep">·</span>
              <span>{timeAgo(post.createdAt)}</span>
              {isEdited && <span className="post-details-edited">· edited</span>}
              {post.gameTitle && (
                <Link to={`/feed?gameId=${post.gameId}`} className="post-game-tag">
                  {post.gameTitle}
                </Link>
              )}
            </div>

            <h1 className="post-details-title">{post.title}</h1>
            <div className="post-details-content">{post.content}</div>

            <div className="post-details-footer">
              <VoteButtons
                score={post.score}
                userVote={post.userVote}
                onVote={(voteType) => votePost(post.id, voteType)}
              />
            </div>

            {isOwner && (
              <div className="post-details-owner-actions">
                <button className="btn-delete" onClick={handleDelete} aria-label="Delete post">Delete</button>
              </div>
            )}
          </div>
        </article>

        <section className="comments-section">
          <h2>{post.commentCount} Comments</h2>

          {isAuthenticated ? (
            <form className="comment-form" onSubmit={handleComment}>
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                rows={3}
                required
                aria-label="Write a comment"
              />
              <button type="submit" className="submit-btn" disabled={commenting}>
                {commenting ? 'Posting…' : 'Comment'}
              </button>
            </form>
          ) : (
            <p className="comment-login-prompt">
              <Link to="/login">Sign in</Link> to leave a comment.
            </p>
          )}

          <div className="comments-tree">
            {comments.map(comment => (
              <CommentItem
                key={comment.id}
                comment={comment}
                postId={post.id}
                currentUserId={user?.userId}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
