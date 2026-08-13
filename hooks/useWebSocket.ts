"use client";

/**
 * hooks/useWebSocket.ts
 * Hook untuk subscribe ke WebSocket events dari backend.
 */

import { useEffect, useCallback, useState } from "react";
import { getWebSocketManager } from "@/lib/websocket";
import { getAccessToken } from "@/lib/auth";
import type { AttendanceLog, AttendanceStats } from "@/lib/api";

// ─── Typed Events ─────────────────────────────────────────────────────────────

export interface AttendanceRecordedPayload {
  log: AttendanceLog;
  stats: AttendanceStats;
}

interface UseWebSocketOptions {
  onAttendanceRecorded?: (payload: AttendanceRecordedPayload) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
}

interface WebSocketState {
  connected: boolean;
}

/**
 * useWebSocket — connect ke WebSocket dan subscribe ke events.
 */
export function useWebSocket(options: UseWebSocketOptions = {}): WebSocketState {
  const { onAttendanceRecorded, onConnected, onDisconnected } = options;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const manager = getWebSocketManager();
    const token = getAccessToken() ?? undefined;

    // Connect (idempotent — tidak buka ulang jika sudah open)
    manager.connect(token);

    const unsubs: (() => void)[] = [];

    unsubs.push(
      manager.on("connected", () => {
        setConnected(true);
        onConnected?.();
      })
    );

    unsubs.push(
      manager.on("disconnected", () => {
        setConnected(false);
        onDisconnected?.();
      })
    );

    if (onAttendanceRecorded) {
      unsubs.push(
        manager.on("attendance_recorded", (data) => {
          onAttendanceRecorded(data as AttendanceRecordedPayload);
        })
      );
    }

    // Sync initial state asynchronously to avoid cascade
    setTimeout(() => setConnected(manager.isConnected), 0);

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [onAttendanceRecorded, onConnected, onDisconnected]);

  return { connected };
}

/**
 * useAttendanceLive — accumulate real-time attendance log.
 * Appends new logs dan updates stats secara otomatis via WebSocket.
 */
export function useAttendanceLive(initialLogs: AttendanceLog[] = [], initialStats?: AttendanceStats) {
  const [logs, setLogs] = useState<AttendanceLog[]>(initialLogs);
  const [stats, setStats] = useState<AttendanceStats | undefined>(initialStats);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const handleNewRecord = useCallback((payload: AttendanceRecordedPayload) => {
    setLogs((prev) => {
      // Avoid duplicates
      const exists = prev.some((l) => l.id === payload.log.id);
      if (exists) return prev;
      return [payload.log, ...prev];
    });
    setStats(payload.stats);
    setLastUpdate(new Date());
  }, []);

  const { connected } = useWebSocket({ onAttendanceRecorded: handleNewRecord });

  // Sync with external initial data changes during render (React recommended)
  const [prevInitialLogs, setPrevInitialLogs] = useState(initialLogs);
  if (initialLogs !== prevInitialLogs) {
    setPrevInitialLogs(initialLogs);
    setLogs(initialLogs);
  }

  const [prevInitialStats, setPrevInitialStats] = useState(initialStats);
  if (initialStats !== prevInitialStats) {
    setPrevInitialStats(initialStats);
    if (initialStats) setStats(initialStats);
  }

  return { logs, stats, connected, lastUpdate, setLogs, setStats };
}
