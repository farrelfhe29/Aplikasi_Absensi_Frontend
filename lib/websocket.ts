/**
 * lib/websocket.ts
 * WebSocket client singleton untuk real-time updates dari backend.
 */

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";

type WSListener = (data: unknown) => void;

class WebSocketManager {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<WSListener>> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectDelay = 3000;
  private maxReconnectDelay = 30000;
  private intentionalClose = false;

  /** Connect ke WebSocket server. */
  connect(token?: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

    this.intentionalClose = false;

    const url = token
      ? `${WS_URL}/ws/attendance?token=${encodeURIComponent(token)}`
      : `${WS_URL}/ws/attendance`;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log("[WS] Connected");
        this.reconnectDelay = 3000; // reset delay
        this.emit("connected", {});
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          const { event: eventName, data } = message;
          if (eventName) {
            this.emit(eventName, data);
          }
          // Also emit raw message for general listeners
          this.emit("message", message);
        } catch {
          console.warn("[WS] Received non-JSON message:", event.data);
        }
      };

      this.ws.onclose = (event) => {
        console.log("[WS] Disconnected", event.code, event.reason);
        this.emit("disconnected", { code: event.code });
        if (!this.intentionalClose) {
          this.scheduleReconnect(token);
        }
      };

      this.ws.onerror = (error) => {
        console.error("[WS] Error:", error);
        this.emit("error", error);
      };
    } catch (err) {
      console.error("[WS] Failed to create WebSocket:", err);
      this.scheduleReconnect(token);
    }
  }

  /** Tutup koneksi WebSocket. */
  disconnect(): void {
    this.intentionalClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /** Kirim pesan ke server. */
  send(data: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  /** Subscribe ke event tertentu. */
  on(event: string, listener: WSListener): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(listener);
    };
  }

  /** Emit event ke semua listener. */
  private emit(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((fn) => fn(data));
  }

  /** Jadwalkan reconnect dengan exponential backoff. */
  private scheduleReconnect(token?: string): void {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, this.maxReconnectDelay);
      this.connect(token);
    }, this.reconnectDelay);
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

// Singleton instance
let wsManager: WebSocketManager | null = null;

export function getWebSocketManager(): WebSocketManager {
  if (!wsManager) {
    wsManager = new WebSocketManager();
  }
  return wsManager;
}
