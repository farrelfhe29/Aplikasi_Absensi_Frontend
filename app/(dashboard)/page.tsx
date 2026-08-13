"use client";

/**
 * app/(dashboard)/page.tsx
 * Dashboard HR — real-time attendance stats + live table.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import { attendanceApi, type AttendanceLog, type AttendanceStats } from "@/lib/api";
import { useAttendanceLive } from "@/hooks/useWebSocket";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { AttendanceTable } from "@/components/dashboard/AttendanceTable";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { Spinner } from "@/components/ui/Spinner";

export default function DashboardPage() {
  const [initialLogs, setInitialLogs] = useState<AttendanceLog[]>([]);
  const [initialStats, setInitialStats] = useState<AttendanceStats | undefined>();
  const [departments, setDepartments] = useState<string[]>([]);
  const [fetching, setFetching] = useState(true);
  const [filters, setFilters] = useState<{
    departemen?: string;
    status?: string;
    date?: string;
  }>({});

  // Track which log IDs are newly received (for animation)
  const [newLogIds, setNewLogIds] = useState<Set<string>>(new Set());
  const newLogTimeouts = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Live data via WebSocket + initial data
  const { logs, stats, connected, lastUpdate, setLogs, setStats } = useAttendanceLive(
    initialLogs,
    initialStats
  );

  // ── Load initial data ─────────────────────────────────────────────────────
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    const load = async () => {
      setFetching(true);
      try {
        const [logsRes, statsRes] = await Promise.all([
          attendanceApi.today(filters.departemen),
          attendanceApi.stats(filters.departemen),
        ]);
        setInitialLogs(logsRes.data);
        setInitialStats(statsRes);

        // Extract departments from logs
        const depts = [...new Set(
          logsRes.data
            .map((l) => l.employee_departemen)
            .filter(Boolean) as string[]
        )].sort();
        setDepartments(depts);
      } catch (err) {
        console.error("Failed to load dashboard data:", err);
      } finally {
        setFetching(false);
      }
    };
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.departemen, filters.date]);

  // ── Filter logs client-side by status ────────────────────────────────────
  const filteredLogs = filters.status
    ? logs.filter((l) => l.status === filters.status)
    : logs;

  // ── Handle new real-time log ──────────────────────────────────────────────
  const handleFilter = useCallback(
    (f: { departemen?: string; status?: string; date?: string }) => {
      setFilters(f);
    },
    []
  );

  // Animate new rows briefly
  useEffect(() => {
    const latestIds = new Set(logs.slice(0, 3).map((l) => l.id));
    if (latestIds.size > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNewLogIds((prev) => new Set([...prev, ...latestIds]));
      latestIds.forEach((id) => {
        if (!newLogTimeouts.current.has(id)) {
          const t = setTimeout(() => {
            setNewLogIds((p) => { const s = new Set(p); s.delete(id); return s; });
            newLogTimeouts.current.delete(id);
          }, 2000);
          newLogTimeouts.current.set(id, t);
        }
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logs.length]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard Kehadiran</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Monitor absensi karyawan secara real-time
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {lastUpdate && (
            <span className="text-slate-500">
              Update terakhir: {lastUpdate.toLocaleTimeString("id-ID")}
            </span>
          )}
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full ${
            connected ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-800 text-slate-500"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`} />
            {connected ? "Real-time aktif" : "Koneksi terputus"}
          </div>
        </div>
      </div>

      {/* ── Stats Cards ───────────────────────────────────────────────────── */}
      {fetching && !stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass-card p-5 h-36 skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Hadir"
            value={stats?.hadir ?? 0}
            total={stats?.total_karyawan}
            colorClass="bg-emerald-500/20"
            textColorClass="text-emerald-400"
            delay={0}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
          />
          <StatsCard
            title="Terlambat"
            value={stats?.terlambat ?? 0}
            total={stats?.total_karyawan}
            colorClass="bg-amber-500/20"
            textColorClass="text-amber-400"
            delay={100}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
          />
          <StatsCard
            title="Belum Absen"
            value={stats?.belum_absen ?? 0}
            total={stats?.total_karyawan}
            colorClass="bg-red-500/20"
            textColorClass="text-red-400"
            delay={200}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" strokeLinecap="round" />
                <line x1="9" y1="9" x2="15" y2="15" strokeLinecap="round" />
              </svg>
            }
          />
          <StatsCard
            title="Total Karyawan"
            value={stats?.total_karyawan ?? 0}
            colorClass="bg-indigo-500/20"
            textColorClass="text-indigo-400"
            delay={300}
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            }
          />
        </div>
      )}

      {/* ── Attendance Table ──────────────────────────────────────────────── */}
      <div className="glass-card overflow-hidden">
        {/* Table header with filters */}
        <div className="flex items-center justify-between flex-wrap gap-4 p-5 border-b border-white/5">
          <div>
            <h2 className="font-semibold text-slate-200">Log Absensi Hari Ini</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {filteredLogs.length} entri
              {filters.status ? ` (filter: ${filters.status})` : ""}
            </p>
          </div>
          <FilterBar
            departments={departments}
            onFilterChange={handleFilter}
            loading={fetching}
          />
        </div>

        {/* Table */}
        <AttendanceTable
          logs={filteredLogs}
          loading={fetching}
          newLogIds={newLogIds}
        />
      </div>
    </div>
  );
}
