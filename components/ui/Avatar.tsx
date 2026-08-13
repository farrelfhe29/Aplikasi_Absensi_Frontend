/**
 * components/ui/Avatar.tsx
 * Employee avatar with fallback initials.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-base",
  xl: "w-20 h-20 text-xl",
};

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? "?";
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hashColor(name?: string): string {
  if (!name) return "#6366f1";
  const colors = [
    "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
    "#f59e0b", "#10b981", "#14b8a6", "#3b82f6",
  ];
  let hash = 0;
  for (const ch of name) hash = ch.charCodeAt(0) + (hash << 5) - hash;
  return colors[Math.abs(hash) % colors.length];
}

export function Avatar({ src, name, size = "md", className = "" }: AvatarProps) {
  const initials = getInitials(name);
  const color    = hashColor(name);

  // Resolve relative src ke URL penuh.
  // Backend menyimpan path seperti "captures/abc.jpg" → perlu prefix /uploads/
  const resolvedSrc = src
    ? src.startsWith("http")
      ? src
      : `${API_URL}/uploads/${src.replace(/^\//, "")}`
    : null;

  const sizeClass = sizeClasses[size];

  if (resolvedSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolvedSrc}
        alt={name ?? "Avatar"}
        className={`${sizeClass} rounded-full object-cover ring-2 ring-white/10 ${className}`}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full inline-flex items-center justify-center font-semibold text-white ring-2 ring-white/10 shrink-0 ${className}`}
      style={{ backgroundColor: color }}
      aria-label={name ?? "Avatar"}
    >
      {initials}
    </span>
  );
}
