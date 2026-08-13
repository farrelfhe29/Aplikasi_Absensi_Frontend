"use client";

/**
 * app/kiosk/page.tsx
 * Full-screen attendance kiosk with real-time camera, auto face scan,
 * and animated result overlay.
 *
 * NO login required — endpoint is public.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { attendanceApi, type ScanResponse } from "@/lib/api";
import { ClockDisplay } from "@/components/kiosk/ClockDisplay";
import { ScanResult, type ScanState } from "@/components/kiosk/ScanResult";

// Config
const SCAN_INTERVAL_MS = 2500;       // Auto-capture every 2.5s
const COOLDOWN_AFTER_RESULT_MS = 6000; // Pause scanning after result

export default function KioskPage() {
  const videoRef    = useRef<HTMLVideoElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const streamRef   = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [cameraReady,   setCameraReady]   = useState(false);
  const [cameraError,   setCameraError]   = useState<string | null>(null);
  const [scanState,     setScanState]     = useState<ScanState>("idle");
  const [lastResult,    setLastResult]    = useState<ScanResponse | undefined>();
  const [scanCount,     setScanCount]     = useState(0);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  const [deviceId,      setDeviceId]      = useState("kiosk-web");

  // ── Camera Setup ─────────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width:       { ideal: 1280, min: 640 },
          height:      { ideal: 720,  min: 480 },
          facingMode:  "user",
          frameRate:   { ideal: 30 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
          setCameraReady(true);
        } catch (playErr) {
          const errMsg = playErr instanceof Error ? playErr.name + ": " + playErr.message : String(playErr);
          // Abaikan error jika play() di-interrupt (karena re-render atau komponen di-unmount)
          if (errMsg.includes("AbortError") || errMsg.includes("interrupted") || errMsg.includes("NotAllowedError")) {
            console.warn("Video play() interrupted (bisa diabaikan):", errMsg);
          } else {
            throw playErr;
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Kamera tidak tersedia";
      if (message.includes("Permission") || message.includes("NotAllowed")) {
        setCameraError("Akses kamera ditolak. Berikan izin kamera di browser Anda.");
      } else if (message.includes("NotFound") || message.includes("DeviceNotFound")) {
        setCameraError("Kamera tidak ditemukan. Pastikan perangkat memiliki kamera.");
      } else {
        setCameraError(`Gagal membuka kamera: ${message}`);
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  // ── Capture & Scan ────────────────────────────────────────────────────────
  const captureFrame = useCallback((): Blob | null => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraReady) return null;

    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Mirror the video frame (front camera is mirrored)
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.85);
    }) as unknown as Blob;
  }, [cameraReady]);

  const performScan = useCallback(async () => {
    if (isCoolingDown || scanState === "scanning") return;

    // Capture frame asynchronously
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraReady) return;

    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85)
    );

    if (!blob) return;

    setScanState("scanning");
    setScanCount((n) => n + 1);

    try {
      const result = await attendanceApi.scan(blob, deviceId);
      setLastResult(result);

      if (result.status === "hadir") {
        setScanState("success");
      } else if (result.status === "terlambat") {
        setScanState("terlambat");
      } else if (result.status === "duplikat") {
        setScanState("duplicate");
      } else {
        setScanState("error");
      }

      // Cooldown after any result
      setIsCoolingDown(true);
      setTimeout(() => {
        setIsCoolingDown(false);
        setScanState("idle");
        setLastResult(undefined);
      }, COOLDOWN_AFTER_RESULT_MS);
    } catch {
      setScanState("error");
      setTimeout(() => {
        setScanState("idle");
      }, 3000);
    }
  }, [isCoolingDown, scanState, cameraReady, deviceId]);

  // ── Auto-scan timer ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!cameraReady) return;

    scanTimerRef.current = setInterval(performScan, SCAN_INTERVAL_MS);
    return () => {
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    };
  }, [cameraReady, performScan]);

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    startCamera();
    return stopCamera;
  }, [startCamera, stopCamera]);

  const handleDismiss = useCallback(() => {
    setScanState("idle");
    setLastResult(undefined);
    setIsCoolingDown(false);
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="kiosk-container relative">
      {/* Background gradient orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #6366f1, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #22d3ee, transparent 70%)" }}
        />
      </div>

      {/* ── Top: Clock ──────────────────────────────────────────────────── */}
      <div className="relative z-10 mb-8 animate-fade-in">
        <ClockDisplay />
      </div>

      {/* ── Camera Section ──────────────────────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Camera frame */}
        <div className="camera-frame relative" style={{ width: "min(480px, 90vw)", height: "min(360px, 67.5vw)" }}>
          {cameraError ? (
            /* Camera error state */
            <div className="w-full h-full rounded-2xl bg-[#0d1526] border-2 border-red-500/30 flex flex-col items-center justify-center gap-4 p-6">
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" />
                  <circle cx="12" cy="16" r="0.5" fill="#ef4444" />
                </svg>
              </div>
              <p className="text-red-400 text-sm text-center font-medium">{cameraError}</p>
              <button
                onClick={startCamera}
                className="px-4 py-2 text-sm rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-colors"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <>
              {/* Video element */}
              <video
                ref={videoRef}
                className="w-full h-full object-cover rounded-2xl"
                style={{ transform: "scaleX(-1)" }}
                autoPlay
                playsInline
                muted
              />

              {/* Loading overlay while camera starts */}
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#0d1526]">
                  <div className="flex flex-col items-center gap-3">
                    <svg className="animate-spin-slow text-indigo-400" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                      <circle cx="12" cy="12" r="10" opacity="0.2" />
                      <circle cx="12" cy="12" r="3" />
                      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" strokeLinecap="round" />
                    </svg>
                    <p className="text-slate-400 text-sm">Menginisialisasi kamera...</p>
                  </div>
                </div>
              )}

              {/* Scan overlay — only when camera is ready */}
              {cameraReady && scanState !== "scanning" && (
                <>
                  {/* Corner brackets */}
                  <div className="camera-corner camera-corner-tl" />
                  <div className="camera-corner camera-corner-tr" />
                  <div className="camera-corner camera-corner-bl" />
                  <div className="camera-corner camera-corner-br" />

                  {/* Scan line */}
                  {!isCoolingDown && <div className="scan-line" />}

                  {/* Face guide circle */}
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ pointerEvents: "none" }}
                  >
                    <div
                      className="rounded-full border-2 border-dashed border-indigo-400/40"
                      style={{ width: "55%", height: "80%", borderRadius: "50%" }}
                    />
                  </div>
                </>
              )}

              {/* Result overlay */}
              <ScanResult
                state={scanState}
                result={lastResult}
                onDismiss={handleDismiss}
                autoDismissMs={COOLDOWN_AFTER_RESULT_MS}
              />
            </>
          )}
        </div>

        {/* ── Instructions ────────────────────────────────────────────── */}
        <div className="text-center animate-fade-in animate-delay-200">
          {cameraReady && !isCoolingDown && (
            <p className="text-slate-300 text-sm font-medium">
              Hadapkan wajah Anda ke kamera
            </p>
          )}
          {isCoolingDown && (
            <p className="text-slate-500 text-sm">
              Menunggu sebelum scan berikutnya...
            </p>
          )}
          <p className="text-slate-600 text-xs mt-1">
            Absensi otomatis terdeteksi · Scan #{scanCount}
          </p>
        </div>

        {/* ── Bottom info bar ──────────────────────────────────────────── */}
        <div className="flex items-center gap-6 text-xs text-slate-600 mt-4">
          <div className="flex items-center gap-1.5">
            <div
              className={`w-2 h-2 rounded-full ${cameraReady ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`}
            />
            {cameraReady ? "Kamera aktif" : "Kamera offline"}
          </div>
          <div className="w-px h-4 bg-white/5" />
          <span>Kiosk: {deviceId}</span>
          <div className="w-px h-4 bg-white/5" />
          <a
            href="/login"
            className="text-slate-600 hover:text-indigo-400 transition-colors"
          >
            Login HR →
          </a>
        </div>
      </div>

      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
    </div>
  );
}
