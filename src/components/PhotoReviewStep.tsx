// src/components/PhotoReviewStep.tsx
'use client';

import React, { useRef, useState } from 'react';
import {
  Upload,
  ArrowRight,
  RotateCcw,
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
    <div className="flex flex-col w-full max-w-6xl mx-auto">
      {/* Header Halaman Review */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6 border-b border-slate-200/80">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{completedCount} / 6 Foto Siap</span>
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#eef4ff] text-[#0b4bb3] text-xs font-extrabold">
              Langkah 2 dari 3
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-black text-[#0b4bb3] tracking-tight">
            Review & Foto Ulang Per Slot
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
            Periksa keenam fotomu di bawah ini. Klik <strong>Foto Ulang</strong> pada slot mana
            saja untuk mengambil 1 foto pengganti, atau unggah foto dari perangkat.
          </p>
        </div>

        {/* Tombol Aksi Cepat di Kanan Atas */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRetakeAll}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-black tracking-wide uppercase text-[#0b4bb3] shadow-2xs transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Foto Ulang Semua</span>
          </button>

          <button
            type="button"
            onClick={onContinueToFrame}
            disabled={!isAllFilled}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#ffd400] hover:bg-[#f5c400] disabled:opacity-50 text-[#0b4bb3] font-black text-xs tracking-wide uppercase transition cursor-pointer shadow-sm"
          >
            <span>Pilih Frame</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid 6 Kartu Pose */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {photos.map((photo, idx) => {
          const slotLabel = String(idx + 1).padStart(2, '0');

          return (
            <div
              key={idx}
              className="group relative bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col gap-3 shadow-xs hover:shadow-md hover:border-[#0b4bb3]/30 transition-all duration-200"
            >
              {/* Header Slot */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#eef4ff] text-[#0b4bb3] text-xs font-black">
                    {slotLabel}
                  </span>
                  <span className="text-xs font-extrabold text-slate-700">Pose #{idx + 1}</span>
                </div>
                <span className="text-[11px] font-bold text-slate-400">Rasio 4:3</span>
              </div>

              {/* Thumbnail Foto */}
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#f5f8fc] border border-slate-200/70">
                {photo ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.dataUrl}
                      alt={`Pose slot ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                    />

                    {/* Tombol Perbesar Foto di Pojok Kanan Atas Foto */}
                    <button
                      type="button"
                      onClick={() => setPreviewModalIndex(idx)}
                      title="Perbesar Foto"
                      className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-white/95 hover:bg-white border border-slate-200 text-[#0b4bb3] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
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
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#eef4ff] hover:bg-[#dce8ff] border border-[#0b4bb3]/15 text-xs font-black text-[#0b4bb3] transition cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Foto Ulang</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRefs.current[idx]?.click()}
                  className="w-full flex items-center justify-center gap-1.5 py-1 text-[11px] font-bold text-slate-400 hover:text-[#0b4bb3] transition cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>atau upload file lokal</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Action Bar */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onRetakeAll}
          className="w-full py-4 px-6 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-black tracking-wide uppercase text-[#0b4bb3] shadow-2xs transition cursor-pointer"
        >
          ← Kembali Ambil Foto
        </button>

        <button
          type="button"
          onClick={onContinueToFrame}
          disabled={!isAllFilled}
          className="w-full py-4 px-6 rounded-xl bg-[#ffd400] hover:bg-[#f5c400] disabled:opacity-50 text-[#0b4bb3] font-black text-xs sm:text-sm tracking-wide uppercase transition cursor-pointer shadow-sm flex items-center justify-center gap-2"
        >
          <span>Lanjut Pilih Frame</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Preview Perbesar Foto */}
      {previewModalIndex !== null && photos[previewModalIndex] && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative max-w-3xl w-full bg-white border border-slate-200 rounded-2xl overflow-hidden p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#eef4ff] text-[#0b4bb3] text-xs font-black">
                  {String(previewModalIndex + 1).padStart(2, '0')}
                </span>
                <h3 className="text-sm font-black text-[#0b4bb3]">
                  Preview Pose #{previewModalIndex + 1}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalIndex(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-950">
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
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ffd400] hover:bg-[#f5c400] text-[#0b4bb3] font-black text-xs transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Foto Ulang Pose Ini</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewModalIndex(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition cursor-pointer"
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
