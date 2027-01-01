// src/components/FrameSelectionStep.tsx
'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import {
  Download,
  Upload,
  ArrowLeft,
  CloudUpload,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Check,
  Pencil,
  Lock,
  X,
  ArrowRight,
  ExternalLink,
  QrCode,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { FRAME_TEMPLATES, FrameTemplate } from '@/config/frameConfig';
import { CapturedPhoto, UploadedDriveFile } from '@/types/photobooth';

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
  uploadedFinalFrame: UploadedDriveFile | null;
  isUploadingFinalFrame: boolean;
  onUploadFinalFrame: (frameBlob: Blob) => Promise<UploadedDriveFile | null>;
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
  uploadedFinalFrame,
  isUploadingFinalFrame,
  onUploadFinalFrame,
  onBackToReview,
  onStartNewSession,
}: FrameSelectionStepProps) {
  const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showThankYouCard, setShowThankYouCard] = useState<boolean>(false);
  const [compositePreviewUrl, setCompositePreviewUrl] = useState<string | null>(null);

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
          ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 16);
          ctx.clip();
          drawImageCover(ctx, img, slot.x, slot.y, slot.width, slot.height);
          ctx.restore();

          ctx.save();
          ctx.strokeStyle = accentColor;
          ctx.globalAlpha = 0.16;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 16);
          ctx.stroke();
          ctx.restore();
        } catch (e) {
          console.error(`Gagal memuat gambar slot ${i + 1}`, e);
        }
      } else {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.beginPath();
        ctx.roundRect(slot.x, slot.y, slot.width, slot.height, 16);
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
      ctx.save();
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(24, 24, canvasWidth - 48, canvasHeight - 48, 28);
      ctx.stroke();
      ctx.restore();

      const topText = frameDescription.trim()
        ? `• ${frameDescription.trim().toUpperCase()} •`
        : '• TESSERA ARCHIVE SYSTEM •';
      ctx.fillStyle = accentColor;
      ctx.font = '800 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(topText, canvasWidth / 2, 78);

      ctx.fillStyle = textColor;
      ctx.font = '900 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TESSERA PROJECT', canvasWidth / 2, 1485);

      ctx.fillStyle = accentColor;
      ctx.font = '700 28px sans-serif';
      ctx.fillText('Official Tessera Archive • 2026', canvasWidth / 2, 1540);

      ctx.fillStyle = textColor;
      ctx.globalAlpha = 0.5;
      ctx.font = '600 22px monospace';
      ctx.fillText(new Date().toLocaleString('id-ID'), canvasWidth / 2, 1715);
      ctx.globalAlpha = 1.0;
    }

    try {
      setCompositePreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
    } catch {
      // Ignore if canvas tainted
    }
  }, [photos, selectedTemplate, customOverlayUrl, frameDescription]);

  useEffect(() => {
    renderCompositeCanvas();
  }, [renderCompositeCanvas]);

  // Helper untuk mengunggah hasil frame 4R ke folder Drive sesi yang sama (foto ke-7)
  const triggerFinalFrameUploadIfNeeded = useCallback(() => {
    if (uploadedFinalFrame || isUploadingFinalFrame) return;
    const canvas = compositeCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (blob) {
          void onUploadFinalFrame(blob);
        }
      },
      'image/jpeg',
      0.95
    );
  }, [uploadedFinalFrame, isUploadingFinalFrame, onUploadFinalFrame]);

  // Unduh Hasil Frame Gabungan (.JPG) + arsipkan ke folder Drive sebagai foto ke-7
  const downloadCompositeFrame = () => {
    const canvas = compositeCanvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const link = document.createElement('a');
    link.download = `Tessera_Frame_${Date.now()}.jpg`;
    link.href = dataUrl;
    link.click();

    triggerFinalFrameUploadIfNeeded();
  };

  // Buka Modal Kartu Kenangan & Upload Frame Final ke Google Drive untuk QR Code
  const handleOpenThankYouAndSync = () => {
    setShowThankYouCard(true);
    triggerFinalFrameUploadIfNeeded();
  };

  const mainQrUrl = driveFolderLink || uploadedFinalFrame?.webViewLink || null;

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto">
      {/* Header Halaman Frame */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-6 border-b border-slate-200/80">
        <div>
          <h2 className="text-2xl sm:text-4xl font-black text-[#0b4bb3] tracking-tight">
            Pilih Frame Favoritmu
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
            Pilih satu desain atau unggah PNG buatanmu sendiri. Enam momenmu langsung tampil di
            pratinjau frame 4R.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToReview}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-extrabold text-[#0b4bb3] shadow-2xs transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Review</span>
          </button>

          <button
            type="button"
            onClick={onStartNewSession}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-xs font-extrabold text-slate-600 hover:text-rose-600 shadow-2xs transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Sesi Baru</span>
          </button>
        </div>
      </div>

      {/* Grid Utama */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI (7 cols): Galeri Frame + Deskripsi + PNG + Drive */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Galeri Kartu Frame */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {FRAME_TEMPLATES.map((tpl) => {
              const isSelected = selectedTemplate.id === tpl.id && !customOverlayUrl;

              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl)}
                  className={`relative bg-white rounded-2xl p-4 flex flex-col items-center text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'border-2 border-[#0b4bb3] shadow-md ring-4 ring-[#0b4bb3]/10'
                      : 'border border-slate-200/90 hover:border-[#0b4bb3]/40 shadow-2xs hover:shadow-sm'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#0b4bb3] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}

                  <div
                    className="w-20 h-28 rounded-lg p-1.5 flex flex-col justify-between shadow-sm border border-black/10 mb-3"
                    style={{ backgroundColor: tpl.bgColor }}
                  >
                    <div className="grid grid-cols-2 gap-1 flex-1">
                      {[0, 1, 2, 3, 4, 5].map((slotIdx) => (
                        <div
                          key={slotIdx}
                          className="rounded-[2px] overflow-hidden bg-slate-200/80"
                        >
                          {photos[slotIdx] && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={photos[slotIdx]?.dataUrl}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    <div
                      className="text-[6px] font-black tracking-wider mt-1 truncate"
                      style={{ color: tpl.textColor }}
                    >
                      TESSERA
                    </div>
                  </div>

                  <span className="text-sm font-black text-[#0b4bb3]">{tpl.name}</span>
                  <span className="text-[11px] text-slate-500 mt-0.5">{tpl.subtitle}</span>
                </button>
              );
            })}
          </div>

          {/* Kustomisasi Deskripsi Singkat di Bagian Atas Frame */}
          {!customOverlayUrl && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-[#0b4bb3]">
                  Deskripsi Singkat (Bagian Atas Frame)
                </label>
                <span className="text-[11px] font-bold text-slate-400">
                  {frameDescription.length} / 50
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  maxLength={50}
                  value={frameDescription}
                  onChange={(e) => onChangeFrameDescription(e.target.value)}
                  placeholder="Contoh: SIX-TILE ARCHIVE SYSTEM"
                  className="w-full pl-4 pr-10 py-3 rounded-xl bg-[#f5f8fc] border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:bg-white focus:border-[#0b4bb3] transition"
                />
                <Pencil className="w-4 h-4 text-[#0b4bb3] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="flex items-start gap-2.5 text-[11px] text-slate-500 bg-[#f5f8fc] px-3.5 py-2.5 rounded-xl border border-slate-200/60">
                <Lock className="w-3.5 h-3.5 text-[#0b4bb3] shrink-0 mt-0.5" />
                <span>
                  Teks bagian bawah frame (
                  <strong className="text-slate-700">
                    TESSERA PROJECT • Official Tessera Archive • 2026
                  </strong>
                  ) dikunci permanen sebagai watermark resmi.
                </span>
              </div>
            </div>
          )}

          {/* Upload Custom Frame PNG Transparan */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[#0b4bb3]">
                Custom Frame PNG Overlay
              </span>
              <span className="text-[11px] font-bold text-slate-400">1200 × 1800 px</span>
            </div>

            <label className="flex items-center justify-center gap-2.5 w-full py-3.5 px-4 rounded-xl border-2 border-dashed border-slate-200 hover:border-[#0b4bb3] bg-[#f5f8fc] hover:bg-[#eef4ff] text-xs font-extrabold text-[#0b4bb3] cursor-pointer transition">
              <Upload className="w-4 h-4" />
              <span>
                {customOverlayUrl
                  ? 'Ganti File Desain PNG Overlay'
                  : 'Upload PNG Transparan Sendiri (Opsional)'}
              </span>
              <input
                type="file"
                accept="image/png"
                onChange={onUploadCustomOverlay}
                className="hidden"
              />
            </label>

            {customOverlayUrl && (
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <span className="font-bold text-emerald-700">✓ Frame PNG kustom aktif</span>
                <button
                  type="button"
                  onClick={() => onSelectTemplate(selectedTemplate)}
                  className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-extrabold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            )}
          </div>

          {/* Status Cloud Archive Google Drive */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  uploadStatus === 'error'
                    ? 'bg-rose-50 text-rose-600'
                    : uploadStatus === 'uploading'
                    ? 'bg-[#eef4ff] text-[#0b4bb3]'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                {uploadStatus === 'idle' && <CloudUpload className="w-5 h-5" />}
                {uploadStatus === 'uploading' && <RefreshCw className="w-5 h-5 animate-spin" />}
                {uploadStatus === 'success' && <CheckCircle2 className="w-5 h-5" />}
                {uploadStatus === 'error' && <AlertCircle className="w-5 h-5" />}
              </div>

              <div>
                <p className="text-xs font-black text-slate-800">
                  Cloud Archive (Google Drive)
                  {uploadedFinalFrame && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                      7/7 Foto Lengkap
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {uploadedFinalFrame
                    ? '6 foto mentah + 1 foto ber-frame 4R (total 7 foto) sudah tersimpan di folder.'
                    : isUploadingFinalFrame
                    ? 'Menambahkan foto ber-frame 4R ke folder Google Drive...'
                    : uploadStatus === 'idle' && !uploadMessage
                    ? '6 foto mentah + 1 foto ber-frame 4R diarsipkan otomatis ke Google Drive.'
                    : uploadMessage}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              {driveFolderLink && !uploadedFinalFrame && (
                <button
                  type="button"
                  onClick={triggerFinalFrameUploadIfNeeded}
                  disabled={isUploadingFinalFrame}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ffd400] hover:bg-[#f5c400] disabled:opacity-60 text-[#0b4bb3] text-xs font-black whitespace-nowrap transition cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>{isUploadingFinalFrame ? 'Menyimpan...' : 'Simpan Frame (+1)'}</span>
                </button>
              )}

              {driveFolderLink && (
                <a
                  href={driveFolderLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#eef4ff] hover:bg-[#dce8ff] text-[#0b4bb3] text-xs font-black whitespace-nowrap transition"
                >
                  <span>Buka Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* KOLOM KANAN (5 cols): PANEL PRATINJAU FRAME */}
        <div className="lg:col-span-5 bg-[#e6effc] border border-[#d4e3fa] rounded-2xl p-5 sm:p-6 flex flex-col items-center gap-4">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-black tracking-wider uppercase text-[#0b4bb3]">
              Pratinjau Frame
            </span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-[#0b4bb3]">
              1200 × 1800 px
            </span>
          </div>

          <div className="w-full max-w-[340px] aspect-[2/3] rounded-xl overflow-hidden shadow-xl bg-white border border-white">
            <canvas
              ref={compositeCanvasRef}
              width={1200}
              height={1800}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="w-full text-left">
            <h3 className="text-lg font-black text-[#0b4bb3]">
              {customOverlayUrl ? 'Custom PNG' : selectedTemplate.name}
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              6 foto • format 2 × 3 • kualitas cetak 4R
            </p>
          </div>

          {/* Tombol Download & Selesai */}
          <div className="w-full flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={downloadCompositeFrame}
              className="w-full flex items-center justify-center gap-2 bg-[#ffd400] hover:bg-[#f5c400] text-[#0b4bb3] font-black py-3.5 px-5 rounded-xl shadow-sm transition cursor-pointer text-xs sm:text-sm uppercase tracking-wide"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>Unduh Foto (.JPG)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenThankYouAndSync}
              className="w-full flex items-center justify-center gap-2 bg-[#0b4bb3] hover:bg-[#093d94] text-white font-black py-3 px-5 rounded-xl transition cursor-pointer text-xs uppercase tracking-wide"
            >
              <QrCode className="w-4 h-4" />
              <span>Selesai & QR Code Unduh</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL KARTU KENANGAN & QR CODE PER FOTO */}
      {showThankYouCard && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 my-auto">
            <button
              type="button"
              onClick={() => setShowThankYouCard(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Sisi Kiri (5 cols): Cobalt Blue Hero */}
            <div className="md:col-span-5 bg-[#0b4bb3] text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-wider uppercase text-[#ffd400]">
                  ✓ Sesi Selesai
                </span>
                <h3 className="text-3xl font-black mt-2 tracking-tight">Terima Kasih!</h3>
                <p className="text-xs sm:text-sm text-blue-100 mt-2 leading-relaxed">
                  Enam momenmu siap jadi kenangan. Scan QR Code di samping untuk mengunduh hasil
                  frame maupun tiap foto mentah langsung ke HP.
                </p>
              </div>

              <div className="flex items-center gap-4">
                {compositePreviewUrl && (
                  <div className="w-24 aspect-[2/3] rounded-lg overflow-hidden shadow-xl border-2 border-white/20 shrink-0 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={compositePreviewUrl}
                      alt="Hasil Frame Tessera"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="text-base font-black text-[#ffd400] leading-snug">
                  Capture the Moment, Keep the Memory.
                </p>
              </div>

              <p className="text-[11px] font-bold tracking-widest uppercase text-blue-200">
                TESSERA PROJECT / 2026
              </p>
            </div>

            {/* Sisi Kanan (7 cols): 1 QR Code Folder Sesi untuk Mengunduh Semua Foto */}
            <div className="md:col-span-7 bg-white p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div>
                <div className="mb-4 pr-8">
                  <h4 className="text-lg font-black text-[#0b4bb3]">
                    Scan untuk Mengunduh Semua Foto
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Arahkan kamera HP ke QR Code di bawah untuk membuka tampilan folder Google Drive
                    berisi seluruh foto &amp; frame 4R.
                  </p>
                </div>

                <div className="w-full p-5 rounded-2xl border border-slate-200 bg-[#f5f8fc] flex flex-col items-center text-center gap-3">
                  {isUploadingFinalFrame ? (
                    <div className="py-10 flex flex-col items-center gap-3">
                      <RefreshCw className="w-8 h-8 text-[#0b4bb3] animate-spin" />
                      <p className="text-xs font-bold text-[#0b4bb3]">
                        Menyinkronkan Frame 4R ke Folder Google Drive...
                      </p>
                    </div>
                  ) : mainQrUrl ? (
                    <>
                      <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-200">
                        <QRCodeSVG value={mainQrUrl} size={184} level="M" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-[#0b4bb3]">
                          QR CODE FOLDER SESI (6 FOTO + FRAME 4R)
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 max-w-sm">
                          Anda dapat melihat semua item di dalam folder, memilih semuanya, lalu
                          mengunduh sekaligus.
                        </p>
                      </div>
                      <a
                        href={mainQrUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-black text-[#0b4bb3] underline underline-offset-2"
                      >
                        <span>Buka Folder Google Drive</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </>
                  ) : (
                    <div className="py-6 px-2 flex flex-col items-center gap-2">
                      <AlertCircle
                        className={`w-8 h-8 ${
                          uploadStatus === 'error' ? 'text-rose-500' : 'text-amber-500'
                        }`}
                      />
                      <p className="text-xs font-black text-slate-800">
                        {uploadStatus === 'error'
                          ? 'Gagal Mengunggah ke Google Drive'
                          : 'QR Code Drive Belum Aktif'}
                      </p>
                      <p className="text-[11px] text-slate-500 max-w-sm leading-relaxed">
                        {uploadStatus === 'error' && uploadMessage
                          ? uploadMessage
                          : 'Kredensial Google Drive di .env.local belum terbaca. Pastikan sudah diisi dan restart server (npm run dev).'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={downloadCompositeFrame}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#ffd400] hover:bg-[#f5c400] text-[#0b4bb3] font-black text-xs uppercase tracking-wide transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowThankYouCard(false);
                    onStartNewSession();
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0b4bb3] font-black text-xs uppercase tracking-wide transition cursor-pointer"
                >
                  Kembali ke Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
