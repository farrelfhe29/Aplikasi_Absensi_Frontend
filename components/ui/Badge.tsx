/**
 * components/ui/Badge.tsx
 * Status badges for attendance status, face registration, roles.
 */

import type { AttendanceStatus } from "@/lib/api";

// ─── Attendance Status Badge ──────────────────────────────────────────────────

const statusConfig: Record<
  AttendanceStatus,
  { label: string; dot: string; className: string }
> = {
  hadir: {
    label: "Hadir",
    dot: "bg-emerald-400",
    className: "badge badge-hadir",
  },
  terlambat: {
    label: "Terlambat",
    dot: "bg-amber-400",
    className: "badge badge-terlambat",
  },
  tidak_dikenali: {
    label: "Tidak Dikenali",
    dot: "bg-gray-400",
    className: "badge badge-tidak-dikenali",
  },
  duplikat: {
    label: "Duplikat",
    dot: "bg-gray-400",
    className: "badge badge-tidak-dikenali",
  },
};

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  const cfg = statusConfig[status] ?? statusConfig.tidak_dikenali;
  return (
    <span className={cfg.className}>
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Face Registration Badge ──────────────────────────────────────────────────

export function FaceBadge({ registered }: { registered: boolean }) {
  return registered ? (
    <span className="badge badge-face-registered">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Wajah Terdaftar
    </span>
  ) : (
    <span className="badge badge-face-not-registered">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" />
        <circle cx="12" cy="16" r="0.5" fill="currentColor" />
      </svg>
      Belum Daftar
    </span>
  );
}

// ─── Role Badge ───────────────────────────────────────────────────────────────

const roleConfig: Record<string, { label: string; className: string }> = {
  super_admin: { label: "Super Admin", className: "badge badge-face-registered" },
  hr:          { label: "HR",          className: "badge badge-hadir" },
  manager:     { label: "Manager",     className: "badge badge-terlambat" },
};

export function RoleBadge({ role }: { role: string }) {
  const cfg = roleConfig[role] ?? { label: role, className: "badge badge-tidak-dikenali" };
  return <span className={cfg.className}>{cfg.label}</span>;
}

// ─── Generic Badge ────────────────────────────────────────────────────────────

interface BadgeProps {
  children: React.ReactNode;
  variant?: "green" | "amber" | "red" | "gray" | "cyan";
  className?: string;
}

const genericVariants: Record<string, string> = {
  green: "badge badge-hadir",
  amber: "badge badge-terlambat",
  red:   "badge badge-tidak-hadir",
  gray:  "badge badge-tidak-dikenali",
  cyan:  "badge badge-face-registered",
};

export function Badge({ children, variant = "gray", className = "" }: BadgeProps) {
  return (
    <span className={`${genericVariants[variant]} ${className}`}>{children}</span>
  );
}
