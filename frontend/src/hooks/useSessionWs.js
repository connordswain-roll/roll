import { useEffect, useRef, useState, useCallback } from 'react';
import { WS_BASE } from '@/lib/api';

/**
 * useSessionWs — manages a WebSocket connection to /api/ws/sessions/{id}
 *
 * Returns { state, presence, lastMessage, send }
 *   state: 'connecting' | 'connected' | 'disconnected' | 'error'
 *   presence: list of currently online users
 */
export const useSessionWs = (sessionId, onMessage) => {
  const [state, setState] = useState('connecting');
  const [presence, setPresence] = useState([]);
  const [lastMessage, setLastMessage] = useState(null);
  const wsRef = useRef(null);
  const retryRef = useRef(0);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  const connect = useCallback(() => {
    if (!sessionId) return;
    const token = localStorage.getItem('jwt');
    if (!token) {
      setState('error');
      return;
    }
    setState('connecting');
    const url = `${WS_BASE}/api/ws/sessions/${sessionId}?token=${encodeURIComponent(token)}`;
    let ws;
    try {
      ws = new WebSocket(url);
    } catch (e) {
      setState('error');
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      setState('connected');
      retryRef.current = 0;
    };
    ws.onclose = () => {
      setState('disconnected');
      // Exponential backoff
      const delay = Math.min(1000 * Math.pow(2, retryRef.current), 15000);
      retryRef.current += 1;
      setTimeout(() => {
        if (wsRef.current === ws) connect();
      }, delay);
    };
    ws.onerror = () => setState('error');
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'presence_init') {
          setPresence(msg.users || []);
        } else if (msg.type === 'presence_join') {
          setPresence((p) => {
            if (p.find((u) => u.user_id === msg.user.user_id)) return p;
            return [...p, msg.user];
          });
        } else if (msg.type === 'presence_leave') {
          setPresence((p) => p.filter((u) => u.user_id !== msg.user.user_id));
        }
        setLastMessage(msg);
        if (onMessageRef.current) onMessageRef.current(msg);
      } catch {
        // ignore parse errors
      }
    };
  }, [sessionId]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        const w = wsRef.current;
        wsRef.current = null;
        try {
          w.close();
        } catch (e) {}
      }
    };
  }, [connect]);

  const send = useCallback((msg) => {
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }, []);

  return { state, presence, lastMessage, send };
};
