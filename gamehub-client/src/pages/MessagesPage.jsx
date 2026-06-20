import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSSEContext } from '../context/SSEContext';
import { getConversations, getMessages, sendMessage, reactToMessage, setActiveChat } from '../api/messagesApi';
import { ConversationSkeleton } from '../components/Skeleton';
import './MessagesPage.css';

const VALID_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

function ReactionPickerPortal({ messageId, messageReactions, userId, onReact, onClose }) {
  const pickerRef = useRef(null);
  const [style, setStyle] = useState(null);

  useEffect(() => {
    const trigger = document.querySelector(`[data-react-trigger="${messageId}"]`);
    if (!trigger) return;

    const updatePosition = () => {
      const rect = trigger.getBoundingClientRect();
      const gap = 8;
      const pw = 240;
      const ph = 44;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cx = rect.left + rect.width / 2;

      let top;
      const sa = rect.top;
      const sb = vh - rect.bottom;
      if (sa >= ph + gap) {
        top = rect.top - ph - gap;
      } else if (sb >= ph + gap) {
        top = rect.bottom + gap;
      } else if (sa > sb) {
        top = gap;
      } else {
        top = vh - ph - gap;
      }

      const left = Math.max(gap, Math.min(cx - pw / 2, vw - pw - gap));
      setStyle({ position: 'fixed', top, left });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [messageId]);

  useEffect(() => {
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, [onClose]);

  if (!style) return null;

  return createPortal(
    <div ref={pickerRef} className="reaction-picker-portal" style={style} role="toolbar" aria-label="Reactions">
      {VALID_REACTIONS.map(emoji => (
        <button
          key={emoji}
          className={`reaction-option${messageReactions[emoji]?.includes(userId) ? ' reaction-option--active' : ''}`}
          onClick={() => onReact(emoji)}
          aria-label={emoji}
        >
          {emoji}
        </button>
      ))}
    </div>,
    document.body
  );
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { lastMessage, resetLastMessage, lastMessageReact, resetLastMessageReact } = useSSEContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [activeUserId, setActiveUserId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sendError, setSendError] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [showMobileList, setShowMobileList] = useState(true);
  const [activeReactionId, setActiveReactionId] = useState(null);

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const replyStartRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
      setError('');
      return data;
    } catch {
      setError('Failed to load conversations.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations().then(data => {
      const userIdParam = searchParams.get('user');
      if (userIdParam) {
        const uid = parseInt(userIdParam);
        if (uid && !isNaN(uid)) {
          const existing = data.find(c => c.userId === uid);
          if (existing) {
            openChat(uid);
          } else {
            setActiveUserId(uid);
            setMessagesLoading(false);
            setShowMobileList(false);
          }
        }
      }
    });
  }, []);

  useEffect(() => {
    if (!lastMessage) return;
    handleIncomingMessage(lastMessage);
    resetLastMessage();
  }, [lastMessage]);

  useEffect(() => {
    if (!lastMessageReact) return;
    setMessages(prev => prev.map(m => m.id === lastMessageReact.id ? { ...m, reactions: lastMessageReact.reactions } : m));
    resetLastMessageReact();
  }, [lastMessageReact]);

  const handleIncomingMessage = useCallback((msg) => {
    if (activeUserId && (msg.fromUserId === activeUserId || msg.toUserId === activeUserId)) {
      setMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, { ...msg, fromMe: msg.fromUserId === user?.userId, read: msg.read ?? false }];
      });
    }
    setConversations(prev => {
      const updated = [...prev];
      const convIdx = updated.findIndex(c => c.userId === msg.fromUserId || c.userId === msg.toUserId);
      const otherId = msg.fromUserId === user?.userId ? msg.toUserId : msg.fromUserId;
      if (convIdx !== -1) {
        const conv = updated[convIdx];
        conv.lastMessage = { content: msg.content, createdAt: msg.createdAt, fromMe: msg.fromUserId === user?.userId };
        if (activeUserId !== otherId && msg.fromUserId !== user?.userId && !msg.read) {
          conv.unread = (conv.unread || 0) + 1;
        }
        updated.splice(convIdx, 1);
        updated.unshift(conv);
      } else {
        loadConversations();
      }
      return updated;
    });
  }, [activeUserId, user?.userId]);

  const openChat = async (userId) => {
    setActiveUserId(userId);
    setMessagesLoading(true);
    setSendError('');
    setReplyTo(null);
    setShowMobileList(false);
    setActiveChat(userId);
    try {
      const data = await getMessages(userId);
      setMessages(data);
      await loadConversations();
    } catch {
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  };

  const handleBack = () => {
    setActiveChat(null);
    setActiveUserId(null);
    setShowMobileList(true);
    setReplyTo(null);
    setSearchParams({}, { replace: true });
  };

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async () => {
    if (!messageInput.trim() || !activeUserId || sending) return;
    setSending(true);
    setSendError('');
    const replyId = replyTo?.messageId || null;
    try {
      const msg = await sendMessage(activeUserId, messageInput.trim(), replyId);
      setMessages(prev => [...prev, { ...msg, fromMe: true }]);
      setMessageInput('');
      setReplyTo(null);
      await loadConversations();
    } catch (err) {
      if (err.response?.status === 400) {
        setSendError(err.response.data?.message || 'Invalid message.');
      } else {
        setSendError('Failed to send message. Please try again.');
      }
    } finally {
      setSending(false);
    }
  };

  const handleInputFocus = () => {
    setTimeout(() => {
      if (replyStartRef.current) {
        replyStartRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 300);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSelectConversation = (userId) => {
    setSearchParams({}, { replace: true });
    openChat(userId);
  };

  const handleReply = (message) => {
    setReplyTo({
      messageId: message.id,
      senderName: message.fromMe ? 'You' : (conversations.find(c => c.userId === message.fromUserId || c.userId === message.toUserId)?.username || 'User'),
      content: message.content.length > 80 ? message.content.substring(0, 80) + '...' : message.content,
    });
    setTimeout(() => {
      replyStartRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleReact = async (message, emoji) => {
    try {
      const result = await reactToMessage(message.id, emoji);
      setMessages(prev => prev.map(m => m.id === message.id ? { ...m, reactions: result.reactions } : m));
    } catch { console.warn('Reaction failed'); }
  };

  const activeConv = conversations.find(c => c.userId === activeUserId);
  const activeUsername = activeConv?.username || '';

  function formatTime(dateStr) {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function getInitials(name) {
    return name ? name[0].toUpperCase() : '?';
  }

  if (!user) {
    return (
      <main className="messages-page">
        <div className="messages-container">
          <p className="empty-state">Sign in to use messages.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="messages-page">
      <div className="messages-container">
        {error && <p className="state-error" role="alert">{error}</p>}

        <div className={`chat-layout${activeUserId && !showMobileList ? ' chat-layout--conversation-open' : ''}`}>
          <aside className={`conversation-list${!showMobileList ? ' conversation-list--hidden' : ''}`}>
            <h1 className="messages-heading">Messages</h1>
            {loading ? (
              <>
                <ConversationSkeleton />
                <ConversationSkeleton />
                <ConversationSkeleton />
                <ConversationSkeleton />
              </>
            ) : conversations.length === 0 ? (
              <p className="empty-state">No conversations yet.<br />Add friends to start chatting.</p>
            ) : (
              conversations.map(c => (
                <button
                  key={c.userId}
                  className={`conversation-item${activeUserId === c.userId ? ' active' : ''}`}
                  onClick={() => handleSelectConversation(c.userId)}
                >
                  {c.profilePictureUrl ? (
                    <img src={c.profilePictureUrl} alt="" className="conv-avatar-img" />
                  ) : (
                    <span className="conv-avatar">{getInitials(c.username)}</span>
                  )}
                  <div className="conv-info">
                    <span className="conv-name">{c.username}</span>
                    {c.lastMessage && (
                      <span className="conv-preview">
                        {c.lastMessage.fromMe ? 'You: ' : ''}{c.lastMessage.content}
                      </span>
                    )}
                  </div>
                  <div className="conv-meta">
                    {c.lastMessage && <span className="conv-time">{formatTime(c.lastMessage.createdAt)}</span>}
                    {c.unread > 0 && <span className="unread-badge">{c.unread}</span>}
                  </div>
                </button>
              ))
            )}
          </aside>

          <div className={`chat-window${!activeUserId ? ' chat-window--empty' : ''}`}>
            {!activeUserId ? (
              <div className="chat-empty">
                <p>Select a conversation to start chatting.</p>
              </div>
            ) : (
              <>
                <div className="chat-header">
                  <button className="chat-back-btn" onClick={handleBack} aria-label="Back to conversations">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  {activeConv && (
                    <span className="chat-header-avatar-wrapper">
                      {activeConv.profilePictureUrl ? (
                        <img src={activeConv.profilePictureUrl} alt="" className="chat-header-avatar-img" />
                      ) : (
                        <span className="chat-header-avatar">{getInitials(activeUsername)}</span>
                      )}
                    </span>
                  )}
                  <span className="chat-header-name">{activeUsername || `User #${activeUserId}`}</span>
                </div>

                <div className="chat-messages" ref={chatContainerRef}>
                  {messagesLoading ? (
                    <ConversationSkeleton />
                  ) : messages.length === 0 ? (
                    <p className="empty-state">No messages yet. Say hello!</p>
                  ) : (
                    messages.map(m => (
                      <div key={m.id} id={`msg-${m.id}`} className={`message${m.fromMe ? ' message-mine' : ' message-other'}`}>
                        {!m.fromMe && activeConv && (activeConv.profilePictureUrl ? (
                          <img src={activeConv.profilePictureUrl} alt="" className="message-avatar" />
                        ) : (
                          <div className="message-avatar-initial">{activeConv?.username?.[0]?.toUpperCase() || '?'}</div>
                        ))}
                        <div className="message-bubble-wrapper">
                          <div className="message-bubble">
                            {m.replyPreview && (
                              <div
                                className="message-reply-preview"
                                onClick={() => {
                                  const el = document.getElementById(`msg-${m.replyPreview.messageId}`);
                                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const el = document.getElementById(`msg-${m.replyPreview.messageId}`);
                                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  }
                                }}
                              >
                                <span className="reply-preview-sender">{m.replyPreview.senderName}</span>
                                <span className="reply-preview-content">{m.replyPreview.content}</span>
                              </div>
                            )}
                            <p className="message-text">{m.content}</p>
                            <span className="message-time">{formatTime(m.createdAt)}</span>
                          </div>
                          <div className={`message-actions${m.fromMe ? ' message-actions--mine' : ''}`}>
                            <button
                              className="message-action-btn"
                              onClick={() => handleReply(m)}
                              aria-label="Reply"
                              title="Reply"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="9 17 4 12 9 7" />
                                <path d="M4 12h16v6" />
                              </svg>
                            </button>
                            <button
                              className="message-action-btn"
                              onClick={() => setActiveReactionId(activeReactionId === m.id ? null : m.id)}
                              data-react-trigger={m.id}
                              aria-label="Add reaction"
                              title="React"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                                <line x1="9" y1="9" x2="9.01" y2="9" />
                                <line x1="15" y1="9" x2="15.01" y2="9" />
                              </svg>
                            </button>
                          </div>
                          {m.reactions && Object.keys(m.reactions).length > 0 && (
                            <div className="message-reactions-bar">
                              {Object.entries(m.reactions).map(([emoji, userIds]) => (
                                <button
                                  key={emoji}
                                  className={`reaction-badge${userIds.includes(user.userId) ? ' reaction-badge--mine' : ''}`}
                                  onClick={() => handleReact(m, emoji)}
                                  title={userIds.map(uid => {
                                    return uid === user.userId ? 'You' : (conversations.find(c => c.userId === uid)?.username || 'User');
                                  }).join(', ')}
                                  aria-label={`Reaction ${emoji} (${userIds.length})`}
                                >
                                  <span className="reaction-emoji">{emoji}</span>
                                  <span className="reaction-count">{userIds.length}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="chat-input-area" ref={replyStartRef}>
                  {sendError && <p className="send-error" role="alert">{sendError}</p>}
                  {replyTo && (
                    <div className="reply-preview-bar">
                      <span className="reply-preview-label">
                        Replying to <strong>{replyTo.senderName}</strong>
                      </span>
                      <span className="reply-preview-text">{replyTo.content}</span>
                      <button
                        className="reply-cancel-btn"
                        onClick={() => setReplyTo(null)}
                        aria-label="Cancel reply"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  )}
                  <div className="chat-input-row">
                    <textarea
                      className="chat-input"
                      placeholder="Type a message…"
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onFocus={handleInputFocus}
                      disabled={sending}
                      rows={1}
                      maxLength={5000}
                      aria-label="Message input"
                    />
                    <button
                      className="send-btn"
                      onClick={handleSend}
                      disabled={!messageInput.trim() || sending}
                      aria-label="Send message"
                    >
                      {sending ? '…' : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="22" y1="2" x2="11" y2="13" />
                          <polygon points="22 2 15 22 11 13 2 9 22 2" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <p className="input-hint">Enter to send · Shift+Enter for new line</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {activeReactionId && (
        <ReactionPickerPortal
          messageId={activeReactionId}
          messageReactions={messages.find(m => m.id === activeReactionId)?.reactions || {}}
          userId={user.userId}
          onReact={(emoji) => {
            const msg = messages.find(m => m.id === activeReactionId);
            if (msg) handleReact(msg, emoji);
            setActiveReactionId(null);
          }}
          onClose={() => setActiveReactionId(null)}
        />
      )}
    </main>
  );
}
