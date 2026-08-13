"use client";

/**
 * components/employees/FaceUpload.tsx
 * Multi-photo drag & drop uploader for face registration.
 * Supports 1–5 photos with preview.
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { WebcamCapture } from "./WebcamCapture";

interface FaceUploadProps {
  onUpload?: (files: File[]) => Promise<void>;
  onChange?: (files: File[]) => void;
  maxPhotos?: number;
}

interface Preview {
  file: File;
  url: string;
}

export function FaceUpload({ onUpload, onChange, maxPhotos = 5 }: FaceUploadProps) {
  const [previews, setPreviews]     = useState<Preview[]>([]);
  const [dragging, setDragging]     = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [success,  setSuccess]      = useState(false);
  const [error,    setError]        = useState<string | null>(null);
  const [showWebcam, setShowWebcam] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync with onChange if provided
  useEffect(() => {
    if (onChange) {
      onChange(previews.map((p) => p.file));
    }
  }, [previews, onChange]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) =>
      ["image/jpeg", "image/png", "image/webp"].includes(f.type)
    );
    const remaining = maxPhotos - previews.length;
    const toAdd = arr.slice(0, remaining);

    const newPreviews: Preview[] = toAdd.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));

    setPreviews((prev) => [...prev, ...newPreviews]);
    setError(null);
    setSuccess(false);
  }, [previews.length, maxPhotos]);

  const removePhoto = (index: number) => {
    setPreviews((prev) => {
      URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleUpload = async () => {
    if (!onUpload) return;
    if (previews.length === 0) {
      setError("Tambahkan minimal 1 foto wajah.");
      return;
    }
    setUploading(true);
    setError(null);
    setSuccess(false);
    try {
      await onUpload(previews.map((p) => p.file));
      setSuccess(true);
      // Clear previews
      previews.forEach((p) => URL.revokeObjectURL(p.url));
      setPreviews([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftarkan wajah");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tips */}
      <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/20 p-3 text-xs text-indigo-300 flex gap-2">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <circle cx="12" cy="16" r="0.5" fill="currentColor" />
        </svg>
        <p>
          Upload <strong>1–{maxPhotos} foto</strong> dari sudut berbeda (depan, kiri, kanan)
          untuk akurasi pengenalan yang lebih baik.
        </p>
      </div>

      {/* Drop Zone / Webcam */}
      {previews.length < maxPhotos && (
        showWebcam ? (
          <WebcamCapture
            onCapture={(file) => {
              addFiles([file]);
              setShowWebcam(false);
            }}
            onCancel={() => setShowWebcam(false)}
          />
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`
              relative border-2 border-dashed rounded-xl p-8 text-center
              transition-all duration-200
              ${dragging
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-white/10 bg-white/[0.02] hover:border-indigo-500/50 hover:bg-indigo-500/5"
              }
            `}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={handleFileInput}
              id="face-upload-input"
            />
            <div className="flex flex-col items-center gap-4">
              <div className={`p-4 rounded-full ${dragging ? "bg-indigo-500/20" : "bg-white/5"} transition-colors`}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-slate-400">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-300">
                  {dragging ? "Lepaskan file di sini" : "Pilih file atau ambil dari kamera"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Maks. 5 foto (JPEG, PNG, WebP)
                </p>
              </div>
              <div className="flex gap-2 mt-2">
                <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Pilih File
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowWebcam(true)}>
                  Ambil dari Kamera
                </Button>
              </div>
            </div>
          </div>
        )
      )}

      {/* Photo Previews */}
      {previews.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {previews.map((preview, idx) => (
            <div key={idx} className="relative group aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview.url}
                alt={`Foto ${idx + 1}`}
                className="w-full h-full object-cover rounded-xl ring-2 ring-white/10"
              />
              {/* Badge */}
              <span className="absolute top-1 left-1 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                {idx + 1}
              </span>
              {/* Remove button */}
              <button
                type="button"
                onClick={() => removePhoto(idx)}
                className="absolute top-1 right-1 p-1 rounded-lg bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
                  <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}

          {/* Add more slot */}
          {previews.length < maxPhotos && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="aspect-square rounded-xl border-2 border-dashed border-white/10 flex items-center justify-center text-slate-600 hover:border-indigo-500/50 hover:text-indigo-400 transition-all"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" />
                <line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      )}

      {/* Counter */}
      {previews.length > 0 && (
        <p className="text-xs text-slate-500">
          {previews.length} foto dipilih · {maxPhotos - previews.length} slot tersisa
        </p>
      )}

      {/* Error / Success */}
      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-sm text-emerald-400 flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Wajah berhasil didaftarkan!
        </div>
      )}

      {/* Upload Button */}
      {onUpload && previews.length > 0 && (
        <Button
          type="button"
          variant="accent"
          size="md"
          className="w-full"
          loading={uploading}
          onClick={handleUpload}
          leftIcon={
            !uploading ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            ) : null
          }
        >
          {uploading ? "Mendaftarkan Wajah..." : `Daftarkan ${previews.length} Foto Wajah`}
        </Button>
      )}
    </div>
  );
}
