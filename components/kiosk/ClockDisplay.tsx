"use client";

/**
 * components/kiosk/ClockDisplay.tsx
 * Real-time clock display for the kiosk screen.
 */

import { useEffect, useState } from "react";

export function ClockDisplay() {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    setTimeout(() => setMounted(true), 0);
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!mounted) {
    return (
      <div className="text-center">
        <div className="text-5xl sm:text-6xl font-bold tracking-tight text-transparent font-mono tabular-nums">
          00.00.00
        </div>
        <div className="mt-1 text-transparent text-sm">
          Loading
        </div>
      </div>
    );
  }

  const timeStr = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const dateStr = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="text-center">
      <div className="text-5xl sm:text-6xl font-bold tracking-tight text-white font-mono tabular-nums">
        {timeStr}
      </div>
      <div className="mt-1 text-slate-400 text-sm capitalize">
        {dateStr}
      </div>
    </div>
  );
}
