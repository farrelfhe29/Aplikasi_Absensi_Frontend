"use client";

/**
 * app/(dashboard)/reports/page.tsx
 * Reports page — filter by date range & department, export Excel/PDF.
 */

import { useState, useEffect, useCallback } from "react";
import { attendanceApi, reportsApi, type AttendanceLog } from "@/lib/api";
import { AttendanceBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDT(ts: string): string {
  return new Date(ts).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DEPARTMENTS = [
  "Engineering", "Product", "Design", "Marketing",
  "Sales", "Finance", "HR", "Operations",
];

export default function ReportsPage() {
  const [dateFrom,    setDateFrom]    = useState(todayStr());
  const [dateTo,      setDateTo]      = useState(todayStr());
  const [departemen,  setDepartemen]  = useState("");

  const [logs,    setLogs]    = useState<AttendanceLog[]>([]);
  const [total,   setTotal]   = useState(0);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);
  const [error,   setError]   = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await attendanceApi.list({
        date_filter: dateFrom,
        departemen:  departemen || undefined,
        page_size:   100,
      });
      setLogs(res.data);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat laporan");
    } finally {
      setLoading(false);
    }
  }, [dateFrom, departemen]);

  useEffect(() => { 
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadReport(); 
  }, [loadReport]);

  const handleExportExcel = async () => {
    setExporting("excel");
    try {
      const blob = await reportsApi.exportExcel({
        start_date:  dateFrom,
        end_date:    dateTo,
        departemen: departemen || undefined,
      });
      downloadBlob(blob, `Laporan_Absensi_${dateFrom}_${dateTo}.xlsx`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal export Excel");
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    setExporting("pdf");
    try {
      const blob = await reportsApi.exportPdf({
        start_date:  dateFrom,
        end_date:    dateTo,
        departemen: departemen || undefined,
      });
      downloadBlob(blob, `Laporan_Absensi_${dateFrom}_${dateTo}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal export PDF");
    } finally {
      setExporting(null);
    }
  };

  // Summary stats
  const hadir     = logs.filter((l) => l.status === "hadir").length;
  const terlambat = logs.filter((l) => l.status === "terlambat").length;

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-white">Laporan Absensi</h1>
        <p className="text-slate-400 text-sm mt-0.5">
          Filter dan export data kehadiran karyawan
        </p>
      </div>

      {/* ── Filter Card ───────────────────────────────────────────────────── */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Parameter Laporan</h2>
        <div className="flex flex-wrap gap-4 items-end">
          {/* Date from */}
          <div>
            <label htmlFor="report-from" className="block text-xs text-slate-400 mb-1.5">
              Tanggal Dari
            </label>
            <input
              id="report-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input-field text-sm"
              style={{ colorScheme: "dark" }}
            />
          </div>

          {/* Date to */}
          <div>
            <label htmlFor="report-to" className="block text-xs text-slate-400 mb-1.5">
              Tanggal Sampai
            </label>
            <input
              id="report-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              min={dateFrom}
              className="input-field text-sm"
              style={{ colorScheme: "dark" }}
            />
          </div>

          {/* Department */}
          <div>
            <label htmlFor="report-dept" className="block text-xs text-slate-400 mb-1.5">
              Departemen
            </label>
            <select
              id="report-dept"
              value={departemen}
              onChange={(e) => setDepartemen(e.target.value)}
              className="input-field text-sm min-w-40"
            >
              <option value="">Semua Departemen</option>
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 ml-auto">
            <Button
              variant="secondary"
              size="md"
              onClick={loadReport}
              loading={loading}
              leftIcon={
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="1 4 1 10 7 10" />
                  <path d="M3.51 15a9 9 0 1 0 .49-3" strokeLinecap="round" />
                </svg>
              }
            >
              Muat Ulang
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={handleExportExcel}
              loading={exporting === "excel"}
              leftIcon={
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              }
            >
              Export Excel
            </Button>
            <Button
              variant="accent"
              size="md"
              onClick={handleExportPdf}
              loading={exporting === "pdf"}
              leftIcon={
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
              }
            >
              Export PDF
            </Button>
          </div>
        </div>
      </div>

      {/* ── Summary Stats ─────────────────────────────────────────────────── */}
      {!loading && logs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Total Record", value: total, color: "text-slate-200" },
            { label: "Hadir",        value: hadir, color: "text-emerald-400" },
            { label: "Terlambat",    value: terlambat, color: "text-amber-400" },
          ].map((s) => (
            <div key={s.label} className="glass-card p-4 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Error ─────────────────────────────────────────────────────────── */}
      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* ── Data Table ────────────────────────────────────────────────────── */}
      <div className="glass-card overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5 flex justify-between items-center">
          <div>
            <h2 className="font-semibold text-slate-200">Data Absensi</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {dateFrom === dateTo ? dateFrom : `${dateFrom} – ${dateTo}`}
              {departemen ? ` · ${departemen}` : ""}
            </p>
          </div>
          <span className="text-xs text-slate-500">{total} record</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size={28} className="text-indigo-400" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            Tidak ada data untuk filter yang dipilih
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>Departemen</th>
                  <th>Waktu</th>
                  <th>Status</th>
                  <th>Akurasi</th>
                  <th>Device</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="font-medium text-slate-200">
                      {log.employee_nama ?? <span className="text-slate-500 italic">Tidak dikenali</span>}
                    </td>
                    <td className="text-slate-400">{log.employee_departemen ?? "—"}</td>
                    <td className="font-mono text-sm text-slate-300">{formatDT(log.timestamp)}</td>
                    <td><AttendanceBadge status={log.status} /></td>
                    <td>
                      {log.confidence_score != null ? (
                        <span className={`text-xs font-medium ${
                          log.confidence_score >= 0.8 ? "text-emerald-400" :
                          log.confidence_score >= 0.6 ? "text-amber-400" : "text-red-400"
                        }`}>
                          {Math.round(log.confidence_score * 100)}%
                        </span>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                    <td className="text-slate-500 text-xs">{log.device_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
