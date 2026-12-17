// src/components/PhotoReviewStep.tsx
'use client';

import React, { useRef, useState } from 'react';
import {
  Upload,
  ArrowRight,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  X,
  Maximize2,
  Image as ImageIcon,
  Camera,
} from 'lucide-react';
import { CapturedPhoto } from '@/types/photobooth';

interface PhotoReviewStepProps {
  photos: (CapturedPhoto | null)[];
  onReplacePhoto: (slotIndex: number, newPhoto: CapturedPhoto) => void;
  onRetakeSingleSlot: (slotIndex: number) => void;
  onContinueToFrame: () => void;
  onRetakeAll: () => void;
}

const SLOT_DOT_COLORS = [
  'bg-violet-500',
  'bg-pink-500',
  'bg-indigo-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-fuchsia-500',
];

export default function PhotoReviewStep({
  photos,
  onReplacePhoto,
  onRetakeSingleSlot,
  onContinueToFrame,
  onRetakeAll,
}: PhotoReviewStepProps) {
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [previewModalIndex, setPreviewModalIndex] = useState<number | null>(null);

  const handleFileChange = (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const newCapturedPhoto: CapturedPhoto = {
        blob: file,
        dataUrl,
      };
      onReplacePhoto(slotIndex, newCapturedPhoto);
    };
    reader.readAsDataURL(file);

    e.target.value = '';
  };

  const completedCount = photos.filter((p) => p !== null).length;
  const isAllFilled = completedCount === 6;

  return (
    <div className="flex flex-col w-full max-w-5xl mx-auto">
      {/* Header Halaman Review */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/90 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{completedCount} Foto Siap Ditinjau</span>
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-violet-100/80 border border-violet-200/70 text-violet-700 text-xs font-bold">
              Langkah 2 dari 3
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Review & Foto Ulang Per Slot
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-xl leading-relaxed">
            Periksa ke-6 pose terbaikmu di bawah. Kamu bisa menjepret ulang per slot (hanya 1 kali
            jepret) kapan saja jika belum puas! ✨
          </p>
        </div>

        {/* Tombol Aksi Cepat di Kanan Atas */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRetakeAll}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-extrabold text-slate-700 hover:text-slate-900 shadow-xs transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Foto Ulang Semua</span>
          </button>

          <button
            type="button"
            onClick={onContinueToFrame}
            disabled={!isAllFilled}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 disabled:opacity-50 text-white font-extrabold text-xs transition cursor-pointer shadow-md shadow-violet-500/25"
          >
            <span>Pilih Frame</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Grid 6 Kartu Pose */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {photos.map((photo, idx) => (
          <div
            key={idx}
            className="group relative bg-white border border-violet-100/90 rounded-[28px] p-4 flex flex-col gap-3.5 shadow-[0_10px_30px_rgba(109,40,217,0.06)] hover:shadow-[0_14px_38px_rgba(109,40,217,0.12)] hover:border-violet-200 transition-all duration-200"
          >
            {/* Header Slot */}
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold text-slate-800 flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    SLOT_DOT_COLORS[idx % SLOT_DOT_COLORS.length]
                  }`}
                />
                <span>Pose #{idx + 1}</span>
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                4:3
              </span>
            </div>

            {/* Thumbnail Foto */}
            <div className="relative aspect-4/3 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70">
              {photo ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.dataUrl}
                    alt={`Pose slot ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />

                  {/* Badge Siap di Pojok Kiri Atas Foto */}
                  <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-md border border-emerald-200/80 text-[11px] font-extrabold text-emerald-700 shadow-xs">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    <span>Siap</span>
                  </div>

                  {/* Tombol Perbesar Foto di Pojok Kanan Atas Foto */}
                  <button
                    type="button"
                    onClick={() => setPreviewModalIndex(idx)}
                    title="Perbesar Foto"
                    className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200/80 text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                  <ImageIcon className="w-8 h-8 opacity-50" />
                  <span className="text-xs font-bold">Slot Kosong</span>
                </div>
              )}
            </div>

            {/* Input File Tersembunyi */}
            <input
              type="file"
              accept="image/*"
              ref={(el) => {
                fileInputRefs.current[idx] = el;
              }}
              onChange={(e) => handleFileChange(idx, e)}
              className="hidden"
            />

            {/* Tombol Foto Ulang & Upload File */}
            <div className="flex flex-col gap-1.5 w-full pt-0.5">
              <button
                type="button"
                onClick={() => onRetakeSingleSlot(idx)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-violet-50/90 hover:bg-violet-100 border border-violet-200/70 hover:border-violet-300 text-xs font-extrabold text-violet-700 transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-violet-600" />
                <span>Foto Ulang</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRefs.current[idx]?.click()}
                className="w-full flex items-center justify-center gap-1.5 py-1 text-[11px] font-bold text-slate-400 hover:text-violet-600 transition cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>+ Upload File</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Call-To-Action Card */}
      <div className="mt-10 p-5 sm:p-6 rounded-[28px] bg-white border border-violet-100 shadow-[0_15px_45px_rgba(109,40,217,0.08)] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-100/90 border border-violet-200/70 flex items-center justify-center text-violet-600 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h4 className="text-base font-black text-slate-900">Semua Foto Sudah Siap?</h4>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                {completedCount}/6 Terisi
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Lanjut ke pemilihan tema palet frame, kustomisasi teks atas, & unduh hasil cetak 4R!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onContinueToFrame}
          disabled={!isAllFilled}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 hover:from-violet-500 hover:to-pink-400 disabled:opacity-50 text-white font-black text-xs sm:text-sm transition cursor-pointer shadow-lg shadow-violet-500/25 shrink-0"
        >
          <span>Lanjut ke Pemilihan Frame</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Preview Perbesar Foto */}
      {previewModalIndex !== null && photos[previewModalIndex] && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-3xl w-full bg-white border border-violet-100 rounded-[32px] overflow-hidden p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                <h3 className="text-sm font-black text-slate-900">
                  Preview Pose #{previewModalIndex + 1}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalIndex(null)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-4/3 rounded-2xl overflow-hidden bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photos[previewModalIndex]?.dataUrl}
                alt={`Detail Pose ${previewModalIndex + 1}`}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex justify-end gap-3 mt-4">
              <button
                type="button"
                onClick={() => {
                  onRetakeSingleSlot(previewModalIndex);
                  setPreviewModalIndex(null);
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:from-violet-500 hover:to-fuchsia-400 text-white font-extrabold text-xs transition cursor-pointer shadow-md"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Foto Ulang Pose Ini</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewModalIndex(null)}
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
