"use client";

/**
 * app/(dashboard)/employees/page.tsx
 * Employee list with search, filters, add/edit, and face registration modal.
 */

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  employeesApi,
  type Employee,
  type EmployeeCreate,
} from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { FaceBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { EmployeeForm } from "@/components/employees/EmployeeForm";
import { FaceUpload } from "@/components/employees/FaceUpload";

/** Format "08:00:00" → "08:00" (trim detik dari backend) */
function formatTime(t: string | null | undefined): string {
  if (!t) return "-";
  return t.length >= 5 ? t.slice(0, 5) : t;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  const [loading,   setLoading]   = useState(true);

  const [search,      setSearch]      = useState("");
  const [deptFilter,  setDeptFilter]  = useState("");
  const [activeFilter, setActiveFilter] = useState<boolean>(true);

  // Modals
  const [addModalOpen,  setAddModalOpen]  = useState(false);
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [selectedEmp,   setSelectedEmp]   = useState<Employee | null>(null);

  // Confirm deactivate modal
  const [confirmEmp,    setConfirmEmp]    = useState<Employee | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const PAGE_SIZE = 20;

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await employeesApi.list({
        page,
        page_size: PAGE_SIZE,
        search:    search  || undefined,
        departemen: deptFilter || undefined,
        is_active:  activeFilter,
      });
      setEmployees(res.data);
      setTotal(res.total);
    } catch (err) {
      console.error("Failed to load employees:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter, activeFilter]);

  useEffect(() => {
    const t = setTimeout(loadEmployees, 300);
    return () => clearTimeout(t);
  }, [loadEmployees]);

  /**
   * handleCreate — menerima data karyawan DAN facePhotos opsional.
   * Setelah karyawan dibuat, jika ada foto langsung register wajah.
   * Jika tidak ada foto, buka modal registrasi wajah manual.
   */
  const handleCreate = async (data: EmployeeCreate, facePhotos?: File[]) => {
    const emp = await employeesApi.create(data);
    setAddModalOpen(false);
    setEmployees((prev) => [emp, ...prev]);
    setTotal((t) => t + 1);

    // Jika ada foto yang diupload langsung dari form, daftarkan sekarang
    if (facePhotos && facePhotos.length > 0) {
      try {
        await employeesApi.registerFace(emp.id, facePhotos);
        // Refresh data karyawan untuk update face_registered status
        const updated = await employeesApi.get(emp.id);
        setEmployees((prev) =>
          prev.map((e) => (e.id === emp.id ? updated : e))
        );
      } catch (err) {
        console.error("Gagal mendaftarkan wajah:", err);
        // Walaupun gagal, tetap buka modal wajah agar user bisa coba lagi
        setSelectedEmp(emp);
        setTimeout(() => setFaceModalOpen(true), 300);
      }
    } else {
      // Tidak ada foto — buka modal registrasi wajah
      setSelectedEmp(emp);
      setTimeout(() => {
        setFaceModalOpen(true);
      }, 300);
    }
  };

  const handleRegisterFace = async (files: File[]) => {
    if (!selectedEmp) return;
    await employeesApi.registerFace(selectedEmp.id, files);
    // Refresh employee to show updated face_registered status
    const updated = await employeesApi.get(selectedEmp.id);
    setEmployees((prev) =>
      prev.map((e) => (e.id === selectedEmp.id ? updated : e))
    );
    setFaceModalOpen(false);
    setSelectedEmp(null);
  };

  /** Tampilkan modal konfirmasi sebelum nonaktifkan */
  const handleDeactivateClick = (emp: Employee) => {
    setConfirmEmp(emp);
  };

  /** Eksekusi nonaktifkan setelah konfirmasi */
  const handleDeactivateConfirm = async () => {
    if (!confirmEmp) return;
    setConfirmLoading(true);
    try {
      await employeesApi.delete(confirmEmp.id);
      setEmployees((prev) => prev.filter((e) => e.id !== confirmEmp.id));
      setTotal((t) => t - 1);
      setConfirmEmp(null);
    } catch (err) {
      console.error("Gagal menonaktifkan karyawan:", err);
    } finally {
      setConfirmLoading(false);
    }
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Data Karyawan</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {total} karyawan terdaftar
          </p>
        </div>
        <Button
          variant="accent"
          size="md"
          onClick={() => setAddModalOpen(true)}
          leftIcon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" />
              <line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
            </svg>
          }
        >
          Tambah Karyawan
        </Button>
      </div>

      {/* ── Search & Filters ──────────────────────────────────────────────── */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        {/* Search input */}
        <div className="relative flex-1 min-w-48">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" strokeLinecap="round" />
            </svg>
          </div>
          <input
            id="emp-search"
            type="text"
            placeholder="Cari nama atau NIK..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input-field pl-9 text-sm"
          />
        </div>

        {/* Department filter */}
        <select
          id="emp-dept-filter"
          value={deptFilter}
          onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
          className="input-field w-auto text-sm min-w-36"
        >
          <option value="">Semua Dept.</option>
          {[
            "Engineering", "Product", "Design", "Marketing",
            "Sales", "Finance", "HR", "Operations",
          ].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>

        {/* Active filter */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter(true)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
              activeFilter ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            Aktif
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter(false)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
              !activeFilter ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            Nonaktif
          </button>
        </div>
      </div>

      {/* ── Table ─────────────────────────────────────────────────────────── */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size={28} className="text-indigo-400" />
          </div>
        ) : employees.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-slate-500">Tidak ada karyawan ditemukan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Karyawan</th>
                  <th>NIK</th>
                  <th>Departemen</th>
                  <th>Jabatan</th>
                  <th>Jam Kerja</th>
                  <th>Wajah</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp, idx) => (
                  <tr
                    key={emp.id}
                    className="animate-fade-in-up"
                    style={{ animationDelay: `${idx * 30}ms` }}
                  >
                    {/* Karyawan */}
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar src={emp.foto_profil} name={emp.nama} size="sm" />
                        <div>
                          <p className="font-medium text-slate-200">{emp.nama}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-400 font-mono text-xs">{emp.nik}</td>
                    <td className="text-slate-400">{emp.departemen}</td>
                    <td className="text-slate-400">{emp.jabatan}</td>
                    <td className="text-slate-400 text-xs">
                      {formatTime(emp.jam_masuk)} – {formatTime(emp.jam_keluar)}
                    </td>
                    <td><FaceBadge registered={emp.face_registered} /></td>
                    <td>
                      <div className="flex items-center gap-2">
                        {/* Register face */}
                        <button
                          type="button"
                          title="Daftarkan Wajah"
                          onClick={() => { setSelectedEmp(emp); setFaceModalOpen(true); }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-400 hover:bg-cyan-400/10 transition-all"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M4 7V4h3M17 4h3v3M4 17v3h3M17 17v3h3" />
                          </svg>
                        </button>

                        {/* View detail */}
                        <Link
                          href={`/employees/${emp.id}`}
                          title="Lihat Detail"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-400 hover:bg-indigo-400/10 transition-all"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </Link>

                        {/* Deactivate — tombol dengan type="button" */}
                        <button
                          type="button"
                          title="Nonaktifkan"
                          onClick={() => handleDeactivateClick(emp)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition-all"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-white/5">
            <span className="text-xs text-slate-500">
              Halaman {page} dari {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Sebelumnya
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya →
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Add Employee Modal ─────────────────────────────────────────────── */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Tambah Karyawan Baru"
        size="lg"
      >
        <EmployeeForm
          onSubmit={handleCreate}
          submitLabel="Simpan Karyawan"
          showFaceUpload={true}
        />
      </Modal>

      {/* ── Face Registration Modal ────────────────────────────────────────── */}
      <Modal
        open={faceModalOpen}
        onClose={() => { setFaceModalOpen(false); setSelectedEmp(null); }}
        title={selectedEmp ? `Daftarkan Wajah — ${selectedEmp.nama}` : "Daftarkan Wajah"}
        size="md"
      >
        {selectedEmp && (
          <FaceUpload onUpload={handleRegisterFace} maxPhotos={5} />
        )}
      </Modal>

      {/* ── Confirm Deactivate Modal ───────────────────────────────────────── */}
      <Modal
        open={Boolean(confirmEmp)}
        onClose={() => { if (!confirmLoading) setConfirmEmp(null); }}
        title="Konfirmasi Nonaktifkan"
        size="sm"
      >
        {confirmEmp && (
          <div className="space-y-5">
            {/* Ikon peringatan */}
            <div className="flex items-start gap-4">
              <div className="shrink-0 w-10 h-10 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" strokeLinecap="round" />
                  <circle cx="12" cy="17" r="0.5" fill="#ef4444" />
                </svg>
              </div>
              <div>
                <p className="text-slate-200 font-medium text-sm">
                  Nonaktifkan <span className="text-white font-semibold">{confirmEmp.nama}</span>?
                </p>
                <p className="text-slate-500 text-xs mt-1">
                  Karyawan ini tidak akan bisa melakukan absensi. Data tidak dihapus permanen dan bisa diaktifkan kembali.
                </p>
              </div>
            </div>

            {/* Tombol aksi */}
            <div className="flex gap-3 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="flex-1"
                disabled={confirmLoading}
                onClick={() => setConfirmEmp(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                className="flex-1"
                loading={confirmLoading}
                onClick={handleDeactivateConfirm}
              >
                Ya, Nonaktifkan
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
