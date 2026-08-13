"use client";

/**
 * components/kiosk/ScanResult.tsx
 * Overlay panel showing face scan result: success, error, or duplicate.
 */

import { useEffect, useState } from "react";
import type { ScanResponse } from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";

type ScanState = "idle" | "scanning" | "success" | "terlambat" | "error" | "duplicate";

interface ScanResultProps {
  state: ScanState;
  result?: ScanResponse;
  onDismiss?: () => void;
  autoDismissMs?: number;
}

export function ScanResult({
  state,
  result,
  onDismiss,
  autoDismissMs = 5000,
}: ScanResultProps) {
  const [progress, setProgress] = useState(100);

  // Auto-dismiss countdown
  useEffect(() => {
    if (state !== "success" && state !== "terlambat" && state !== "error" && state !== "duplicate") {
      setTimeout(() => setProgress(100), 0);
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(100);
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 100 - (elapsed / autoDismissMs) * 100);
      setProgress(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        onDismiss?.();
      }
    }, 50);

    return () => clearInterval(timer);
  }, [state, autoDismissMs, onDismiss]);

  if (state === "idle") return null;

  // ── Scanning state ──────────────────────────────────────────────────────────
  if (state === "scanning") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full border-4 border-indigo-500/30 border-t-indigo-400 animate-spin" />
          <p className="text-indigo-300 text-sm font-medium animate-pulse">
            Memindai wajah...
          </p>
        </div>
      </div>
    );
  }

  // ── Success state (hadir/terlambat) ─────────────────────────────────────────
  if ((state === "success" || state === "terlambat") && result?.employee) {
    const isLate    = state === "terlambat" || result.status === "terlambat";
    const timeStr   = result.timestamp
      ? new Date(result.timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      : new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
        <div
          className={`
            glass-card p-8 max-w-sm w-full mx-4 text-center animate-success-burst
            ${isLate ? "border-amber-500/30" : "border-emerald-500/30"}
          `}
          style={{ borderColor: isLate ? "rgba(245,158,11,0.3)" : "rgba(16,185,129,0.3)" }}
        >
          {/* Success Icon */}
          <div
            className={`mx-auto mb-5 w-20 h-20 rounded-full flex items-center justify-center
              ${isLate ? "bg-amber-500/20 glow-amber" : "bg-emerald-500/20 glow-green"}
            `}
            style={{ boxShadow: isLate ? "0 0 30px rgba(245,158,11,0.4)" : "0 0 30px rgba(16,185,129,0.4)" }}
          >
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke={isLate ? "#f59e0b" : "#10b981"}
              strokeWidth="2.5"
            >
              {isLate ? (
                <>
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" strokeLinecap="round" strokeLinejoin="round" />
                </>
              ) : (
                <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </svg>
          </div>

          {/* Employee info */}
          <div className="flex flex-col items-center gap-2 mb-5">
            <Avatar
              src={result.employee.foto_profil}
              name={result.employee.nama}
              size="xl"
            />
            <div>
              <p className="text-xl font-bold text-white mt-3">
                {result.employee.nama}
              </p>
              <p className="text-slate-400 text-sm">
                {result.employee.jabatan} · {result.employee.departemen}
              </p>
            </div>
          </div>

          {/* Status */}
          <div
            className={`rounded-xl py-3 px-4 mb-4 ${
              isLate ? "bg-amber-500/10 border border-amber-500/30" : "bg-emerald-500/10 border border-emerald-500/30"
            }`}
          >
            <p className={`text-2xl font-bold ${isLate ? "text-amber-400" : "text-emerald-400"}`}>
              {isLate ? "⏰ Terlambat" : "✅ Hadir"}
            </p>
            <p className="text-slate-400 text-sm mt-0.5">Pukul {timeStr}</p>
          </div>

          {/* Confidence */}
          {result.confidence_score && (
            <p className="text-xs text-slate-500">
              Tingkat kepercayaan: {Math.round(result.confidence_score * 100)}%
            </p>
          )}

          {/* Auto-dismiss progress */}
          <div className="mt-4 h-1 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-none ${isLate ? "bg-amber-500" : "bg-emerald-500"}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Duplicate state ─────────────────────────────────────────────────────────
  if (state === "duplicate") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
        <div className="glass-card p-8 max-w-sm w-full mx-4 text-center animate-success-burst border-blue-500/30">
          <div className="mx-auto mb-5 w-20 h-20 rounded-full bg-blue-500/20 flex items-center justify-center"
               style={{ boxShadow: "0 0 30px rgba(59,130,246,0.4)" }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" />
              <circle cx="12" cy="16" r="0.5" fill="#60a5fa" />
            </svg>
          </div>
          <p className="text-xl font-bold text-blue-400 mb-2">Sudah Absen</p>
          <p className="text-slate-400 text-sm">
            {result?.message ?? "Anda baru saja melakukan absensi. Silakan coba lagi nanti."}
          </p>
          <div className="mt-4 h-1 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-blue-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    );
  }

  // ── Error / Not recognized ──────────────────────────────────────────────────
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card p-8 max-w-sm w-full mx-4 text-center animate-success-burst"
           style={{ borderColor: "rgba(239,68,68,0.3)" }}>
        <div className="mx-auto mb-5 w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center"
             style={{ boxShadow: "0 0 30px rgba(239,68,68,0.4)" }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" strokeLinecap="round" />
            <line x1="9" y1="9" x2="15" y2="15" strokeLinecap="round" />
          </svg>
        </div>
        <p className="text-xl font-bold text-red-400 mb-2">Wajah Tidak Dikenali</p>
        <p className="text-slate-400 text-sm">
          {result?.message ?? "Pastikan wajah menghadap kamera dengan jelas dan pencahayaan cukup."}
        </p>
        <p className="mt-3 text-xs text-slate-500">
          Jika masalah berlanjut, hubungi HR untuk bantuan.
        </p>
        <div className="mt-4 h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-red-500" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}

export type { ScanState };
