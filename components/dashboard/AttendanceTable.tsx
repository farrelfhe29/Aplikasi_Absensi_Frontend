"use client";

/**
 * components/dashboard/AttendanceTable.tsx
 * Real-time attendance table — new rows animate in.
 */

import { memo } from "react";
import type { AttendanceLog } from "@/lib/api";
import { AttendanceBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Spinner } from "@/components/ui/Spinner";

interface AttendanceTableProps {
  logs: AttendanceLog[];
  loading?: boolean;
  newLogIds?: Set<string>;
}

function formatTime(ts: string): string {
  return new Date(ts).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDate(ts: string): string {
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function AttendanceTable({ logs, loading = false, newLogIds = new Set() }: AttendanceTableProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex flex-col items-center gap-3">
          <Spinner size={32} className="text-indigo-400" />
          <p className="text-sm text-slate-500">Memuat data absensi...</p>
        </div>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="p-4 rounded-full bg-white/5">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-slate-600">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" />
            <line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </div>
        <p className="text-slate-400 text-sm">Belum ada data absensi untuk filter yang dipilih</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Karyawan</th>
            <th>Departemen</th>
            <th>Waktu</th>
            <th>Tanggal</th>
            <th>Status</th>
            <th>Device</th>
            <th>Akurasi</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr
              key={log.id}
              className={newLogIds.has(log.id) ? "animate-row-slide-in" : ""}
            >
              {/* Karyawan */}
              <td>
                <div className="flex items-center gap-3">
                  <Avatar
                    src={log.employee_foto}
                    name={log.employee_nama ?? undefined}
                    size="sm"
                  />
                  <div>
                    <p className="font-medium text-slate-200">
                      {log.employee_nama ?? (
                        <span className="text-slate-500 italic">Tidak dikenali</span>
                      )}
                    </p>
                  </div>
                </div>
              </td>

              {/* Departemen */}
              <td className="text-slate-400">
                {log.employee_departemen ?? "—"}
              </td>

              {/* Waktu */}
              <td className="text-slate-300 font-mono text-sm">
                {formatTime(log.timestamp)}
              </td>

              {/* Tanggal */}
              <td className="text-slate-400 text-sm">
                {formatDate(log.timestamp)}
              </td>

              {/* Status */}
              <td>
                <AttendanceBadge status={log.status} />
              </td>

              {/* Device */}
              <td className="text-slate-500 text-xs">
                {log.device_id}
              </td>

              {/* Akurasi */}
              <td>
                {log.confidence_score !== null && log.confidence_score !== undefined ? (
                  <span className={`text-sm font-medium ${
                    log.confidence_score >= 0.8 ? "text-emerald-400" :
                    log.confidence_score >= 0.6 ? "text-amber-400" : "text-red-400"
                  }`}>
                    {Math.round(log.confidence_score * 100)}%
                  </span>
                ) : (
                  <span className="text-slate-600">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
