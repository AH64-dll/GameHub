import { useState, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { addComment, deleteComment, voteComment } from '../api/commentsApi';
import VoteButtons from './VoteButtons';
import './CommentItem.css';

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

const CommentItem = memo(function CommentItem({ comment, postId, currentUserId, depth = 0 }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replies, setReplies] = useState(comment.replies || []);
  const [isDeleted, setIsDeleted] = useState(false);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { navigate('/login'); return; }
    if (!replyText.trim()) return;
    try {
      const newComment = await addComment({ postId, parentCommentId: comment.id, content: replyText });
      setReplies(prev => [...prev, newComment]);
      setReplyText('');
      setShowReply(false);
    } catch (err) {
      console.error('Failed to add reply:', err);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteComment(comment.id);
      setIsDeleted(true);
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  if (isDeleted) return null;

  return (
    <div className={`comment-item ${depth > 0 ? 'comment-nested' : ''}`} style={{ marginLeft: depth * 20 }}>
      <div className="comment-body">
        <div className="comment-meta">
          <span className="comment-author">{comment.username}</span>
          <span className="comment-time">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="comment-content">{comment.content}</p>
        <div className="comment-actions">
          <VoteButtons
            score={comment.score}
            userVote={comment.userVote}
            onVote={(voteType) => voteComment(comment.id, voteType)}
          />
          <button className="comment-reply-btn" onClick={() => setShowReply(!showReply)} aria-label="Reply to comment">
            Reply
          </button>
          {currentUserId === comment.userId && (
            <button className="comment-delete-btn" onClick={handleDelete} aria-label="Delete comment">
              Delete
            </button>
          )}
        </div>
      </div>

      {showReply && (
        <form className="reply-form" onSubmit={handleReply}>
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply…"
            rows={2}
            required
            aria-label="Write a reply"
          />
          <div className="reply-form-actions">
            <button type="submit" className="reply-submit">Reply</button>
            <button type="button" className="reply-cancel" onClick={() => { setShowReply(false); setReplyText(''); }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {replies.map(reply => (
        <CommentItem
          key={reply.id}
          comment={reply}
          postId={postId}
          currentUserId={currentUserId}
          depth={depth + 1}
        />
      ))}
    </div>
  );
});

export default CommentItem;
