import { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSSEContext } from '../context/SSEContext';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../api/notificationsApi';
import './Navbar.css';

function formatTime(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now - d;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getNotificationLink(notif) {
  if (notif.type === 'new_message') return '/messages';
  if (notif.type === 'friend_request' || notif.type === 'friend_accepted') return '/friends';
  if (notif.type === 'upvote' || notif.type === 'comment' || notif.type === 'reply') return `/posts/${notif.relatedId}`;
  return '#';
}

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const { realtimeUnread, lastNotification, resetLastNotification } = useSSEContext();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const bellRef = useRef(null);

  // Sync SSE unread count with local state
  useEffect(() => {
    setUnreadCount(realtimeUnread);
  }, [realtimeUnread]);

  // When a new notification arrives via SSE, update the list
  useEffect(() => {
    if (lastNotification) {
      setNotifications(prev => [lastNotification, ...prev]);
      resetLastNotification();
    }
  }, [lastNotification, resetLastNotification]);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch {}
  }, [isAuthenticated]);

  // Initial load on mount and on dropdown open
  useEffect(() => {
    if (isAuthenticated) {
      getUnreadCount().then(c => setUnreadCount(c)).catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (showDropdown) fetchNotifications();
  }, [showDropdown, fetchNotifications]);

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target) && !bellRef.current?.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleMarkRead = async (id) => {
    try {
      await markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const handleNotificationClick = (notif) => {
    if (!notif.read) handleMarkRead(notif.id);
    setShowDropdown(false);
    const link = getNotificationLink(notif);
    if (link !== '#') navigate(link);
  };

  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  const handleNavClick = () => {
    closeMobile();
    setShowDropdown(false);
  };

  const bellIcon = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  );

  const hamburgerIcon = mobileOpen ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6"/>
      <line x1="3" y1="12" x2="21" y2="12"/>
      <line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  );

  return (
    <nav className="navbar">
      <NavLink to="/" className="navbar-brand" end onClick={closeMobile}>
        <span className="navbar-brand-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="6" y1="12" x2="10" y2="12"/>
            <line x1="8" y1="10" x2="8" y2="14"/>
            <line x1="15" y1="13" x2="15.01" y2="13"/>
            <line x1="18" y1="11" x2="18.01" y2="11"/>
            <rect x="2" y="6" width="20" height="12" rx="2"/>
          </svg>
        </span>
        <span className="navbar-brand-game">Game</span>
        <span className="navbar-brand-hub">Hub</span>
      </NavLink>

      {/* Mobile hamburger */}
      <button
        className="navbar-hamburger"
        onClick={() => setMobileOpen(prev => !prev)}
        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={mobileOpen}
      >
        {hamburgerIcon}
      </button>

      <div className={`navbar-nav${mobileOpen ? ' navbar-nav--open' : ''}`}>
        {isAuthenticated ? (
          <>
            <NavLink to="/feed" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Feed
            </NavLink>
            <NavLink to="/friends" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Friends
            </NavLink>
            <NavLink to="/messages" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Messages
            </NavLink>
            <NavLink to={`/profile/${user?.username ?? 'user'}`} className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Profile
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Settings
            </NavLink>

            {/* Notification bell */}
            <div className="navbar-bell-wrapper">
              <button
                ref={bellRef}
                className="navbar-bell"
                onClick={(e) => { e.stopPropagation(); setShowDropdown(prev => !prev); }}
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
              >
                {bellIcon}
                {unreadCount > 0 && <span className="bell-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </button>

              {showDropdown && (
                <div className="notification-dropdown" ref={dropdownRef}>
                  <div className="notification-header">
                    <span className="notification-title">Notifications</span>
                    {notifications.some(n => !n.read) && (
                      <button className="notification-mark-all" onClick={handleMarkAllRead}>Mark all read</button>
                    )}
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <p className="notification-empty">
                        <span className="notification-empty-icon">🔔</span>
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map(n => (
                        <button
                          key={n.id}
                          className={`notification-item${n.read ? ' read' : ''}`}
                          onClick={() => handleNotificationClick(n)}
                        >
                          <div className="notification-content">
                            <p className="notification-message">{n.message}</p>
                            <span className="notification-time">{formatTime(n.createdAt)}</span>
                          </div>
                          {!n.read && <span className="notification-dot" />}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="navbar-divider" aria-hidden="true" />

            <span className="navbar-username">{user?.username ?? 'User'}</span>
            <button className="navbar-logout" onClick={() => { handleLogout(); closeMobile(); }}>
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Sign in
            </NavLink>
            <NavLink to="/register" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`} onClick={handleNavClick}>
              Register
            </NavLink>
          </>
        )}
      </div>

      {/* Overlay for mobile menu */}
      {mobileOpen && <div className="navbar-overlay" onClick={closeMobile} aria-hidden="true" />}
    </nav>
  );
}
