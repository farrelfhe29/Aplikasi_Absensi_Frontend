"use client";

/**
 * components/employees/EmployeeForm.tsx
 * Form untuk tambah atau edit data karyawan.
 */

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { Employee, EmployeeCreate } from "@/lib/api";
import { FaceUpload } from "./FaceUpload";

interface EmployeeFormProps {
  initial?: Partial<Employee>;
  onSubmit: (data: EmployeeCreate, facePhotos?: File[]) => Promise<void>;
  submitLabel?: string;
  showFaceUpload?: boolean;
}

const DEPARTMENTS = [
  "Engineering", "Product", "Design", "Marketing",
  "Sales", "Finance", "HR", "Operations", "Legal", "Management",
];

export function EmployeeForm({
  initial,
  onSubmit,
  submitLabel = "Simpan Karyawan",
  showFaceUpload = false,
}: EmployeeFormProps) {
  const [form, setForm] = useState<EmployeeCreate>({
    nama:             initial?.nama             ?? "",
    nik:              initial?.nik              ?? "",
    departemen:       initial?.departemen       ?? "",
    jabatan:          initial?.jabatan          ?? "",
    jam_masuk:        initial?.jam_masuk        ?? "08:00",
    jam_keluar:       initial?.jam_keluar       ?? "17:00",
    toleransi_menit:  initial?.toleransi_menit  ?? 15,
  });

  const [facePhotos, setFacePhotos] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "toleransi_menit" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    // If face upload is shown, we might require at least 1 photo for new employees
    // But let's allow saving without photos if they want to skip it, or we can enforce it.
    // We'll pass whatever they selected.
    
    setLoading(true);
    try {
      await onSubmit(form, facePhotos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* ── Data Diri ── */}
      <div className="space-y-5">
        <h3 className="text-sm font-semibold text-slate-200 border-b border-white/5 pb-2">Data Diri & Posisi</h3>
        
        {/* Row: Nama & NIK */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="emp-nama" className="block text-xs font-medium text-slate-400 mb-1.5">
              Nama Lengkap <span className="text-red-400">*</span>
            </label>
            <input
              id="emp-nama"
              name="nama"
              type="text"
              required
              placeholder="Budi Santoso"
              value={form.nama}
              onChange={handleChange}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="emp-nik" className="block text-xs font-medium text-slate-400 mb-1.5">
              NIK / ID Karyawan <span className="text-red-400">*</span>
            </label>
            <input
              id="emp-nik"
              name="nik"
              type="text"
              required
              placeholder="EMP-001"
              value={form.nik}
              onChange={handleChange}
              className="input-field"
            />
          </div>
        </div>

        {/* Row: Departemen & Jabatan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="emp-departemen" className="block text-xs font-medium text-slate-400 mb-1.5">
              Departemen <span className="text-red-400">*</span>
            </label>
            <select
              id="emp-departemen"
              name="departemen"
              required
              value={form.departemen}
              onChange={handleChange}
              className="input-field"
            >
              <option value="">Pilih Departemen</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="emp-jabatan" className="block text-xs font-medium text-slate-400 mb-1.5">
              Jabatan <span className="text-red-400">*</span>
            </label>
            <input
              id="emp-jabatan"
              name="jabatan"
              type="text"
              required
              placeholder="Software Engineer"
              value={form.jabatan}
              onChange={handleChange}
              className="input-field"
            />
          </div>
        </div>

        {/* Row: Jam Kerja */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="emp-jam-masuk" className="block text-xs font-medium text-slate-400 mb-1.5">
              Jam Masuk
            </label>
            <input
              id="emp-jam-masuk"
              name="jam_masuk"
              type="time"
              value={form.jam_masuk}
              onChange={handleChange}
              className="input-field"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div>
            <label htmlFor="emp-jam-pulang" className="block text-xs font-medium text-slate-400 mb-1.5">
              Jam Keluar
            </label>
            <input
              id="emp-jam-pulang"
              name="jam_keluar"
              type="time"
              value={form.jam_keluar}
              onChange={handleChange}
              className="input-field"
              style={{ colorScheme: "dark" }}
            />
          </div>
          <div>
            <label htmlFor="emp-toleransi" className="block text-xs font-medium text-slate-400 mb-1.5">
              Toleransi (menit)
            </label>
            <input
              id="emp-toleransi"
              name="toleransi_menit"
              type="number"
              min={0}
              max={120}
              value={form.toleransi_menit}
              onChange={handleChange}
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* ── Registrasi Wajah ── */}
      {showFaceUpload && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-200 border-b border-white/5 pb-2">Registrasi Wajah (Opsional)</h3>
          <FaceUpload 
            onChange={setFacePhotos} 
            maxPhotos={5} 
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Submit */}
      <Button
        type="submit"
        variant="accent"
        size="md"
        loading={loading}
        className="w-full"
      >
        {submitLabel}
      </Button>
    </form>
  );
}
