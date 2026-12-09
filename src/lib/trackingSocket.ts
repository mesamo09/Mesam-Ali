import { getAuthToken } from './djangoApi';

export type SocketConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'closed' | 'error';

export function buildWebSocketUrl(path: string): string {
  const configured = (import.meta.env.VITE_DJANGO_WS_URL || '').trim().replace(/\/+$/, '');
  if (configured) {
    return `${configured}${path.startsWith('/') ? path : `/${path}`}`;
  }
  const apiUrl = (import.meta.env.VITE_DJANGO_API_URL || '').trim().replace(/\/+$/, '');
  if (apiUrl) {
    const wsBase = apiUrl.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
    return `${wsBase}${path.startsWith('/') ? path : `/${path}`}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${path.startsWith('/') ? path : `/${path}`}`;
}

export function createManagedTrackingSocket(
  path: string,
  options: {
    onMessage: (data: any) => void;
    onStateChange?: (state: SocketConnectionState) => void;
    reconnect?: boolean;
  }
) {
  let ws: WebSocket | null = null;
  let closedIntentionally = false;
  let retryCount = 0;
  let reconnectTimer: number | null = null;

  const connect = () => {
    if (closedIntentionally) return;
    options.onStateChange?.(retryCount === 0 ? 'connecting' : 'reconnecting');

    const url = buildWebSocketUrl(path);
    const token = getAuthToken();
    const protocols = token ? ['mesam-ws', token] : ['mesam-ws'];

    try {
      ws = new WebSocket(url, protocols);
    } catch {
      options.onStateChange?.('error');
      return;
    }

    ws.onopen = () => {
      retryCount = 0;
      options.onStateChange?.('connected');
    };

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        options.onMessage(parsed);
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      options.onStateChange?.('error');
    };

    ws.onclose = (ev) => {
      if (closedIntentionally) {
        options.onStateChange?.('closed');
        return;
      }
      // 4403 means unauthorized/terminated; stop reconnecting
      if (ev.code === 4403 || options.reconnect === false) {
        options.onStateChange?.('closed');
        return;
      }
      retryCount += 1;
      const delay = Math.min(15000, 1200 * Math.pow(1.6, Math.min(retryCount, 5)));
      options.onStateChange?.('reconnecting');
      reconnectTimer = window.setTimeout(connect, delay);
    };
  };

  connect();

  return {
    send(payload: any): boolean {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return false;
      }
      ws.send(JSON.stringify(payload));
      return true;
    },
    close() {
      closedIntentionally = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
      options.onStateChange?.('closed');
    },
  };
}
