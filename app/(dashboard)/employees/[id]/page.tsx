"use client";

/**
 * app/(dashboard)/employees/[id]/page.tsx
 * Employee detail page with edit form, face upload, and attendance history.
 */

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import {
  employeesApi,
  attendanceApi,
  type Employee,
  type AttendanceLog,
  type EmployeeUpdate,
  formatTime,
} from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { FaceBadge, AttendanceBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { EmployeeForm } from "@/components/employees/EmployeeForm";
import { FaceUpload } from "@/components/employees/FaceUpload";

interface PageProps {
  params: Promise<{ id: string }>;
}

function formatDateTime(ts: string): string {
  return new Date(ts).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EmployeeDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const router  = useRouter();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [logs,     setLogs]     = useState<AttendanceLog[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [logsLoading, setLogsLoading] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [faceOpen, setFaceOpen] = useState(false);

  // Load employee
  useEffect(() => {
    employeesApi.get(id)
      .then((emp) => { setEmployee(emp); setLoading(false); })
      .catch(() => { router.push("/employees"); });
  }, [id, router]);

  // Load attendance history
  useEffect(() => {
    attendanceApi.list({ employee_id: id, page_size: 30 })
      .then((res) => { setLogs(res.data); setLogsLoading(false); })
      .catch(() => setLogsLoading(false));
  }, [id]);

  const handleUpdate = async (data: EmployeeUpdate) => {
    const updated = await employeesApi.update(id, data);
    setEmployee(updated);
    setEditOpen(false);
  };

  const handleFaceUpload = async (files: File[]) => {
    await employeesApi.registerFace(id, files);
    const updated = await employeesApi.get(id);
    setEmployee(updated);
    setFaceOpen(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Spinner size={32} className="text-indigo-400" />
      </div>
    );
  }

  if (!employee) return null;

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start gap-3 flex-wrap">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">{employee.nama}</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {employee.jabatan} · {employee.departemen}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setFaceOpen(true)}
            leftIcon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M4 7V4h3M17 4h3v3M4 17v3h3M17 17v3h3" />
              </svg>
            }
          >
            {employee.face_registered ? "Update Wajah" : "Daftarkan Wajah"}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setEditOpen(true)}
            leftIcon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            }
          >
            Edit Data
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Profile Card ─────────────────────────────────────────────────── */}
        <div className="glass-card p-6 space-y-5">
          {/* Avatar */}
          <div className="flex flex-col items-center text-center gap-3">
            <Avatar src={employee.foto_profil} name={employee.nama} size="xl" />
            <div>
              <p className="font-semibold text-white text-lg">{employee.nama}</p>
              <p className="text-slate-400 text-sm">{employee.jabatan}</p>
            </div>
            <FaceBadge registered={employee.face_registered} />
          </div>

          {/* Details */}
          <div className="space-y-3 text-sm">
            {[
              { label: "NIK", value: employee.nik, mono: true },
              { label: "Departemen", value: employee.departemen },
              { label: "Jam Masuk", value: formatTime(employee.jam_masuk) },
              { label: "Jam Pulang", value: formatTime(employee.jam_keluar) },
              { label: "Toleransi", value: `${employee.toleransi_menit} menit` },
              { label: "Status", value: employee.is_active ? "Aktif" : "Nonaktif" },
            ].map(({ label, value, mono }) => (
              <div key={label} className="flex justify-between items-center py-2 border-b border-white/5 last:border-0">
                <span className="text-slate-500 text-xs">{label}</span>
                <span className={`text-slate-200 text-xs ${mono ? "font-mono" : ""}`}>
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* Terdaftar sejak */}
          <p className="text-xs text-slate-600 text-center">
            Terdaftar{" "}
            {new Date(employee.created_at).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        {/* ── Attendance History ────────────────────────────────────────────── */}
        <div className="lg:col-span-2 glass-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5">
            <h2 className="font-semibold text-slate-200">Riwayat Absensi</h2>
            <p className="text-xs text-slate-500 mt-0.5">30 data terbaru</p>
          </div>

          {logsLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size={24} className="text-indigo-400" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <p className="text-slate-500 text-sm">Belum ada riwayat absensi</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tanggal & Waktu</th>
                    <th>Status</th>
                    <th>Device</th>
                    <th>Akurasi</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="text-slate-300 text-sm font-mono">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td><AttendanceBadge status={log.status} /></td>
                      <td className="text-slate-500 text-xs">{log.device_id}</td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Edit Modal ────────────────────────────────────────────────────── */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Data — ${employee.nama}`}
        size="lg"
      >
        <EmployeeForm
          initial={employee}
          onSubmit={handleUpdate}
          submitLabel="Simpan Perubahan"
        />
      </Modal>

      {/* ── Face Upload Modal ─────────────────────────────────────────────── */}
      <Modal
        open={faceOpen}
        onClose={() => setFaceOpen(false)}
        title={`Daftarkan Wajah — ${employee.nama}`}
        size="md"
      >
        <FaceUpload onUpload={handleFaceUpload} maxPhotos={5} />
      </Modal>
    </div>
  );
}
