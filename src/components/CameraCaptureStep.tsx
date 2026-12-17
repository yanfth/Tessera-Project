// src/components/CameraCaptureStep.tsx
'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  FlipHorizontal,
  Timer,
  RefreshCw,
  Sparkles,
  ArrowLeft,
  Grid3X3,
  Smile,
  Heart,
  Zap,
  Stars,
  CheckCircle2,
  CloudUpload,
  LayoutGrid,
} from 'lucide-react';
import { CapturedPhoto } from '@/types/photobooth';

interface CameraCaptureStepProps {
  onCaptureComplete: (photos: CapturedPhoto[]) => void;
  existingPhotos?: (CapturedPhoto | null)[];
  retakeSlotIndex?: number | null;
  onSingleCaptureComplete?: (slotIndex: number, photo: CapturedPhoto) => void;
  onCancelRetake?: () => void;
}

const POSE_IDEAS = [
  {
    title: 'Senyum Hangat',
    subtitle: 'Tatap langsung ke lensa',
    icon: Smile,
    badgeClass: 'bg-violet-100 text-violet-600 border-violet-200',
  },
  {
    title: 'Peace & Heart',
    subtitle: 'Gaya manis ala K-Studio',
    icon: Heart,
    badgeClass: 'bg-pink-100 text-pink-600 border-pink-200',
  },
  {
    title: 'Ekspresi Lucu',
    subtitle: 'Wink atau gaya kompak ceria',
    icon: Zap,
    badgeClass: 'bg-emerald-100 text-emerald-600 border-emerald-200',
  },
  {
    title: 'Free Style',
    subtitle: 'Gaya bebas penuh karakter',
    icon: Stars,
    badgeClass: 'bg-amber-100 text-amber-600 border-amber-200',
  },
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

  // Camera & UI States
  const [hasCamera, setHasCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializingCamera, setIsInitializingCamera] = useState<boolean>(false);
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [timerSeconds, setTimerSeconds] = useState<number>(3);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [softLight, setSoftLight] = useState<boolean>(true);

  // Capture session states
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashEffect, setFlashEffect] = useState<boolean>(false);
  const [tempCapturedCount, setTempCapturedCount] = useState<number>(0);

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

  // Helper Countdown
  const runCountdown = async (seconds: number) => {
    for (let s = seconds; s > 0; s--) {
      setCountdown(s);
      await new Promise((r) => setTimeout(r, 1000));
    }
    setCountdown(null);
    setFlashEffect(true);
    setTimeout(() => setFlashEffect(false), 220);
  };

  // 4. Mulai Sesi 6 Foto Otomatis Beruntun
  const handleStartCaptureSession = async () => {
    if (isCapturing || !hasCamera) return;

    setIsCapturing(true);
    setTempCapturedCount(0);
    const sessionPhotos: CapturedPhoto[] = [];

    for (let i = 0; i < 6; i++) {
      setActiveSlot(i);
      await runCountdown(timerSeconds);

      try {
        const captured = await captureSingleFrame();
        sessionPhotos.push(captured);
        setTempCapturedCount(sessionPhotos.length);
      } catch (err) {
        console.error(`Gagal mengambil foto ke-${i + 1}:`, err);
      }

      // Jeda antar jepretan agar pengguna siap berganti gaya
      if (i < 5) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }

    setActiveSlot(null);
    setIsCapturing(false);

    if (sessionPhotos.length === 6) {
      onCaptureComplete(sessionPhotos);
    }
  };

  // 5. Mode Foto Ulang 1 Foto Khusus untuk Slot Tertentu
  const handleStartSingleCapture = async () => {
    if (isCapturing || !hasCamera || retakeSlotIndex === null || retakeSlotIndex === undefined) return;

    setIsCapturing(true);
    setActiveSlot(retakeSlotIndex);

    await runCountdown(timerSeconds);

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

  const existingCount = existingPhotos?.filter((p) => p !== null).length ?? 0;

  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto">
      {/* Header Judul Halaman */}
      <div className="text-center mb-6 px-2">
        {isRetakeMode ? (
          <>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-100/90 border border-amber-300/80 text-amber-800 text-xs font-bold mb-2.5 shadow-xs">
              <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
              <span>Mode Foto Ulang • Pose #{retakeSlotIndex + 1}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Ambil{' '}
              <span className="bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 bg-clip-text text-transparent">
                1 Foto Pengganti
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-lg mx-auto leading-relaxed">
              Sistem hanya akan melakukan <strong>1 kali jepretan</strong> dan otomatis menggantikan
              foto pada Pose #{retakeSlotIndex + 1}.
            </p>
            {onCancelRetake && (
              <button
                type="button"
                onClick={onCancelRetake}
                className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-violet-700 bg-white hover:bg-violet-50 border border-slate-200/90 px-4 py-2 rounded-full shadow-xs transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Batal & Kembali ke Review</span>
              </button>
            )}
          </>
        ) : (
          <>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Bersiap untuk{' '}
              <span className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-500 bg-clip-text text-transparent">
                6 Foto Otomatis
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-lg mx-auto leading-relaxed">
              Atur timer yang nyaman, posisikan gaya terbaik Anda, lalu tekan tombol lingkaran
              shutter di bawah.
            </p>
          </>
        )}
      </div>

      {/* STUDIO CAMERA MONITOR FRAME */}
      <div
        className={`relative w-full bg-white p-3 sm:p-4 rounded-[32px] border transition-all duration-500 ${
          softLight
            ? 'border-violet-200/90 shadow-[0_20px_70px_rgba(139,92,246,0.22)] ring-4 ring-violet-100/80'
            : 'border-slate-200/90 shadow-xl'
        }`}
      >
        {/* Top Bezel Webcam Lens Dot */}
        <div className="hidden sm:flex items-center justify-center gap-1.5 pb-2.5">
          <span className="w-2 h-2 rounded-full bg-slate-300" />
          <span className="w-6 h-1.5 rounded-full bg-slate-800" />
          <span
            className={`w-2 h-2 rounded-full ${
              hasCamera ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
            }`}
          />
        </div>

        {/* Inner Video Screen */}
        <div className="relative w-full aspect-video sm:aspect-[16/10] bg-slate-900 rounded-2xl sm:rounded-[22px] overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover transition-transform duration-300 ${
              isMirrored ? 'scale-x-[-1]' : ''
            }`}
          />

          {/* Soft Light Screen Vignette Glow */}
          {softLight && hasCamera && (
            <div className="pointer-events-none absolute inset-0 ring-inset ring-12 ring-white/15 rounded-[22px] z-10" />
          )}

          {/* Rule of Thirds Grid & Center Focus Reticle */}
          {showGrid && hasCamera && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {/* Vertical Lines */}
              <div className="absolute top-0 bottom-0 left-1/3 w-px bg-white/25" />
              <div className="absolute top-0 bottom-0 left-2/3 w-px bg-white/25" />
              {/* Horizontal Lines */}
              <div className="absolute left-0 right-0 top-1/3 h-px bg-white/25" />
              <div className="absolute left-0 right-0 top-2/3 h-px bg-white/25" />

              {/* Center Focus Target */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center opacity-70">
                <div className="w-6 h-6 border border-white/70 rounded-md" />
                <div className="absolute w-1.5 h-1.5 bg-white rounded-full" />
              </div>

              {/* Viewfinder Corner Brackets */}
              <div className="absolute top-5 left-5 w-5 h-5 border-t-2 border-l-2 border-white/60 rounded-tl-sm" />
              <div className="absolute top-5 right-5 w-5 h-5 border-t-2 border-r-2 border-white/60 rounded-tr-sm" />
              <div className="absolute bottom-14 left-5 w-5 h-5 border-b-2 border-l-2 border-white/60 rounded-bl-sm" />
              <div className="absolute bottom-14 right-5 w-5 h-5 border-b-2 border-r-2 border-white/60 rounded-br-sm" />
            </div>
          )}

          {/* Efek Flash Putih Saat Jepret */}
          {flashEffect && <div className="absolute inset-0 bg-white z-40 animate-ping" />}

          {/* Overlay jika Kamera Belum Terdeteksi atau Izin Ditolak */}
          {!hasCamera && (
            <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-30">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300 mb-3.5 shadow-inner">
                <CameraOff className="w-8 h-8" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-white mb-1.5">
                Kamera Belum Aktif
              </h3>
              <p className="text-xs text-slate-300 max-w-md mb-5 leading-relaxed">
                {cameraError || 'Sedang menghubungkan ke perangkat kamera Anda...'}
              </p>
              <button
                type="button"
                onClick={handleManualRetryCamera}
                disabled={isInitializingCamera}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 hover:from-violet-500 hover:to-fuchsia-400 disabled:opacity-50 text-white font-bold text-xs transition cursor-pointer shadow-lg shadow-violet-500/30"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isInitializingCamera ? 'animate-spin' : ''}`} />
                {isInitializingCamera ? 'Menghubungkan...' : 'Izinkan & Coba Lagi'}
              </button>
            </div>
          )}

          {/* Overlay Countdown Besar Saat Sesi Berlangsung */}
          {countdown !== null && (
            <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] flex flex-col items-center justify-center z-30">
              <div
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-extrabold mb-3 shadow-lg ${
                  isRetakeMode
                    ? 'bg-white/95 border-amber-300 text-amber-700'
                    : 'bg-white/95 border-violet-200 text-violet-700'
                }`}
              >
                <Camera className="w-3.5 h-3.5 animate-pulse" />
                <span>
                  {isRetakeMode
                    ? `Mengambil Foto Ulang Pose #${(retakeSlotIndex ?? 0) + 1}`
                    : `Mengambil Pose #${(activeSlot ?? 0) + 1} dari 6`}
                </span>
              </div>
              <span className="text-8xl sm:text-9xl font-black text-white drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)] animate-pulse">
                {countdown}
              </span>
            </div>
          )}

          {/* Pojok Kiri Atas: Badge Status Kamera Live */}
          <div className="absolute top-3.5 left-3.5 flex items-center gap-2 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/60 shadow-md text-xs z-20">
            <span
              className={`w-2 h-2 rounded-full ${
                hasCamera ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span className="font-extrabold text-slate-800 tracking-wide text-[11px]">
              {hasCamera ? 'KAMERA LIVE' : 'KAMERA MATI'}
            </span>
            <span className="hidden sm:inline text-slate-400">•</span>
            <span className="hidden sm:inline text-[11px] font-semibold text-slate-500">
              1080p FHD Studio
            </span>
          </div>

          {/* Pojok Kanan Atas: Tombol Grid & Soft Light */}
          <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-20">
            <button
              type="button"
              onClick={() => setShowGrid(!showGrid)}
              title="Tampilkan / Sembunyikan Garis Grid"
              className={`p-2 rounded-full backdrop-blur-md border transition cursor-pointer shadow-md ${
                showGrid
                  ? 'bg-white/90 text-violet-700 border-white'
                  : 'bg-slate-900/60 text-white/80 border-white/20 hover:bg-slate-900/80'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setSoftLight(!softLight)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border text-[11px] font-bold transition cursor-pointer shadow-md ${
                softLight
                  ? 'bg-white/90 text-violet-700 border-white'
                  : 'bg-slate-900/60 text-white/80 border-white/20 hover:bg-slate-900/80'
              }`}
            >
              <Sparkles className="w-3 h-3 text-fuchsia-500" />
              <span>{softLight ? 'Soft Light On' : 'Soft Light Off'}</span>
            </button>
          </div>

          {/* Pojok Kiri Bawah: Indikator Pose Saat Sesi Berjalan */}
          <div className="absolute bottom-12 sm:bottom-14 left-3.5 z-20">
            {isRetakeMode ? (
              <div className="inline-flex items-center gap-2 bg-amber-500/95 backdrop-blur-md text-white px-3.5 py-1.5 rounded-full text-xs font-bold shadow-md">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Target: Pose #{(retakeSlotIndex ?? 0) + 1}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 bg-slate-900/75 backdrop-blur-md text-white px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/15">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>
                  {isCapturing
                    ? `Pose ${tempCapturedCount} dari 6 Foto Diambil`
                    : `Siap Mengambil 6 Pose Otomatis`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FLOATING CONTROL DOCK (Overlapping Bottom of Camera Monitor) */}
      <div className="relative z-20 -mt-8 sm:-mt-11 w-[95%] max-w-3xl bg-white/95 backdrop-blur-xl border border-violet-100 rounded-[28px] p-5 sm:p-6 shadow-[0_20px_50px_rgba(109,40,217,0.12)]">
        <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-6">
          {/* KOLOM KIRI: PILIH TIMER */}
          <div className="flex flex-col items-center sm:items-start gap-2">
            <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-violet-600" />
              Pilih Timer
            </span>

            <div className="inline-flex items-center bg-slate-100/90 border border-slate-200/80 rounded-full p-1 text-xs">
              {[2, 3, 5, 10].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setTimerSeconds(sec)}
                  disabled={isCapturing}
                  className={`px-3.5 py-1.5 rounded-full font-extrabold transition cursor-pointer ${
                    timerSeconds === sec
                      ? isRetakeMode
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-white text-violet-700 shadow-xs border border-violet-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {sec}d
                </button>
              ))}
            </div>

            <span className="text-[11px] text-slate-400 font-medium">
              Jeda waktu antar pengambilan foto
            </span>
          </div>

          {/* KOLOM TENGAH: TOMBOL LINGKARAN SHUTTER */}
          <div className="flex flex-col items-center justify-center -my-1">
            <button
              type="button"
              onClick={isRetakeMode ? handleStartSingleCapture : handleStartCaptureSession}
              disabled={isCapturing || !hasCamera}
              aria-label={
                isRetakeMode
                  ? `Jepret Foto Ulang Pose #${(retakeSlotIndex ?? 0) + 1}`
                  : 'Mulai 6 Foto Otomatis'
              }
              className={`group relative flex items-center justify-center w-20 h-20 rounded-full p-1.5 transition-all duration-200 cursor-pointer ${
                isCapturing
                  ? 'bg-violet-100 scale-95 opacity-80 cursor-not-allowed'
                  : !hasCamera
                  ? 'bg-slate-100 opacity-50 cursor-not-allowed'
                  : isRetakeMode
                  ? 'bg-gradient-to-tr from-amber-200 via-orange-100 to-rose-200 hover:scale-105 active:scale-95 shadow-lg shadow-amber-500/20'
                  : 'bg-gradient-to-tr from-violet-200 via-fuchsia-100 to-pink-200 hover:scale-105 active:scale-95 shadow-lg shadow-violet-500/25'
              }`}
            >
              <div
                className={`w-full h-full rounded-full flex items-center justify-center border-[3px] transition-all ${
                  isCapturing
                    ? 'bg-rose-500 border-rose-300 text-white animate-pulse'
                    : isRetakeMode
                    ? 'bg-white border-amber-500 text-amber-600 group-hover:bg-amber-50'
                    : 'bg-white border-violet-600 text-violet-700 group-hover:bg-violet-50'
                }`}
              >
                {isCapturing ? (
                  <span className="text-xs font-black">
                    {isRetakeMode ? '1/1' : `${(activeSlot ?? 0) + 1}/6`}
                  </span>
                ) : (
                  <Camera className="w-7 h-7 stroke-[2.2] group-hover:scale-110 transition-transform" />
                )}
              </div>
            </button>

            <span className="text-sm font-black text-slate-800 mt-2.5">
              {isCapturing
                ? isRetakeMode
                  ? `Menjepret Pose #${(retakeSlotIndex ?? 0) + 1}...`
                  : `Mengambil Pose ${(activeSlot ?? 0) + 1} dari 6...`
                : isRetakeMode
                ? `Jepret Pose #${(retakeSlotIndex ?? 0) + 1}`
                : 'Mulai 6 Foto Otomatis'}
            </span>
            <span className="text-[11px] text-slate-400 font-medium mt-0.5">
              Jeda pengambilan foto {timerSeconds} detik antar pose
            </span>
          </div>

          {/* KOLOM KANAN: ORIENTASI LAYAR */}
          <div className="flex flex-col items-center sm:items-end gap-2">
            <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <FlipHorizontal className="w-3.5 h-3.5 text-violet-600" />
              Orientasi Layar
            </span>

            <button
              type="button"
              onClick={() => setIsMirrored(!isMirrored)}
              disabled={isCapturing}
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-extrabold transition cursor-pointer ${
                isMirrored
                  ? 'bg-violet-100/80 border-violet-200 text-violet-700 shadow-2xs'
                  : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>{isMirrored ? 'Cermin: ON' : 'Cermin: OFF'}</span>
            </button>

            <span className="text-[11px] text-slate-400 font-medium">
              Resolusi Cetak 4R (1200 × 1800 px)
            </span>
          </div>
        </div>

        {/* Bottom Bar Inside Control Dock */}
        <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <span
              className={`w-2 h-2 rounded-full ${
                hasCamera ? 'bg-violet-600' : 'bg-rose-500'
              }`}
            />
            <span className="text-[11px] font-medium text-slate-500">
              Perangkat:{' '}
              <strong className="text-slate-800">
                {hasCamera ? 'Tessera High-Res HD Cam (Default)' : 'Belum Terhubung'}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleManualRetryCamera}
              className="text-[11px] font-bold text-violet-600 hover:text-violet-800 ml-1 cursor-pointer underline underline-offset-2"
            >
              Segarkan
            </button>
          </div>

          {existingCount === 6 && !isRetakeMode && (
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200/80 text-[11px] font-bold transition cursor-pointer"
            >
              <span>Lihat kembali 6 foto sesi sebelumnya →</span>
            </button>
          )}
        </div>
      </div>

      {/* INSPIRASI GAYA POSE STUDIO (4 Kartu) */}
      {!isRetakeMode && (
        <div className="w-full mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {POSE_IDEAS.map((idea) => {
            const Icon = idea.icon;
            return (
              <div
                key={idea.title}
                className="bg-white/90 border border-violet-100/80 rounded-2xl p-3.5 flex items-center gap-3 shadow-sm hover:shadow-md transition"
              >
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${idea.badgeClass}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-800 truncate">{idea.title}</p>
                  <p className="text-[11px] text-slate-400 truncate">{idea.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* HIGHLIGHT FITUR BAWAH */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          Pencahayaan Studio Terkalibrasi
        </span>
        <span className="text-slate-300 hidden sm:inline">•</span>
        <span className="inline-flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5 text-violet-500" />
          Format Komposit 2×3 Grid (4R)
        </span>
        <span className="text-slate-300 hidden sm:inline">•</span>
        <span className="inline-flex items-center gap-1.5">
          <CloudUpload className="w-3.5 h-3.5 text-pink-500" />
          Arsip Otomatis ke Cloud Studio
        </span>
      </div>
    </div>
  );
}
