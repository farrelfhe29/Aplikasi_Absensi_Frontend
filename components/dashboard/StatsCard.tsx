"use client";

/**
 * components/dashboard/StatsCard.tsx
 * Animated stats card with counter animation and gradient icon.
 */

import { useEffect, useRef, useState } from "react";

interface StatsCardProps {
  title: string;
  value: number;
  total?: number;
  icon: React.ReactNode;
  colorClass: string;       // Tailwind color for the icon bg, e.g. "bg-emerald-500/20"
  textColorClass: string;   // e.g. "text-emerald-400"
  trend?: { value: number; label: string };
  delay?: number;
}

function useCountUp(target: number, duration = 600): number {
  const [current, setCurrent] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = target;

    if (prev === target) return;

    const steps = 30;
    const step = (target - prev) / steps;
    let frame = 0;

    const timer = setInterval(() => {
      frame++;
      setCurrent(Math.round(prev + step * frame));
      if (frame >= steps) {
        clearInterval(timer);
        setCurrent(target);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [target, duration]);

  return current;
}

export function StatsCard({
  title,
  value,
  total,
  icon,
  colorClass,
  textColorClass,
  delay = 0,
}: StatsCardProps) {
  const displayValue = useCountUp(value);
  const percentage   = total && total > 0 ? Math.round((value / total) * 100) : null;

  return (
    <div
      className="glass-card p-5 flex flex-col gap-4 animate-fade-in-up hover:scale-[1.02] transition-transform"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
            {title}
          </p>
          <p className={`text-3xl font-bold ${textColorClass}`}>
            {displayValue}
          </p>
        </div>
        <div className={`p-3 rounded-xl ${colorClass}`}>
          <span className={textColorClass}>{icon}</span>
        </div>
      </div>

      {/* Progress bar */}
      {percentage !== null && (
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>dari {total} karyawan</span>
            <span className={textColorClass}>{percentage}%</span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                textColorClass.replace("text-", "bg-")
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
