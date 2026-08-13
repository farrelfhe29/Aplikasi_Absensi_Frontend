"use client";

/**
 * components/dashboard/FilterBar.tsx
 * Filter bar for attendance logs: department, status, date.
 */

import { useState, useEffect } from "react";

interface FilterBarProps {
  departments: string[];
  onFilterChange: (filters: {
    departemen?: string;
    status?: string;
    date?: string;
  }) => void;
  loading?: boolean;
}

const statusOptions = [
  { value: "",               label: "Semua Status" },
  { value: "hadir",          label: "Hadir" },
  { value: "terlambat",      label: "Terlambat" },
  { value: "tidak_dikenali", label: "Tidak Dikenali" },
];

export function FilterBar({ departments, onFilterChange, loading = false }: FilterBarProps) {
  const [departemen, setDepartemen] = useState("");
  const [status,     setStatus]     = useState("");
  const [date,       setDate]       = useState("");

  useEffect(() => {
    onFilterChange({
      departemen: departemen || undefined,
      status:     status     || undefined,
      date:       date       || undefined,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departemen, status, date]);

  const handleReset = () => {
    setDepartemen("");
    setStatus("");
    setDate("");
  };

  const hasFilters = Boolean(departemen || status || date);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Department filter */}
      <select
        id="filter-departemen"
        value={departemen}
        onChange={(e) => setDepartemen(e.target.value)}
        disabled={loading}
        className="input-field w-auto min-w-36 text-sm"
      >
        <option value="">Semua Departemen</option>
        {departments.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      {/* Status filter */}
      <select
        id="filter-status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        disabled={loading}
        className="input-field w-auto min-w-36 text-sm"
      >
        {statusOptions.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      {/* Date filter */}
      <input
        id="filter-date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        disabled={loading}
        className="input-field w-auto text-sm"
        style={{ colorScheme: "dark" }}
      />

      {/* Reset button */}
      {hasFilters && (
        <button
          onClick={handleReset}
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors px-3 py-2 rounded-lg hover:bg-white/5"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 .49-3" />
          </svg>
          Reset Filter
        </button>
      )}
    </div>
  );
}
