import { createContext, useContext, useState, useCallback } from 'react';
import useSSE from '../hooks/useSSE';
import { useToast } from './ToastContext';

const SSEContext = createContext(null);

export function SSEProvider({ children }) {
  const { showToast } = useToast();
  const [realtimeUnread, setRealtimeUnread] = useState(0);
  const [lastNotification, setLastNotification] = useState(null);
  const [lastMessage, setLastMessage] = useState(null);
  const [lastMessageReact, setLastMessageReact] = useState(null);
  const [friendUpdate, setFriendUpdate] = useState(null);

  const handleNotification = useCallback((data) => {
    setLastNotification(data);
    const toastType = data.type === 'new_message' ? 'info' : 'success';
    showToast(data.message, toastType);
  }, [showToast]);

  const handleUnread = useCallback((data) => {
    setRealtimeUnread(data.count);
  }, []);

  const handleMessage = useCallback((data) => {
    setLastMessage(data);
  }, []);

  const handleMessageReact = useCallback((data) => {
    setLastMessageReact(data);
  }, []);

  const handleFriendUpdate = useCallback((data) => {
    setFriendUpdate(data);
    if (data.type === 'accepted') showToast('Friend request accepted!', 'success');
  }, [showToast]);

  const { reconnect } = useSSE({
    notification: handleNotification,
    unread: handleUnread,
    message: handleMessage,
    message_react: handleMessageReact,
    friend_update: handleFriendUpdate,
  });

  return (
    <SSEContext.Provider value={{
      realtimeUnread,
      lastNotification,
      lastMessage,
      lastMessageReact,
      friendUpdate,
      resetLastNotification: () => setLastNotification(null),
      resetLastMessage: () => setLastMessage(null),
      resetLastMessageReact: () => setLastMessageReact(null),
      resetFriendUpdate: () => setFriendUpdate(null),
      reconnectSSE: reconnect,
    }}>
      {children}
    </SSEContext.Provider>
  );
}

export function useSSEContext() {
  const ctx = useContext(SSEContext);
  if (!ctx) throw new Error('useSSEContext must be used inside <SSEProvider>');
  return ctx;
}
