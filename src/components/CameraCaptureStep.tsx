// src/components/CameraCaptureStep.tsx
'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  FlipHorizontal,
  Timer,
  RefreshCw,
  ArrowLeft,
  Grid3X3,
  Check,
  XCircle,
} from 'lucide-react';
import { CapturedPhoto } from '@/types/photobooth';

interface CameraCaptureStepProps {
  onCaptureComplete: (photos: CapturedPhoto[]) => void;
  existingPhotos?: (CapturedPhoto | null)[];
  retakeSlotIndex?: number | null;
  onSingleCaptureComplete?: (slotIndex: number, photo: CapturedPhoto) => void;
  onCancelRetake?: () => void;
}

const POSE_PROMPTS = [
  'Lihat kamera. Jadilah dirimu sendiri!',
  'Pose #2: Tunjukkan senyum terbaikmu!',
  'Pose #3: Gaya bebas atau peace sign!',
  'Pose #4: Ekspresi ceria & spontan!',
  'Pose #5: Gaya kompak bareng teman!',
  'Pose #6: Pose pamungkas yang ikonik!',
];

export default function CameraCaptureStep({
  onCaptureComplete,
  existingPhotos,
  retakeSlotIndex,
  onSingleCaptureComplete,
  onCancelRetake,
}: CameraCaptureStepProps) {
  const isRetakeMode = retakeSlotIndex !== null && retakeSlotIndex !== undefined;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cancelRequestedRef = useRef<boolean>(false);

  // Camera & UI States
  const [hasCamera, setHasCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializingCamera, setIsInitializingCamera] = useState<boolean>(false);
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [timerSeconds, setTimerSeconds] = useState<number>(3);
  const [showGrid, setShowGrid] = useState<boolean>(false);

  // Capture session states
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashEffect, setFlashEffect] = useState<boolean>(false);
  const [liveSessionPhotos, setLiveSessionPhotos] = useState<(CapturedPhoto | null)[]>(
    Array(6).fill(null)
  );

  // 1. Helper Permintaan Stream Kamera
  const requestMediaStream = useCallback(async (): Promise<MediaStream> => {
    if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
      throw new Error('NOT_SUPPORTED');
    }

    try {
      return await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          facingMode: 'user',
        },
        audio: false,
      });
    } catch {
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
  }, []);

  const handleCameraError = useCallback((err: unknown) => {
    console.error('Gagal mengakses kamera:', err);
    setHasCamera(false);
    const errorObj = err as { name?: string; message?: string };
    if (errorObj?.name === 'NotAllowedError' || errorObj?.name === 'PermissionDeniedError') {
      setCameraError(
        'Izin kamera ditolak. Klik ikon gembok (🔒) atau pengaturan izin di sebelah alamat URL browser Anda, ubah izin Kamera menjadi "Allow", lalu klik Coba Lagi.'
      );
    } else if (errorObj?.name === 'NotFoundError' || errorObj?.name === 'DevicesNotFoundError') {
      setCameraError(
        'Perangkat webcam tidak ditemukan. Pastikan webcam terpasang dengan benar di perangkat Anda.'
      );
    } else if (errorObj?.name === 'NotReadableError' || errorObj?.name === 'TrackStartError') {
      setCameraError(
        'Kamera sedang dipakai aplikasi lain (seperti Zoom, OBS, Discord, atau tab lain). Tutup aplikasi tersebut lalu klik Coba Lagi.'
      );
    } else if (errorObj?.message === 'NOT_SUPPORTED') {
      setCameraError(
        'Akses kamera memerlukan konteks aman. Pastikan membuka aplikasi melalui http://localhost:3000 atau HTTPS.'
      );
    } else {
      setCameraError(errorObj?.message || 'Gagal mengakses perangkat kamera Anda.');
    }
  }, []);

  // 2. Inisialisasi Kamera Saat Komponen Mount
  useEffect(() => {
    let active = true;

    requestMediaStream()
      .then((mediaStream) => {
        if (!active) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch((e) => console.warn('Autoplay dicegah oleh browser:', e));
          };
        }
        setHasCamera(true);
        setCameraError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        handleCameraError(err);
      });

    return () => {
      active = false;
      cancelRequestedRef.current = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [requestMediaStream, handleCameraError]);

  // Tombol Manual Retry Kamera dari UI
  const handleManualRetryCamera = async () => {
    setIsInitializingCamera(true);
    setCameraError(null);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    try {
      const mediaStream = await requestMediaStream();
      streamRef.current = mediaStream;

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch((e) => console.warn('Autoplay dicegah oleh browser:', e));
        };
      }
      setHasCamera(true);
      setCameraError(null);
    } catch (err: unknown) {
      handleCameraError(err);
    } finally {
      setIsInitializingCamera(false);
    }
  };

  // 3. Menangkap 1 Frame Mentah dari Video Kamera
  const captureSingleFrame = (): Promise<CapturedPhoto> => {
    return new Promise((resolve, reject) => {
      const video = videoRef.current;
      if (!video) return reject('Elemen video tidak ditemukan.');

      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = video.videoWidth || 1280;
      tempCanvas.height = video.videoHeight || 720;
      const ctx = tempCanvas.getContext('2d');

      if (!ctx) return reject('Gagal membuat context 2D.');

      if (isMirrored) {
        ctx.translate(tempCanvas.width, 0);
        ctx.scale(-1, 1);
      }

      ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

      const dataUrl = tempCanvas.toDataURL('image/jpeg', 0.95);
      tempCanvas.toBlob(
        (blob) => {
          if (!blob) return reject('Gagal membuat Blob foto.');
          resolve({ blob, dataUrl });
        },
        'image/jpeg',
        0.95
      );
    });
  };

  // Helper Countdown dengan dukungan pembatalan sesi
  const runCountdown = async (seconds: number): Promise<boolean> => {
    for (let s = seconds; s > 0; s--) {
      if (cancelRequestedRef.current) {
        setCountdown(null);
        return false;
      }
      setCountdown(s);
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (cancelRequestedRef.current) {
      setCountdown(null);
      return false;
    }
    setCountdown(null);
    setFlashEffect(true);
    setTimeout(() => setFlashEffect(false), 220);
    return true;
  };

  // 4. Mulai Sesi 6 Foto Otomatis Beruntun
  const handleStartCaptureSession = async () => {
    if (isCapturing || !hasCamera) return;

    cancelRequestedRef.current = false;
    setIsCapturing(true);
    setLiveSessionPhotos(Array(6).fill(null));
    const sessionPhotos: CapturedPhoto[] = [];

    for (let i = 0; i < 6; i++) {
      if (cancelRequestedRef.current) break;

      setActiveSlot(i);
      const completedCountdown = await runCountdown(timerSeconds);
      if (!completedCountdown || cancelRequestedRef.current) break;

      try {
        const captured = await captureSingleFrame();
        sessionPhotos.push(captured);
        setLiveSessionPhotos((prev) => prev.map((item, idx) => (idx === i ? captured : item)));
      } catch (err) {
        console.error(`Gagal mengambil foto ke-${i + 1}:`, err);
      }

      if (i < 5 && !cancelRequestedRef.current) {
        await new Promise((r) => setTimeout(r, 750));
      }
    }

    setActiveSlot(null);
    setCountdown(null);
    setIsCapturing(false);

    if (!cancelRequestedRef.current && sessionPhotos.length === 6) {
      onCaptureComplete(sessionPhotos);
    }
  };

  // 5. Mode Foto Ulang 1 Foto Khusus untuk Slot Tertentu
  const handleStartSingleCapture = async () => {
    if (isCapturing || !hasCamera || retakeSlotIndex === null || retakeSlotIndex === undefined) return;

    cancelRequestedRef.current = false;
    setIsCapturing(true);
    setActiveSlot(retakeSlotIndex);

    const completedCountdown = await runCountdown(timerSeconds);
    if (!completedCountdown || cancelRequestedRef.current) {
      setActiveSlot(null);
      setIsCapturing(false);
      return;
    }

    try {
      const captured = await captureSingleFrame();
      onSingleCaptureComplete?.(retakeSlotIndex, captured);
    } catch (err) {
      console.error(`Gagal mengambil foto ulang slot ${retakeSlotIndex + 1}:`, err);
    } finally {
      setActiveSlot(null);
      setIsCapturing(false);
    }
  };

  const handleCancelActiveSession = () => {
    cancelRequestedRef.current = true;
    setCountdown(null);
    setActiveSlot(null);
    setIsCapturing(false);
    setLiveSessionPhotos(Array(6).fill(null));
  };

  const existingCount = existingPhotos?.filter((p) => p !== null).length ?? 0;
  const displayGridPhotos = isRetakeMode ? existingPhotos ?? Array(6).fill(null) : liveSessionPhotos;
  const liveCapturedCount = liveSessionPhotos.filter((p) => p !== null).length;

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto">
      {/* Header Judul Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl sm:text-4xl font-black text-[#0b4bb3] tracking-tight">
            {isRetakeMode
              ? `Foto Ulang Pose #${retakeSlotIndex + 1}`
              : 'Smile! Saatnya ambil momen.'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
            {isRetakeMode
              ? `Sistem akan mengambil 1 foto pengganti dengan jeda ${timerSeconds} detik dan langsung memperbarui Pose #${retakeSlotIndex + 1}.`
              : `${timerSeconds} detik untuk setiap pose. Kamera akan mengambil enam foto secara otomatis setelah tombol shutter ditekan.`}
          </p>
        </div>

        {isRetakeMode && onCancelRetake && (
          <button
            type="button"
            onClick={onCancelRetake}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-extrabold text-[#0b4bb3] shadow-2xs transition cursor-pointer self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Batal & Kembali ke Review</span>
          </button>
        )}
      </div>

      {/* GRID UTAMA 2 KOLOM: Kiri Viewfinder + Kontrol Shutter, Kanan Grid 6 Slot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI (7 cols): VIEWFINDER KAMERA + TOMBOL SHUTTER & TIMER DI BAWAHNYA */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative w-full aspect-[4/3] bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 shadow-lg">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isMirrored ? 'scale-x-[-1]' : ''
              }`}
            />

            {/* Grid 3x3 Opsional */}
            {showGrid && hasCamera && (
              <div className="pointer-events-none absolute inset-0 z-10">
                <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/25" />
                <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/25" />
                <div className="absolute left-0 right-0 top-1/3 h-px bg-white/25" />
                <div className="absolute left-0 right-0 top-2/3 h-px bg-white/25" />
              </div>
            )}

            {/* Efek Flash Putih Saat Jepret */}
            {flashEffect && <div className="absolute inset-0 bg-white z-40 animate-ping" />}

            {/* Overlay jika Kamera Belum Terdeteksi */}
            {!hasCamera && (
              <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-30">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-[#ffd400] mb-3">
                  <CameraOff className="w-7 h-7" />
                </div>
                <h3 className="text-base font-extrabold text-white mb-1.5">Kamera Belum Aktif</h3>
                <p className="text-xs text-slate-300 max-w-md mb-4 leading-relaxed">
                  {cameraError || 'Sedang menghubungkan ke perangkat kamera Anda...'}
                </p>
                <button
                  type="button"
                  onClick={handleManualRetryCamera}
                  disabled={isInitializingCamera}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ffd400] hover:bg-[#f5c400] disabled:opacity-50 text-[#0b4bb3] font-black text-xs transition cursor-pointer shadow-md"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isInitializingCamera ? 'animate-spin' : ''}`}
                  />
                  <span>{isInitializingCamera ? 'Menghubungkan...' : 'Izinkan & Coba Lagi'}</span>
                </button>
              </div>
            )}

            {/* Countdown Lingkaran Kuning Tengah (Sesuai Referensi) */}
            {countdown !== null && (
              <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center z-30">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#ffd400] text-[#0b4bb3] flex items-center justify-center text-5xl sm:text-6xl font-black shadow-2xl ring-8 ring-white/30 animate-pulse">
                  {countdown}
                </div>
              </div>
            )}

            {/* Pill Pojok Kiri Atas: Status Foto */}
            <div className="absolute top-3.5 left-3.5 flex items-center gap-2 bg-white/95 backdrop-blur-sm px-3.5 py-1.5 rounded-full shadow-md z-20">
              <span
                className={`w-2 h-2 rounded-full ${
                  hasCamera ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="text-xs font-extrabold text-[#0b4bb3]">
                {isRetakeMode
                  ? `Foto ulang slot #${retakeSlotIndex + 1}`
                  : isCapturing
                  ? `Foto ke ${(activeSlot ?? 0) + 1} dari 6`
                  : hasCamera
                  ? 'Kamera Siap • 6 Pose'
                  : 'Kamera Mati'}
              </span>
            </div>

            {/* Tombol Grid & Cermin Pojok Kanan Atas */}
            <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-20">
              <button
                type="button"
                onClick={() => setShowGrid(!showGrid)}
                title="Garis Bantu Grid"
                className={`p-2 rounded-full backdrop-blur-sm transition cursor-pointer shadow-sm ${
                  showGrid
                    ? 'bg-[#0b4bb3] text-white'
                    : 'bg-white/90 text-slate-700 hover:bg-white'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMirrored(!isMirrored)}
                disabled={isCapturing}
                title="Balik Cermin"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold backdrop-blur-sm transition cursor-pointer shadow-sm ${
                  isMirrored
                    ? 'bg-white/95 text-[#0b4bb3]'
                    : 'bg-slate-900/75 text-white hover:bg-slate-900'
                }`}
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                <span>{isMirrored ? 'Cermin ON' : 'Cermin OFF'}</span>
              </button>
            </div>

            {/* Banner Instruksi Biru di Bawah Viewfinder */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5 z-20">
              <div className="w-full py-2.5 px-4 rounded-xl bg-[#0b4bb3]/95 backdrop-blur-sm text-white text-center text-xs sm:text-sm font-bold shadow-lg">
                {isRetakeMode
                  ? `Tersenyum! Pengambilan 1 foto untuk Slot #${retakeSlotIndex + 1}`
                  : isCapturing && activeSlot !== null
                  ? POSE_PROMPTS[activeSlot] || POSE_PROMPTS[0]
                  : POSE_PROMPTS[0]}
              </div>
            </div>
          </div>

          {/* PANEL KONTROL DI BAWAH PREVIEW KAMERA: SHUTTER LINGKARAN & MENU TIMER */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Kiri: Menu Pilih Timer */}
            <div className="flex flex-col items-center sm:items-start gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5 text-[#0b4bb3]" />
                <span>Pilih Timer</span>
              </span>
              <div className="inline-flex items-center bg-[#f5f8fc] border border-slate-200 rounded-xl p-1 gap-1">
                {[2, 3, 5, 10].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setTimerSeconds(sec)}
                    disabled={isCapturing}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                      timerSeconds === sec
                        ? 'bg-[#0b4bb3] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#0b4bb3]'
                    }`}
                  >
                    {sec}d
                  </button>
                ))}
              </div>
            </div>

            {/* Tengah: Tombol Lingkaran Shutter */}
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={isRetakeMode ? handleStartSingleCapture : handleStartCaptureSession}
                disabled={isCapturing || !hasCamera}
                aria-label={
                  isRetakeMode
                    ? `Jepret Foto Ulang Slot #${(retakeSlotIndex ?? 0) + 1}`
                    : 'Mulai 6 Foto Otomatis'
                }
                className={`group relative flex items-center justify-center w-16 h-16 sm:w-18 sm:h-18 rounded-full border-4 p-1 transition-all cursor-pointer ${
                  isCapturing
                    ? 'border-[#0b4bb3]/40 scale-95 opacity-80 cursor-not-allowed'
                    : !hasCamera
                    ? 'border-slate-300 opacity-50 cursor-not-allowed'
                    : 'border-[#0b4bb3] hover:scale-105 active:scale-95 shadow-md shadow-[#0b4bb3]/20'
                }`}
              >
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center transition-colors ${
                    isCapturing
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-[#ffd400] group-hover:bg-[#f5c400] text-[#0b4bb3]'
                  }`}
                >
                  {isCapturing ? (
                    <span className="text-xs font-black">
                      {isRetakeMode ? '1/1' : `${(activeSlot ?? 0) + 1}/6`}
                    </span>
                  ) : (
                    <Camera className="w-6 h-6 stroke-[2.3]" />
                  )}
                </div>
              </button>

              <div className="text-left">
                <p className="text-xs sm:text-sm font-black text-[#0b4bb3]">
                  {isCapturing
                    ? isRetakeMode
                      ? `Menjepret Pose #${(retakeSlotIndex ?? 0) + 1}...`
                      : `Mengambil Pose ${(activeSlot ?? 0) + 1}/6...`
                    : isRetakeMode
                    ? `Jepret Slot #${(retakeSlotIndex ?? 0) + 1}`
                    : 'Mulai 6 Foto'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Jeda {timerSeconds} detik per pose
                </p>
              </div>
            </div>

            {/* Kanan: Shortcut ke Review jika sudah punya 6 foto */}
            <div className="flex items-center">
              {existingCount === 6 && !isRetakeMode && !isCapturing ? (
                <button
                  type="button"
                  onClick={() => {
                    const validPhotos = existingPhotos?.filter(
                      (p): p is CapturedPhoto => p !== null
                    );
                    if (validPhotos && validPhotos.length === 6) {
                      onCaptureComplete(validPhotos);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#eef4ff] hover:bg-[#dce8ff] text-[#0b4bb3] text-xs font-extrabold transition cursor-pointer"
                >
                  Ke Review →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleManualRetryCamera}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition cursor-pointer"
                >
                  Reset Kamera
                </button>
              )}
            </div>
          </div>
        </div>

        {/* KOLOM KANAN (5 cols): PANEL PROGRES 0 / 6 FOTO TERSIMPAN */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base sm:text-lg font-black text-[#0b4bb3]">
                {isRetakeMode
                  ? `Target: Slot #${(retakeSlotIndex ?? 0) + 1}`
                  : `${liveCapturedCount} / 6 foto tersimpan`}
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#eef4ff] text-[#0b4bb3]">
                Format 2 × 3
              </span>
            </div>

            {/* Grid 2x3 Slot 01..06 */}
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const slotPhoto = displayGridPhotos[idx];
                const isSlotActive = activeSlot === idx || (isRetakeMode && retakeSlotIndex === idx);
                const slotLabel = String(idx + 1).padStart(2, '0');

                return (
                  <div
                    key={idx}
                    className={`relative aspect-[4/3] rounded-xl overflow-hidden flex items-center justify-center transition-all ${
                      isSlotActive
                        ? 'border-2 border-[#0b4bb3] bg-[#eef4ff]/60 ring-4 ring-[#0b4bb3]/10'
                        : slotPhoto
                        ? 'border border-slate-200 bg-slate-100'
                        : 'border border-slate-200/70 bg-[#f5f8fc]'
                    }`}
                  >
                    {slotPhoto ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slotPhoto.dataUrl}
                          alt={`Slot ${slotLabel}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-white/90 text-[#0b4bb3] text-[10px] font-black shadow-2xs">
                          {slotLabel}
                        </span>
                        {!(isRetakeMode && retakeSlotIndex === idx) && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#0b4bb3] text-white flex items-center justify-center shadow-2xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                        {isRetakeMode && retakeSlotIndex === idx && (
                          <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-[#ffd400] text-[#0b4bb3] text-[10px] font-black shadow-2xs">
                            Diganti
                          </span>
                        )}
                      </>
                    ) : (
                      <span
                        className={`text-sm font-extrabold ${
                          isSlotActive ? 'text-[#0b4bb3]' : 'text-slate-400'
                        }`}
                      >
                        {slotLabel}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tombol Batalkan Sesi di Bawah Grid */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            {isCapturing ? (
              <button
                type="button"
                onClick={handleCancelActiveSession}
                className="w-full py-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black tracking-wide uppercase transition cursor-pointer flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                <span>Batalkan Sesi</span>
              </button>
            ) : isRetakeMode && onCancelRetake ? (
              <button
                type="button"
                onClick={onCancelRetake}
                className="w-full py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0b4bb3] text-xs font-black tracking-wide uppercase transition cursor-pointer"
              >
                Batalkan Foto Ulang
              </button>
            ) : (
              <p className="text-[11px] text-center text-slate-400 font-medium py-1.5">
                Setelah 6 foto selesai, otomatis lanjut ke halaman Review.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
