import { useEffect, useRef, useState } from 'react';
import type { MatchView, WsNotification, WsServerMessage } from '../shared/types';

export function useMatchSocket(params: {
  sessionToken: string | null;
  matchId: string | null;
  onMatchState: (match: MatchView) => void;
  onNotification: (notification: WsNotification) => void;
}) {
  const { sessionToken, matchId, onMatchState, onNotification } = params;
  const [wsConnected, setWsConnected] = useState(false);

  const onMatchRef = useRef(onMatchState);
  const onNotifRef = useRef(onNotification);
  onMatchRef.current = onMatchState;
  onNotifRef.current = onNotification;

  useEffect(() => {
    if (!sessionToken || !matchId) {
      setWsConnected(false);
      return;
    }

    let closed = false;
    let socket: WebSocket | null = null;
    let retryTimer: number | null = null;
    let pingTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      socket = new WebSocket(url);

      socket.onopen = () => {
        attempt = 0;
        socket?.send(JSON.stringify({ type: 'auth', token: sessionToken, matchId }));
        pingTimer = window.setInterval(() => {
          if (socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as WsServerMessage;
          if (msg.type === 'auth:ok') {
            setWsConnected(true);
          } else if (msg.type === 'match:state') {
            onMatchRef.current(msg.match);
          } else if (msg.type === 'match:notification') {
            onNotifRef.current(msg.notification);
          }
        } catch {
          // Ignore malformed server payload
        }
      };

      socket.onclose = () => {
        setWsConnected(false);
        if (pingTimer !== null) {
          window.clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!closed) {
          attempt += 1;
          const delay = Math.min(8000, 600 * Math.pow(1.6, attempt));
          retryTimer = window.setTimeout(connect, delay);
        }
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();

    return () => {
      closed = true;
      setWsConnected(false);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (pingTimer !== null) window.clearInterval(pingTimer);
      socket?.close();
    };
  }, [sessionToken, matchId]);

  return { wsConnected };
}
