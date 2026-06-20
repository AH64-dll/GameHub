import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { searchUsers, getFriends, sendFriendRequest, acceptFriendRequest, rejectFriendRequest, cancelFriendRequest, removeFriend } from '../api/friendsApi';
import { useAuth } from '../context/AuthContext';
import './FriendsPage.css';

function UserAvatar({ user }) {
  if (!user) return null;
  if (user.profilePictureUrl) {
    return <img className="user-avatar" src={user.profilePictureUrl} alt="" />;
  }
  return <div className="user-avatar-initial">{user.username?.[0]?.toUpperCase() || '?'}</div>;
}

export default function FriendsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionStatus, setActionStatus] = useState({});

  const loadFriends = useCallback(async () => {
    try {
      const data = await getFriends();
      setFriends(data.friends || []);
      setIncoming(data.incoming || []);
      setOutgoing(data.outgoing || []);
      setError('');
    } catch {
      setError('Failed to load friends list.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadFriends(); }, [loadFriends]);

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchUsers(searchQuery);
        setSearchResults(results.filter(r => r.id !== user?.userId));
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, user]);

  const doAction = async (action, ...args) => {
    const key = `${action}-${args[0]}`;
    setActionStatus(prev => ({ ...prev, [key]: 'loading' }));
    try {
      await action(...args);
      await loadFriends();
      setActionStatus(prev => ({ ...prev, [key]: 'done' }));
    } catch {
      setActionStatus(prev => ({ ...prev, [key]: 'error' }));
    }
  };

  const getStatus = (action, id) => actionStatus[`${action}-${id}`];

  const isFriend = (userId) => friends.some(f => f.id === userId);
  const isRequested = (userId) => outgoing.some(r => r.toUser?.id === userId);
  const isPending = (userId) => incoming.some(r => r.fromUser?.id === userId);
  const getRequestId = (userId) => incoming.find(r => r.fromUser?.id === userId)?.id;

  const handleMessage = (friendId) => {
    navigate(`/messages?user=${friendId}`);
  };

  if (!user) {
    return (
<main className="friends-page">
        <div className="friends-container">
          <p className="empty-state">Sign in to manage friends.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="friends-page">
      <div className="friends-container">
        <h1 className="friends-heading">Friends</h1>

        {error && <p className="state-error" role="alert">{error}</p>}

        {loading ? (
          <p className="loading-text">Loading friends…</p>
        ) : (
          <>
            {/* Search */}
            <div className="friends-search">
              <span className="search-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </span>
              <input
                type="search"
                placeholder="Search users…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search users"
                className="search-input"
              />
              {searching && <p className="search-hint">Searching…</p>}
              {!searching && searchQuery && searchResults.length === 0 && (
                <p className="search-hint no-results">No users found.</p>
              )}
              {searchResults.length > 0 && (
                <div className="search-results">
                  {searchResults.map(result => {
                    const status = getStatus('sendFriendRequest', result.id);
                    return (
                      <div key={result.id} className="user-row">
                        <Link to={`/profile/${result.username}`} className="user-info">
                          <UserAvatar user={result} />
                          <span className="user-name">{result.username}</span>
                        </Link>
                        {isFriend(result.id) ? (
                          <div className="friend-actions">
                            <button className="friend-btn msg-btn" onClick={() => handleMessage(result.id)}>
                              Message
                            </button>
                          </div>
                        ) : isRequested(result.id) ? (
                          <button
                            className="friend-btn cancel-btn"
                            disabled={status === 'loading'}
                            onClick={() => doAction(cancelFriendRequest, result.id)}
                          >
                            {status === 'loading' ? '…' : 'Cancel'}
                          </button>
                        ) : isPending(result.id) ? (
                          <div className="request-actions">
                            <button
                              className="friend-btn accept-btn"
                              disabled={getStatus('acceptFriendRequest', getRequestId(result.id)) === 'loading'}
                              onClick={() => doAction(acceptFriendRequest, getRequestId(result.id))}
                              aria-label="Accept friend request"
                            >
                              Accept
                            </button>
                            <button
                              className="friend-btn reject-btn"
                              disabled={getStatus('rejectFriendRequest', getRequestId(result.id)) === 'loading'}
                              onClick={() => doAction(rejectFriendRequest, getRequestId(result.id))}
                              aria-label="Reject friend request"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <button
                            className="friend-btn add-btn"
                            disabled={status === 'loading'}
                            onClick={() => doAction(sendFriendRequest, result.id)}
                          >
                            {status === 'loading' ? '…' : 'Add Friend'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Incoming requests */}
            {incoming.length > 0 && (
              <section className="friends-section">
                <h2 className="section-title">Incoming Requests ({incoming.length})</h2>
                {incoming.map(req => (
                  <div key={req.id} className="user-row">
                    <Link to={`/profile/${req.fromUser.username}`} className="user-info">
                      <UserAvatar user={req.fromUser} />
                      <span className="user-name">{req.fromUser.username}</span>
                    </Link>
                    <div className="request-actions">
                      <button
                        className="friend-btn accept-btn"
                        disabled={getStatus('acceptFriendRequest', req.id) === 'loading'}
                        onClick={() => doAction(acceptFriendRequest, req.id)}
                        aria-label="Accept friend request"
                      >
                        Accept
                      </button>
                      <button
                        className="friend-btn reject-btn"
                        disabled={getStatus('rejectFriendRequest', req.id) === 'loading'}
                        onClick={() => doAction(rejectFriendRequest, req.id)}
                        aria-label="Reject friend request"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Outgoing requests */}
            {outgoing.length > 0 && (
              <section className="friends-section">
                <h2 className="section-title">Sent Requests ({outgoing.length})</h2>
                {outgoing.map(req => (
                  <div key={req.id} className="user-row">
                    <Link to={`/profile/${req.toUser.username}`} className="user-info">
                      <UserAvatar user={req.toUser} />
                      <span className="user-name">{req.toUser.username}</span>
                    </Link>
                    <button
                      className="friend-btn cancel-btn"
                      disabled={getStatus('cancelFriendRequest', req.toUser.id) === 'loading'}
                      onClick={() => doAction(cancelFriendRequest, req.toUser.id)}
                    >
                      Cancel Request
                    </button>
                  </div>
                ))}
              </section>
            )}

            {/* Friends list */}
            <section className="friends-section">
              <h2 className="section-title">Your Friends ({friends.length})</h2>
              {friends.length === 0 ? (
                <p className="empty-state">
                  No friends yet. Search for users above to get started.
                </p>
              ) : (
                friends.map(f => {
                  const preview = f.lastMessage
                    ? (f.lastMessage.fromMe ? 'You: ' : '') + f.lastMessage.content
                    : null;
                  return (
                    <div key={f.id} className="user-row">
                      <Link to={`/profile/${f.username}`} className="user-info">
                        <UserAvatar user={f} />
                        <div className="conv-info">
                          <span className="user-name">{f.username}</span>
                          {preview && <span className="conv-preview">{preview}</span>}
                        </div>
                      </Link>
                      <div className="friend-actions">
                        {f.unreadCount > 0 && (
                          <span className="friend-unread-btn">{f.unreadCount}</span>
                        )}
                        <button className="friend-btn msg-btn" onClick={() => handleMessage(f.id)} aria-label="Send message to friend">
                          Message
                        </button>
                        <Link to={`/profile/${f.username}`} className="friend-btn profile-btn-link">
                          Profile
                        </Link>
                        <button
                          className="friend-btn remove-btn"
                          disabled={getStatus('removeFriend', f.id) === 'loading'}
                          onClick={() => doAction(removeFriend, f.id)}
                          aria-label="Remove friend"
                        >
                          {getStatus('removeFriend', f.id) === 'loading' ? '…' : 'Remove'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
