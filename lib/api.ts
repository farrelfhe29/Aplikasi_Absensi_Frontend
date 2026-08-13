/**
 * lib/api.ts
 * Centralized API client untuk komunikasi dengan backend FastAPI.
 * Handles: JWT injection, auto-refresh, typed responses.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ─── Time Format Helper ───────────────────────────────────────────────────────

/**
 * Memformat string waktu dari backend ("HH:MM:SS" atau "HH:MM") menjadi "HH:MM".
 * Backend Python serializes `time` object sebagai "HH:MM:SS".
 *
 * @example
 * formatTime("08:00:00") // → "08:00"
 * formatTime("17:30")    // → "17:30"
 * formatTime(null)       // → "-"
 */
export function formatTime(t: string | null | undefined): string {
  if (!t) return "-";
  return t.length >= 5 ? t.slice(0, 5) : t;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiError {
  detail: string;
  status?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ─── Auth Types ───────────────────────────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserResponse {
  id: string;
  nama: string;
  email: string;
  role: "super_admin" | "hr" | "manager";
  is_active: boolean;
  created_at: string;
}

// ─── Employee Types ───────────────────────────────────────────────────────────

export interface Employee {
  id: string;
  nama: string;
  nik: string;
  departemen: string;
  jabatan: string;
  jam_masuk: string;
  jam_keluar: string;
  toleransi_menit: number;
  face_registered: boolean;
  foto_profil: string | null;
  is_active: boolean;
  created_at: string;
}

export interface EmployeeCreate {
  nama: string;
  nik: string;
  departemen: string;
  jabatan: string;
  jam_masuk?: string;
  jam_keluar?: string;
  toleransi_menit?: number;
}

export interface EmployeeUpdate extends Partial<EmployeeCreate> {}

export interface FaceRegistrationResponse {
  success: boolean;
  message: string;
  employee_id: string;
  face_registered: boolean;
  photos_processed: number;
}

// ─── Attendance Types ─────────────────────────────────────────────────────────

export type AttendanceStatus = "hadir" | "terlambat" | "tidak_dikenali" | "duplikat";

export interface AttendanceLog {
  id: string;
  employee_id: string | null;
  employee_nama: string | null;
  employee_departemen: string | null;
  // Nama field disesuaikan dengan backend: employee_foto
  employee_foto: string | null;
  timestamp: string;
  status: AttendanceStatus;
  device_id: string;
  confidence_score: number | null;
  foto_capture: string | null;
}

export interface AttendanceStats {
  // Field names disesuaikan dengan backend response
  total_karyawan: number;
  hadir: number;
  terlambat: number;
  belum_absen: number;
  tidak_dikenali: number;
  persentase_kehadiran: number;
  date: string;
}

export interface ScanResponse {
  success: boolean;
  status: AttendanceStatus;
  message: string;
  // Nested employee object (sesuai backend baru)
  employee?: {
    id: string;
    nama: string;
    departemen: string | null;
    jabatan: string | null;
    foto_profil: string | null;
  };
  confidence_score?: number;
  timestamp?: string;
  attendance_log_id?: string;
}

// ─── Photo URL Helper ─────────────────────────────────────────────────────────

/**
 * Mengkonversi path foto relatif dari backend ke URL penuh.
 * Backend menyimpan path seperti "captures/abc.jpg" atau "uploads/profiles/xyz.jpg".
 * Fungsi ini menambahkan base URL agar bisa ditampilkan di browser.
 *
 * @example
 * getPhotoUrl("captures/abc.jpg") // → "http://localhost:8000/uploads/captures/abc.jpg"
 * getPhotoUrl(null)               // → null
 */
export function getPhotoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  // Jika sudah berupa URL penuh, kembalikan apa adanya
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  // Hapus leading slash jika ada
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${API_URL}/uploads/${cleanPath}`;
}

// ─── Core Fetch Wrapper ───────────────────────────────────────────────────────

type FetchOptions = {
  method?: string;
  body?: FormData | Record<string, unknown> | null;
  headers?: Record<string, string>;
  skipAuth?: boolean;
};

async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const { method = "GET", body, headers: extraHeaders = {}, skipAuth = false } = options;

  const headers: Record<string, string> = { ...extraHeaders };

  // Inject JWT token dari localStorage (client-side only)
  if (!skipAuth && typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  // Tentukan Content-Type: jangan set jika FormData (browser akan set boundary otomatis)
  let rawBody: BodyInit | null = null;
  if (body instanceof FormData) {
    rawBody = body;
  } else if (body !== null && body !== undefined) {
    headers["Content-Type"] = "application/json";
    rawBody = JSON.stringify(body);
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: rawBody,
  });

  // Handle 401 Unauthorized — coba refresh token
  if (res.status === 401 && !skipAuth) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      // Retry request dengan token baru
      return apiFetch<T>(path, options);
    } else {
      // Clear auth dan redirect ke login
      if (typeof window !== "undefined") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        window.location.href = "/login";
      }
      throw new Error("Sesi berakhir. Silakan login kembali.");
    }
  }

  if (!res.ok) {
    let errorDetail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      errorDetail = errJson.detail ?? errorDetail;
    } catch {}
    throw new Error(errorDetail);
  }

  // Handle 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

/** Coba refresh access token menggunakan refresh_token yang ada. */
async function tryRefreshToken(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const refresh = localStorage.getItem("refresh_token");
  if (!refresh) return false;

  try {
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) return false;
    const data: TokenResponse = await res.json();
    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("refresh_token", data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export const authApi = {
  login: (payload: LoginPayload) =>
    apiFetch<TokenResponse>("/api/v1/auth/login", {
      method: "POST",
      body: payload as unknown as Record<string, unknown>,
      skipAuth: true,
    }),

  me: () => apiFetch<UserResponse>("/api/v1/auth/me"),

  createUser: (payload: Record<string, unknown>) =>
    apiFetch<UserResponse>("/api/v1/auth/users", { method: "POST", body: payload }),

  /** Seed user super_admin default (hanya jika database kosong) */
  seed: () => apiFetch<{ seeded: boolean; message: string; email?: string; password?: string }>(
    "/api/v1/auth/seed",
    { method: "POST", skipAuth: true }
  ),
};

// ─── Employees API ────────────────────────────────────────────────────────────

export const employeesApi = {
  list: (params?: {
    page?: number;
    page_size?: number;
    departemen?: string;
    search?: string;
    is_active?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.page !== undefined)      qs.set("page", String(params.page));
    if (params?.page_size !== undefined)  qs.set("page_size", String(params.page_size));
    if (params?.departemen)  qs.set("departemen", params.departemen);
    if (params?.search)      qs.set("search", params.search);
    if (params?.is_active !== undefined) qs.set("is_active", String(params.is_active));
    return apiFetch<PaginatedResponse<Employee>>(`/api/v1/employees?${qs}`);
  },

  get: (id: string) => apiFetch<Employee>(`/api/v1/employees/${id}`),

  create: (data: EmployeeCreate) =>
    apiFetch<Employee>("/api/v1/employees", {
      method: "POST",
      body: data as unknown as Record<string, unknown>,
    }),

  update: (id: string, data: EmployeeUpdate) =>
    apiFetch<Employee>(`/api/v1/employees/${id}`, {
      method: "PUT",
      body: data as unknown as Record<string, unknown>,
    }),

  delete: (id: string) =>
    apiFetch<void>(`/api/v1/employees/${id}`, { method: "DELETE" }),

  registerFace: (id: string, photos: File[]) => {
    const form = new FormData();
    photos.forEach((p) => form.append("photos", p));
    return apiFetch<FaceRegistrationResponse>(`/api/v1/employees/${id}/face`, {
      method: "POST",
      body: form,
    });
  },

  faceStatus: (id: string) =>
    apiFetch<{ employee_id: string; nama: string; face_registered: boolean; foto_profil: string | null }>(
      `/api/v1/employees/${id}/face`
    ),
};

// ─── Attendance API ───────────────────────────────────────────────────────────

export const attendanceApi = {
  scan: (photo: Blob, deviceId = "kiosk-web") => {
    const form = new FormData();
    form.append("photo", photo, "capture.jpg");
    return apiFetch<ScanResponse>(
      `/api/v1/attendance/scan?device_id=${encodeURIComponent(deviceId)}`,
      { method: "POST", body: form, skipAuth: true }
    );
  },

  list: (params?: {
    page?: number;
    page_size?: number;
    date_filter?: string;
    departemen?: string;
    status?: string;
    employee_id?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.page)         qs.set("page", String(params.page));
    if (params?.page_size)    qs.set("page_size", String(params.page_size));
    if (params?.date_filter)  qs.set("date_filter", params.date_filter);
    if (params?.departemen)   qs.set("departemen", params.departemen);
    if (params?.status)       qs.set("status", params.status);
    if (params?.employee_id)  qs.set("employee_id", params.employee_id);
    return apiFetch<PaginatedResponse<AttendanceLog>>(`/api/v1/attendance?${qs}`);
  },

  today: (departemen?: string) => {
    const qs = departemen ? `?departemen=${encodeURIComponent(departemen)}` : "";
    return apiFetch<PaginatedResponse<AttendanceLog>>(`/api/v1/attendance/today${qs}`);
  },

  stats: (departemen?: string) => {
    const qs = departemen ? `?departemen=${encodeURIComponent(departemen)}` : "";
    return apiFetch<AttendanceStats>(`/api/v1/attendance/stats${qs}`);
  },
};

// ─── Reports API ──────────────────────────────────────────────────────────────

export const reportsApi = {
  exportExcel: async (params: {
    start_date?: string;
    end_date?: string;
    departemen?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.start_date)  qs.set("start_date", params.start_date);
    if (params.end_date)    qs.set("end_date", params.end_date);
    if (params.departemen) qs.set("departemen", params.departemen);
    qs.set("format", "excel");

    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const res = await fetch(`${API_URL}/api/v1/reports/export?${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Gagal export Excel");
    const blob = await res.blob();
    return blob;
  },

  exportPdf: async (params: {
    start_date?: string;
    end_date?: string;
    departemen?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params.start_date)  qs.set("start_date", params.start_date);
    if (params.end_date)    qs.set("end_date", params.end_date);
    if (params.departemen) qs.set("departemen", params.departemen);
    qs.set("format", "pdf");

    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const res = await fetch(`${API_URL}/api/v1/reports/export?${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Gagal export PDF");
    const blob = await res.blob();
    return blob;
  },
};
