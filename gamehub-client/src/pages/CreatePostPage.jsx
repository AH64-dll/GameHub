import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPost } from '../api/postsApi';
import GamePicker from '../components/GamePicker';
import './CreatePostPage.css';

export default function CreatePostPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [gameId, setGameId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const post = await createPost({
        title,
        content,
        gameId: gameId || null,
      });
      navigate(`/posts/${post.id}`);
    } catch (err) {
      if (err.response?.status === 400) {
        setError('Please check your post details.');
      } else {
        setError('Something went wrong.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="create-post-page">
      <div className="create-post-container">
        <h1>Create Post</h1>

        <form onSubmit={handleSubmit} className="create-post-form">
          {error && <p className="form-error">{error}</p>}

          <div className="form-field">
            <label htmlFor="post-title">Title</label>
            <input
              id="post-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={3}
              maxLength={300}
              placeholder="What's on your mind?"
            />
          </div>

          <div className="form-field">
            <label htmlFor="post-content">Content</label>
            <textarea
              id="post-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              rows={8}
              placeholder="Share your thoughts…"
            />
          </div>

          <div className="form-field">
            <label htmlFor="post-game">Link to a game (optional)</label>
            <GamePicker value={gameId} onChange={setGameId} />
          </div>

          <button type="submit" className="submit-btn" disabled={submitting}>
            {submitting ? 'Posting…' : 'Post'}
          </button>
        </form>
      </div>
    </div>
  );
}
