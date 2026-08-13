"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

interface WebcamCaptureProps {
  onCapture: (file: File) => void;
  onCancel: () => void;
}

export function WebcamCapture({ onCapture, onCancel }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    
    async function setupCamera() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        activeStream = mediaStream;
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Tidak dapat mengakses kamera.");
      }
    }

    setupCamera();

    return () => {
      // Cleanup stream when unmounting
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Draw the video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert canvas to Blob -> File
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" });
            onCapture(file);
          }
        }, "image/jpeg", 0.9);
      }
    }
  };

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-center text-red-400">
        <p className="font-semibold mb-2">Akses Kamera Ditolak</p>
        <p className="text-sm">{error}</p>
        <Button variant="secondary" size="sm" onClick={onCancel} className="mt-4">
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-full max-w-sm aspect-[4/3] rounded-2xl overflow-hidden bg-black/50 border-2 border-white/10 ring-4 ring-indigo-500/20">
        {!stream && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
            Memuat Kamera...
          </div>
        )}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover transform -scale-x-100"
        ></video>
        <canvas ref={canvasRef} className="hidden"></canvas>
      </div>
      
      <div className="flex gap-3 w-full max-w-sm">
        <Button variant="secondary" className="flex-1" onClick={onCancel}>
          Batal
        </Button>
        <Button variant="accent" className="flex-1" onClick={handleCapture} disabled={!stream}>
          Ambil Foto
        </Button>
      </div>
    </div>
  );
}
