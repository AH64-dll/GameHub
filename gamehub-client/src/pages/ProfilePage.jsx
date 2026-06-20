import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getProfileByUsername } from '../api/profileApi';
import { sendFriendRequest, cancelFriendRequest, removeFriend } from '../api/friendsApi';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import GameCard from '../components/GameCard';
import PostCard from '../components/PostCard';
import { PostSkeleton } from '../components/Skeleton';
import './ProfilePage.css';

export default function ProfilePage() {
  const { username } = useParams();
  const { user } = useAuth();
  const { favoriteIds } = useFavorites();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [friendAction, setFriendAction] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getProfileByUsername(username)
      .then(data => { if (!cancelled) setProfile(data); })
      .catch(() => { if (!cancelled) setError('User not found.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [username]);

  const isOwnProfile = user && profile && user.userId === profile.id;

  const handleFriendAction = async (action) => {
    if (!profile) return;
    setFriendAction('loading');
    try {
      if (action === 'add') await sendFriendRequest(profile.id);
      else if (action === 'cancel') await cancelFriendRequest(profile.id);
      else if (action === 'remove') await removeFriend(profile.id);
      const data = await getProfileByUsername(username);
      setProfile(data);
    } catch {
      setFriendAction('error');
    } finally {
      setFriendAction('');
    }
  };

  const handleMessage = () => {
    navigate(`/messages?user=${profile.id}`);
  };

  const renderFriendBtn = () => {
    if (!user || isOwnProfile || !profile) return null;

    if (profile.friendshipStatus === 'friends') {
      return (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="profile-friend-btn" onClick={handleMessage} aria-label="Send message to friend">
            Message
          </button>
          <button className="profile-friend-btn profile-friend-btn--outline" onClick={() => handleFriendAction('remove')} disabled={friendAction === 'loading'} aria-label="Remove friend">
            {friendAction === 'loading' ? '…' : 'Remove Friend'}
          </button>
        </div>
      );
    }
    if (profile.friendshipStatus === 'requested') {
      return (
        <button className="profile-friend-btn profile-friend-btn--outline" onClick={() => handleFriendAction('cancel')} disabled={friendAction === 'loading'} aria-label="Cancel friend request">
          {friendAction === 'loading' ? '…' : 'Cancel Request'}
        </button>
      );
    }
    if (profile.friendshipStatus === 'pending') {
      return <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Pending response</span>;
    }
    return (
      <button className="profile-friend-btn" onClick={() => handleFriendAction('add')} disabled={friendAction === 'loading'} aria-label="Add friend">
        {friendAction === 'loading' ? '…' : 'Add Friend'}
      </button>
    );
  };

  return (
    <main className="profile-page">
      <div className="profile-container">
        {loading && (
          <>
            <div className="skeleton-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="skeleton" style={{ width: '72px', height: '72px', borderRadius: '50%', flexShrink: 0 }} aria-hidden="true" />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: '40%', height: '1.2rem' }} aria-hidden="true" />
                <div className="skeleton" style={{ width: '30%', height: '0.85rem', marginTop: '0.4rem' }} aria-hidden="true" />
                <div className="skeleton" style={{ width: '60%', height: '0.85rem', marginTop: '0.4rem' }} aria-hidden="true" />
              </div>
            </div>
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </>
        )}
        {error && <p className="profile-error" role="alert">{error}</p>}

        {profile && (
          <>
            <div className="profile-banner" />
            <div className="profile-header">
              <div className="profile-card">
                <div className="profile-avatar-wrapper">
                  {profile.profilePictureUrl ? (
                    <img className="profile-avatar" src={profile.profilePictureUrl} alt={`${profile.username}'s avatar`} />
                  ) : (
                    <div className="profile-avatar-initial">{profile.username[0]?.toUpperCase()}</div>
                  )}
                </div>
                <h1 className="profile-name">{profile.username}</h1>
                <p className="profile-username">@{profile.username}</p>
                {profile.bio && <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.5, maxWidth: 400 }}>{profile.bio}</p>}
                <div className="profile-actions">
                  {renderFriendBtn()}
                </div>
                <div className="profile-stats">
                  <div className="profile-stat-card">
                    <div className="profile-stat-value">{profile.postCount}</div>
                    <div className="profile-stat-label">Posts</div>
                  </div>
                  <div className="profile-stat-card">
                    <div className="profile-stat-value">{profile.friendCount}</div>
                    <div className="profile-stat-label">Friends</div>
                  </div>
                  <div className="profile-stat-card">
                    <div className="profile-stat-value">{new Date(profile.createdAt).toLocaleDateString()}</div>
                    <div className="profile-stat-label">Joined</div>
                  </div>
                </div>
                {isOwnProfile && (
                  <Link to="/settings" style={{ display: 'inline-block', marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 600 }}>Edit profile</Link>
                )}
              </div>
            </div>

            <div className="profile-content">
              {profile.favoriteGames
                .filter(game => !isOwnProfile || favoriteIds.has(game.id))
                .length > 0 && (
                <section style={{ marginBottom: '2.5rem' }}>
                  <h2 className="profile-section-title">Favorite Games</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem' }}>
                    {profile.favoriteGames
                      .filter(game => !isOwnProfile || favoriteIds.has(game.id))
                      .map(game => (
                      <GameCard key={game.id} game={game} />
                    ))}
                  </div>
                </section>
              )}

              <section>
                <h2 className="profile-section-title">Recent Posts</h2>
                {profile.recentPosts.length === 0 ? (
                  <div className="profile-empty">
                    <span className="profile-empty-icon">📝</span>
                    <p className="profile-empty-text">No posts yet.</p>
                  </div>
                ) : (
                  <div className="profile-posts">
                    {profile.recentPosts.map(post => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
