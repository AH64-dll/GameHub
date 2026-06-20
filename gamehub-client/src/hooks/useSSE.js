import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

export default function useSSE(handlers = {}) {
  const { user } = useAuth();
  const esRef = useRef(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const connect = useCallback(() => {
    if (!user?.token) return;
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    const es = new EventSource(`/api/sse?token=${encodeURIComponent(user.token)}`);
    esRef.current = es;

    es.addEventListener('connected', () => {
      try { handlersRef.current?.connected?.(); } catch {}
    });

    es.addEventListener('notification', (e) => {
      try {
        const data = JSON.parse(e.data);
        handlersRef.current?.notification?.(data);
      } catch {}
    });

    es.addEventListener('unread', (e) => {
      try {
        const data = JSON.parse(e.data);
        handlersRef.current?.unread?.(data);
      } catch {}
    });

    es.addEventListener('message', (e) => {
      try {
        const data = JSON.parse(e.data);
        handlersRef.current?.message?.(data);
      } catch {}
    });

    es.addEventListener('friend_update', (e) => {
      try {
        const data = JSON.parse(e.data);
        handlersRef.current?.friend_update?.(data);
      } catch {}
    });

    es.addEventListener('message_react', (e) => {
      try {
        const data = JSON.parse(e.data);
        handlersRef.current?.message_react?.(data);
      } catch {}
    });
  }, [user?.token]);

  useEffect(() => {
    connect();
    return () => {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
    };
  }, [connect]);

  return { reconnect: connect };
}
