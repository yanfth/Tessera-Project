// src/app/page.tsx
'use client';

import React, { useState } from 'react';
import { Camera, Cloud, Heart, Sparkles } from 'lucide-react';
import { FRAME_TEMPLATES, FrameTemplate } from '@/config/frameConfig';
import { CapturedPhoto, PhotoboothStep } from '@/types/photobooth';
import StepProgressBar from '@/components/StepProgressBar';
import CameraCaptureStep from '@/components/CameraCaptureStep';
import PhotoReviewStep from '@/components/PhotoReviewStep';
import FrameSelectionStep from '@/components/FrameSelectionStep';

export default function HexaCanvasBooth() {
  // Master Flow Step
  const [step, setStep] = useState<PhotoboothStep>('capture');
  const [retakeSlotIndex, setRetakeSlotIndex] = useState<number | null>(null);

  // Master Photos State (6 Slots)
  const [photos, setPhotos] = useState<(CapturedPhoto | null)[]>(Array(6).fill(null));

  // Frame Customization States
  const [selectedTemplate, setSelectedTemplate] = useState<FrameTemplate>(FRAME_TEMPLATES[0]);
  const [customOverlayUrl, setCustomOverlayUrl] = useState<string | null>(null);
  const [frameDescription, setFrameDescription] = useState<string>('SIX-TILE ARCHIVE SYSTEM');

  // Cloud Upload States (Google Drive)
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState<string>('');
  const [driveFolderLink, setDriveFolderLink] = useState<string | null>(null);

  // Upload 6 Foto Mentah ke Backend Google Drive API
  const uploadRawPhotosToDrive = async (completedPhotos: (CapturedPhoto | null)[]) => {
    const validPhotos = completedPhotos.filter((p): p is CapturedPhoto => p !== null);
    if (validPhotos.length < 6) return;

    setUploadStatus('uploading');
    setUploadMessage('Mengunggah 6 foto mentah ke Google Drive...');
    setDriveFolderLink(null);

    try {
      const formData = new FormData();
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      formData.append('sessionName', `TesseraSession_${timestamp}`);
      validPhotos.forEach((photo, index) => {
        formData.append('photos', photo.blob, `raw_slot_${index + 1}.jpg`);
      });

      const response = await fetch('/api/upload-drive', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        if (result?.isPlaceholder) {
          setUploadStatus('idle');
          setUploadMessage(
            '6 foto mentah siap disimpan (Kredensial Google Drive di .env.local masih mode template).'
          );
          return;
        }
        throw new Error(result.error || 'Gagal mengunggah ke Google Drive');
      }

      setUploadStatus('success');
      setUploadMessage('6 foto mentah (RAW) resolusi penuh berhasil diarsipkan ke Google Drive!');
      if (result.folderLink) {
        setDriveFolderLink(result.folderLink);
      }
    } catch (error: unknown) {
      console.warn('Google Drive Upload Status:', error);
      setUploadStatus('error');
      setUploadMessage(
        error instanceof Error ? error.message : 'Terjadi kesalahan saat upload ke Google Drive.'
      );
    }
  };

  // 1. Handler Setelah Selesai Sesi 6 Foto Kamera -> Pindah ke Halaman Review
  const handleCaptureComplete = (capturedPhotos: CapturedPhoto[]) => {
    setPhotos(capturedPhotos);
    setRetakeSlotIndex(null);
    setStep('review');

    uploadRawPhotosToDrive(capturedPhotos);
  };

  // 2. Handler Saat User Mengklik "Foto Ulang" pada Slot Tertentu di Halaman Review
  const handleTriggerRetakeSingleSlot = (slotIndex: number) => {
    setRetakeSlotIndex(slotIndex);
    setStep('capture');
  };

  // 3. Handler Setelah 1 Foto Pengganti Selesai Dijepret di Kamera
  const handleSingleCaptureComplete = (slotIndex: number, newPhoto: CapturedPhoto) => {
    const updated = photos.map((p, idx) => (idx === slotIndex ? newPhoto : p));
    setPhotos(updated);
    setRetakeSlotIndex(null);
    setStep('review');

    if (updated.every((p) => p !== null)) {
      uploadRawPhotosToDrive(updated);
    }
  };

  // 4. Handler Batal Foto Ulang (Kembali ke Review)
  const handleCancelRetake = () => {
    setRetakeSlotIndex(null);
    setStep('review');
  };

  // 5. Handler Replace Foto Dari File Lokal (Tanpa Foto Ulang)
  const handleReplacePhoto = (slotIndex: number, newPhoto: CapturedPhoto) => {
    const updated = photos.map((p, idx) => (idx === slotIndex ? newPhoto : p));
    setPhotos(updated);

    if (updated.every((p) => p !== null)) {
      uploadRawPhotosToDrive(updated);
    }
  };

  // 6. Handler Upload Custom Frame PNG Transparan
  const handleCustomFrameUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomOverlayUrl(url);
  };

  // 7. Handler Mulai Sesi Baru / Reset Total
  const handleStartNewSession = () => {
    setPhotos(Array(6).fill(null));
    setRetakeSlotIndex(null);
    setUploadStatus('idle');
    setUploadMessage('');
    setDriveFolderLink(null);
    setStep('capture');
  };

  const completedCount = photos.filter((p) => p !== null).length;
  const has6Photos = completedCount === 6;

  return (
    <div className="relative min-h-screen flex flex-col justify-between text-slate-900 overflow-x-hidden">
      {/* Ambient Pastel Background Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-violet-200/45 blur-3xl" />
        <div className="absolute top-1/4 -right-32 w-[420px] h-[420px] rounded-full bg-pink-200/40 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-[520px] h-[520px] rounded-full bg-fuchsia-100/50 blur-3xl" />
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-white/85 backdrop-blur-xl border-b border-violet-100/90 shadow-[0_4px_25px_rgba(109,40,217,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-pink-500 flex items-center justify-center text-white shadow-md shadow-violet-500/25">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 leading-none">
                Tessera Studio
              </h1>
              <p className="text-[10px] font-extrabold tracking-widest uppercase text-fuchsia-600 mt-1">
                Photobooth Web System
              </p>
            </div>
          </div>

          {/* Center Step Progress Bar (Desktop & Tablet) */}
          <div className="hidden lg:block">
            <StepProgressBar
              currentStep={step}
              onStepClick={(targetStep) => {
                setRetakeSlotIndex(null);
                setStep(targetStep);
              }}
              canNavigateToReview={has6Photos}
              canNavigateToFrame={has6Photos}
            />
          </div>

          {/* Right Status Badges */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-extrabold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {step === 'capture' && retakeSlotIndex !== null
                  ? `RETAKE #${retakeSlotIndex + 1}`
                  : 'CAMERA LIVE'}
              </span>
            </div>

            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-600">
              <Cloud className="w-3.5 h-3.5 text-violet-600" />
              <span>Sync On</span>
            </div>

            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Mobile/Tablet Step Progress Bar */}
        <div className="lg:hidden py-2.5 px-4 border-t border-violet-100/60 bg-white/60 flex justify-center">
          <StepProgressBar
            currentStep={step}
            onStepClick={(targetStep) => {
              setRetakeSlotIndex(null);
              setStep(targetStep);
            }}
            canNavigateToReview={has6Photos}
            canNavigateToFrame={has6Photos}
          />
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 flex flex-col items-center justify-center w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {step === 'capture' && (
          <CameraCaptureStep
            onCaptureComplete={handleCaptureComplete}
            existingPhotos={photos}
            retakeSlotIndex={retakeSlotIndex}
            onSingleCaptureComplete={handleSingleCaptureComplete}
            onCancelRetake={handleCancelRetake}
          />
        )}

        {step === 'review' && (
          <PhotoReviewStep
            photos={photos}
            onReplacePhoto={handleReplacePhoto}
            onRetakeSingleSlot={handleTriggerRetakeSingleSlot}
            onContinueToFrame={() => setStep('frame')}
            onRetakeAll={() => {
              setRetakeSlotIndex(null);
              setStep('capture');
            }}
          />
        )}

        {step === 'frame' && (
          <FrameSelectionStep
            photos={photos}
            selectedTemplate={selectedTemplate}
            onSelectTemplate={(tpl) => {
              setCustomOverlayUrl(null);
              setSelectedTemplate(tpl);
            }}
            customOverlayUrl={customOverlayUrl}
            onUploadCustomOverlay={handleCustomFrameUpload}
            frameDescription={frameDescription}
            onChangeFrameDescription={setFrameDescription}
            uploadStatus={uploadStatus}
            uploadMessage={uploadMessage}
            driveFolderLink={driveFolderLink}
            onBackToReview={() => setStep('review')}
            onStartNewSession={handleStartNewSession}
          />
        )}
      </main>

      {/* Studio Footer */}
      <footer className="w-full bg-white/80 backdrop-blur-md border-t border-violet-100/80 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-black text-violet-700">TesseraStudio</span>
            <span className="text-slate-300">|</span>
            <span>© 2026 Official Tessera Archive System. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-3 font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-pink-500" />
              <span>Six-Tile Studio Experience</span>
            </span>
            <span className="text-slate-300">•</span>
            <span>High-Speed 4R Print Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
