"use client";

/**
 * app/(dashboard)/layout.tsx
 * Shared layout for dashboard pages: sidebar + topbar.
 * Protected — redirects to /login if not authenticated.
 */

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRequireAuth } from "@/hooks/useAuth";
import { useWebSocket } from "@/hooks/useWebSocket";
import { clearTokens } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Spinner } from "@/components/ui/Spinner";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  {
    href: "/",
    label: "Dashboard",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    href: "/employees",
    label: "Karyawan",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    href: "/reports",
    label: "Laporan",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useRequireAuth();
  const pathname          = usePathname();
  const router            = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  // WebSocket connection indicator
  const { connected } = useWebSocket();

  const handleLogout = () => {
    clearTokens();
    router.push("/login");
  };

  // Show loader while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f1e]">
        <div className="flex flex-col items-center gap-4">
          <Spinner size={36} className="text-indigo-400" />
          <p className="text-slate-400 text-sm">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const sidebarWidth = collapsed ? "w-16" : "w-60";

  return (
    <div className="min-h-screen flex">
      {/* ── Sidebar ───────────────────────────────────────────────────────── */}
      <aside
        className={`sidebar ${sidebarWidth} flex flex-col transition-all duration-300`}
      >
        {/* Logo */}
        <div
          className={`flex items-center gap-3 px-4 py-5 border-b border-white/5 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, #6366f1, #22d3ee)" }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M6 20v-2a6 6 0 0 1 12 0v2" strokeLinecap="round" />
              <circle cx="12" cy="8" r="1" fill="white" />
            </svg>
          </div>
          {!collapsed && (
            <div>
              <p className="font-bold text-sm text-white">AbsensiAI</p>
              <p className="text-[10px] text-slate-500">Face Recognition</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`sidebar-item ${isActive ? "active" : ""} ${
                  collapsed ? "justify-center px-0 mx-2" : ""
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}

          {/* Divider */}
          <div className="mx-3 my-2 border-t border-white/5" />

          {/* Kiosk link */}
          <a
            href="/kiosk"
            target="_blank"
            rel="noopener noreferrer"
            title={collapsed ? "Buka Kiosk" : undefined}
            className={`sidebar-item ${collapsed ? "justify-center px-0 mx-2" : ""}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            {!collapsed && <span>Buka Kiosk</span>}
          </a>
        </nav>

        {/* Bottom: User info + collapse */}
        <div className="border-t border-white/5 p-3 space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-2 px-2 py-2 rounded-xl bg-white/[0.03]">
              <Avatar name={user.nama} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-slate-200 truncate">{user.nama}</p>
                <p className="text-[10px] text-slate-500 capitalize">{user.role.replace("_", " ")}</p>
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                className="text-slate-600 hover:text-red-400 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="w-full flex items-center justify-center p-2 rounded-xl text-slate-600 hover:text-slate-400 hover:bg-white/5 transition-all"
            title={collapsed ? "Perlebar Sidebar" : "Perkecil Sidebar"}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
            >
              <polyline points="15 18 9 12 15 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </aside>

      {/* ── Main content ──────────────────────────────────────────────────── */}
      <main
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          collapsed ? "ml-16" : "ml-60"
        }`}
      >
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-white/5 bg-[#0a0f1e]/80 backdrop-blur-md">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-3">
              {/* Page title via breadcrumb (dynamic) */}
              <h2 className="text-sm font-semibold text-slate-200">
                {navItems.find((n) =>
                  n.href === "/" ? pathname === "/" : pathname.startsWith(n.href)
                )?.label ?? "Dashboard"}
              </h2>
            </div>

            {/* Right: WS indicator + user */}
            <div className="flex items-center gap-4">
              {/* WebSocket indicator */}
              <div className="flex items-center gap-1.5 text-xs">
                <span
                  className={`w-2 h-2 rounded-full ${
                    connected ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
                  }`}
                />
                <span className={connected ? "text-emerald-400" : "text-slate-600"}>
                  {connected ? "Live" : "Offline"}
                </span>
              </div>

              {/* User avatar */}
              <div className="flex items-center gap-2">
                <Avatar name={user.nama} size="sm" />
                <span className="text-xs text-slate-400 hidden sm:block">{user.nama}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 p-6">{children}</div>
      </main>
    </div>
  );
}
