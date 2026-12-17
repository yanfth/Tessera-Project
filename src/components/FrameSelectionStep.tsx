// src/components/FrameSelectionStep.tsx
'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import {
  Download,
  Upload,
  ArrowLeft,
  Sparkles,
  CloudUpload,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Check,
  FileImage,
  Type,
  Pencil,
  Lock,
  Camera,
  X,
} from 'lucide-react';
import { FRAME_TEMPLATES, FrameTemplate } from '@/config/frameConfig';
import { CapturedPhoto } from '@/types/photobooth';

interface FrameSelectionStepProps {
  photos: (CapturedPhoto | null)[];
  selectedTemplate: FrameTemplate;
  onSelectTemplate: (tpl: FrameTemplate) => void;
  customOverlayUrl: string | null;
  onUploadCustomOverlay: (e: React.ChangeEvent<HTMLInputElement>) => void;
  frameDescription: string;
  onChangeFrameDescription: (val: string) => void;
  uploadStatus: 'idle' | 'uploading' | 'success' | 'error';
  uploadMessage: string;
  driveFolderLink: string | null;
  onBackToReview: () => void;
  onStartNewSession: () => void;
}

export default function FrameSelectionStep({
  photos,
  selectedTemplate,
  onSelectTemplate,
  customOverlayUrl,
  onUploadCustomOverlay,
  frameDescription,
  onChangeFrameDescription,
  uploadStatus,
  uploadMessage,
  driveFolderLink,
  onBackToReview,
  onStartNewSession,
}: FrameSelectionStepProps) {
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Helper Menggambar Object-Fit Cover di HTML5 Canvas
  const drawImageCover = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    const imgRatio = img.width / img.height;
    const slotRatio = w / h;
    let sx = 0,
      sy = 0,
      sw = img.width,
      sh = img.height;

    if (imgRatio > slotRatio) {
      sw = img.height * slotRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / slotRatio;
      sy = (img.height - sh) / 2;
    }

    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  };

  // Render Canvas Komposit (1200 x 1800 px)
  const renderCompositeCanvas = useCallback(async () => {
    const canvas = compositeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { canvasWidth, canvasHeight, bgColor, accentColor, textColor, slots, overlayPngUrl } =
      selectedTemplate;

    // Reset & Background Dasar
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const loadImage = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    // Gambar 6 Slot Foto
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const photo = photos[i];

      if (photo) {
        try {
          const img = await loadImage(photo.dataUrl);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 20);
          ctx.clip();
          drawImageCover(ctx, img, slot.x, slot.y, slot.width, slot.height);
          ctx.restore();

          // Garis tepi halus per slot foto
          ctx.save();
          ctx.strokeStyle = accentColor;
          ctx.globalAlpha = 0.18;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 20);
          ctx.stroke();
          ctx.restore();
        } catch (e) {
          console.error(`Gagal memuat gambar slot ${i + 1}`, e);
        }
      } else {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.beginPath();
        ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 20);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.font = 'bold 42px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`POSE #${slot.id}`, slot.x + slot.width / 2, slot.y + slot.height / 2 + 14);
      }
    }

    // Gambar Custom PNG Overlay jika ada
    const activeOverlay = customOverlayUrl || overlayPngUrl;
    if (activeOverlay) {
      try {
        const overlayImg = await loadImage(activeOverlay);
        ctx.drawImage(overlayImg, 0, 0, canvasWidth, canvasHeight);
      } catch (e) {
        console.warn('Overlay PNG tidak ditemukan, menggunakan desain tipografi bawaan.', e);
      }
    } else {
      // Bingkai Luar Halus
      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(24, 24, canvasWidth - 48, canvasHeight - 48, 32);
      ctx.stroke();
      ctx.restore();

      // Header (Deskripsi Singkat Kustom User di Bagian Atas Frame)
      const topText = frameDescription.trim()
        ? `• ${frameDescription.trim().toUpperCase()} •`
        : '• TESSERA ARCHIVE SYSTEM •';
      ctx.fillStyle = accentColor;
      ctx.font = '800 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(topText, canvasWidth / 2, 78);

      // Footer Judul Acara (Paten / Tidak Bisa Diganti)
      ctx.fillStyle = textColor;
      ctx.font = '900 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TESSERA PROJECT', canvasWidth / 2, 1485);

      // Footer Subjudul (Paten / Tidak Bisa Diganti)
      ctx.fillStyle = accentColor;
      ctx.font = '700 28px sans-serif';
      ctx.fillText('Official Tessera Archive • 2026', canvasWidth / 2, 1540);

      // Timestamp
      ctx.fillStyle = textColor;
      ctx.globalAlpha = 0.5;
      ctx.font = '600 22px monospace';
      ctx.fillText(new Date().toLocaleString('id-ID'), canvasWidth / 2, 1715);
      ctx.globalAlpha = 1.0;
    }
  }, [photos, selectedTemplate, customOverlayUrl, frameDescription]);

  useEffect(() => {
    renderCompositeCanvas();
  }, [renderCompositeCanvas]);

  // Unduh Hasil Frame Gabungan (.JPG)
  const downloadCompositeFrame = () => {
    const canvas = compositeCanvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const link = document.createElement('a');
    link.download = `Tessera_Frame_${Date.now()}.jpg`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto">
      {/* Header Halaman Frame */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100/90 border border-pink-200 text-pink-700 text-[11px] font-extrabold uppercase tracking-wider mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            <span>Kustomisasi Frame Siap Cetak</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Pilih Frame & Download
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-xl leading-relaxed">
            Pilih tema frame yang cocok atau gunakan desain PNG Anda sendiri, lalu simpan hasil
            cetak 4R berkualitas tinggi.
          </p>
        </div>

        {/* Tombol Navigasi Header */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToReview}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-extrabold text-slate-700 hover:text-slate-900 shadow-xs transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
            <span>Kembali ke Review Foto</span>
          </button>

          <button
            type="button"
            onClick={onStartNewSession}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-rose-50 border border-slate-200/90 hover:border-rose-200 text-xs font-extrabold text-slate-700 hover:text-rose-600 shadow-xs transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sesi Baru</span>
          </button>
        </div>
      </div>

      {/* Grid Utama: Kiri Preview Canvas, Kanan Pengaturan Frame */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Kolom Kiri: Canvas Preview 1200x1800 (5 Kolom) */}
        <div className="lg:col-span-5 flex flex-col items-center gap-4 bg-white border border-violet-100/90 rounded-[32px] p-5 sm:p-6 shadow-[0_15px_50px_rgba(109,40,217,0.08)]">
          <div className="flex items-center justify-between w-full px-1">
            <span className="text-xs font-extrabold text-slate-800 flex items-center gap-2">
              <Camera className="w-4 h-4 text-violet-600" />
              <span>Preview Komposit 4R</span>
            </span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
              1200 × 1800 px
            </span>
          </div>

          <div className="w-full max-w-[380px] aspect-2/3 rounded-2xl overflow-hidden shadow-lg border border-slate-200/80 bg-slate-50">
            <canvas
              ref={compositeCanvasRef}
              width={1200}
              height={1800}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Tombol Download Besar di Bawah Canvas */}
          <button
            type="button"
            onClick={downloadCompositeFrame}
            className="w-full flex items-center justify-center gap-2.5 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 hover:from-violet-500 hover:to-pink-400 text-white font-black py-4 px-6 rounded-2xl shadow-lg shadow-violet-500/25 transition cursor-pointer text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Download Hasil Frame (.JPG)</span>
          </button>

          <p className="text-[11px] text-slate-400 font-medium text-center">
            Resolusi 300 DPI siap cetak ukuran standar 4R (10 × 15 cm)
          </p>
        </div>

        {/* Kolom Kanan: Pengaturan Template, Teks & Status Cloud (7 Kolom) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Card 1: Pilihan Tema Frame Bawaan */}
          <div className="bg-white border border-violet-100/90 rounded-[28px] p-5 sm:p-6 flex flex-col gap-4 shadow-[0_10px_35px_rgba(109,40,217,0.05)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900">Pilih Tema Frame Bawaan</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Koleksi palet warna pastel & studio pilihan untuk berbagai suasana foto.
                </p>
              </div>
              <span className="p-2 rounded-xl bg-violet-50 text-violet-600">
                <Sparkles className="w-4 h-4" />
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {FRAME_TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplate.id === tpl.id && !customOverlayUrl;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className={`relative p-3.5 rounded-2xl border text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-violet-400 bg-violet-50/50 shadow-sm ring-2 ring-violet-500/15'
                        : 'border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-violet-200'
                    }`}
                  >
                    {/* Badge Checkmark Mengambang di Pojok Kanan Atas Saat Aktif */}
                    {isSelected && (
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-violet-600 text-white flex items-center justify-center shadow-md">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}

                    {/* Swatch Lingkaran Warna */}
                    <span
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border shadow-inner"
                      style={{
                        backgroundColor: tpl.bgColor,
                        borderColor: tpl.accentColor,
                      }}
                    >
                      {isSelected && (
                        <Check
                          className="w-4 h-4 stroke-[2.5]"
                          style={{ color: tpl.accentColor }}
                        />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900 truncate">
                          {tpl.name}
                        </span>
                        {tpl.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-extrabold">
                            {tpl.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{tpl.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 2: Upload Custom Frame PNG */}
          <div className="bg-white border border-violet-100/90 rounded-[28px] p-5 sm:p-6 flex flex-col gap-4 shadow-[0_10px_35px_rgba(109,40,217,0.05)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Atau Gunakan Desain Frame PNG Sendiri
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unggah template transparan buatan Anda untuk hasil photostrip personal.
                </p>
              </div>
              <span className="p-2 rounded-xl bg-pink-50 text-pink-600">
                <FileImage className="w-4 h-4" />
              </span>
            </div>

            <label className="flex flex-col items-center justify-center gap-2 w-full py-6 px-4 rounded-2xl border-2 border-dashed border-slate-200 hover:border-violet-400 bg-slate-50/70 hover:bg-violet-50/30 text-center cursor-pointer transition">
              <div className="w-11 h-11 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center mb-1">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-xs font-extrabold text-slate-800">
                {customOverlayUrl ? (
                  'Ganti File Desain PNG Overlay'
                ) : (
                  <>
                    Upload PNG Transparan{' '}
                    <span className="text-violet-600">(1200 × 1800 px)</span>
                  </>
                )}
              </p>
              <p className="text-[11px] text-slate-500">
                Klik di sini untuk{' '}
                <span className="text-violet-600 font-bold underline underline-offset-2">
                  jelajahi file komputer
                </span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-md bg-slate-200/70 text-slate-600 text-[10px] font-bold">
                  Format: PNG 24-bit Transparan
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-slate-200/70 text-slate-600 text-[10px] font-bold">
                  Ukuran Cetak 4R
                </span>
              </div>
              <input
                type="file"
                accept="image/png"
                onChange={onUploadCustomOverlay}
                className="hidden"
              />
            </label>

            {customOverlayUrl && (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <span className="font-bold text-emerald-700">
                  ✓ Desain frame PNG kustom sedang aktif pada preview.
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTemplate(selectedTemplate)}
                  className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-extrabold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hapus PNG</span>
                </button>
              </div>
            )}
          </div>

          {/* Card 3: Kustomisasi Deskripsi Singkat di Atas Frame */}
          {!customOverlayUrl && (
            <div className="bg-white border border-violet-100/90 rounded-[28px] p-5 sm:p-6 flex flex-col gap-4 shadow-[0_10px_35px_rgba(109,40,217,0.05)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Kustomisasi Tipografi Frame
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ubah teks header di bagian atas frame sesuai acara atau kenangan spesial Anda.
                  </p>
                </div>
                <span className="p-2 rounded-xl bg-violet-50 text-violet-600">
                  <Type className="w-4 h-4" />
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-600">
                    Deskripsi Singkat (Tampil di Bagian Atas Frame)
                  </label>
                  <span className="text-[11px] font-bold text-slate-400">
                    {frameDescription.length} / 50 karakter
                  </span>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    maxLength={50}
                    value={frameDescription}
                    onChange={(e) => onChangeFrameDescription(e.target.value)}
                    placeholder="Contoh: SIX-TILE ARCHIVE SYSTEM"
                    className="w-full pl-4 pr-10 py-3 rounded-2xl bg-slate-50 border border-slate-200/90 text-xs sm:text-sm font-extrabold text-slate-800 focus:outline-none focus:bg-white focus:border-violet-500 transition"
                  />
                  <Pencil className="w-4 h-4 text-violet-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Kotak Info Watermark Bawah Terkunci */}
                <div className="mt-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-start gap-3">
                  <Lock className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Deskripsi ini akan ditampilkan di bagian atas foto. Tulisan bagian bawah frame (
                    <strong className="text-slate-800">
                      TESSERA PROJECT • Official Tessera Archive • 2026
                    </strong>
                    ) dikunci secara permanen sebagai watermark eksklusif studio.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Card 4: Status Cloud Backup Google Drive */}
          <div className="bg-white border border-violet-100/90 rounded-[28px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_10px_35px_rgba(109,40,217,0.05)]">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  uploadStatus === 'error'
                    ? 'bg-rose-50 text-rose-600'
                    : uploadStatus === 'uploading'
                    ? 'bg-sky-50 text-sky-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {uploadStatus === 'idle' && <CloudUpload className="w-5 h-5" />}
                {uploadStatus === 'uploading' && <RefreshCw className="w-5 h-5 animate-spin" />}
                {uploadStatus === 'success' && <CheckCircle2 className="w-5 h-5" />}
                {uploadStatus === 'error' && <AlertCircle className="w-5 h-5" />}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-black text-slate-900">
                    Cloud Archive (Google Drive)
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      uploadStatus === 'success'
                        ? 'bg-emerald-100 text-emerald-700'
                        : uploadStatus === 'uploading'
                        ? 'bg-sky-100 text-sky-700'
                        : uploadStatus === 'error'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {uploadStatus === 'success'
                      ? 'Tersinkron'
                      : uploadStatus === 'uploading'
                      ? 'Mengunggah...'
                      : uploadStatus === 'error'
                      ? 'Gagal Sinkron'
                      : 'Siap Arsip'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {uploadStatus === 'idle' && !uploadMessage
                    ? '6 foto mentah (RAW) resolusi penuh diarsipkan otomatis ke Google Drive Studio.'
                    : uploadMessage}
                </p>
              </div>
            </div>

            {driveFolderLink ? (
              <a
                href={driveFolderLink}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold whitespace-nowrap transition text-center"
              >
                Buka Folder Drive ↗
              </a>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-600 whitespace-nowrap self-start sm:self-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Live Drive Backup</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
