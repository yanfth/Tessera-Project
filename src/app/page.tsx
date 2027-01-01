// src/app/page.tsx
'use client';

import React, { useState, useCallback } from 'react';
import { Cloud } from 'lucide-react';
import { FRAME_TEMPLATES, FrameTemplate } from '@/config/frameConfig';
import { CapturedPhoto, PhotoboothStep, UploadedDriveFile } from '@/types/photobooth';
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
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [driveFolderLink, setDriveFolderLink] = useState<string | null>(null);
  const [uploadedFinalFrame, setUploadedFinalFrame] = useState<UploadedDriveFile | null>(null);
  const [isUploadingFinalFrame, setIsUploadingFinalFrame] = useState<boolean>(false);

  // Upload 6 Foto Mentah ke Backend Google Drive API
  const uploadRawPhotosToDrive = async (completedPhotos: (CapturedPhoto | null)[]) => {
    const validPhotos = completedPhotos.filter((p): p is CapturedPhoto => p !== null);
    if (validPhotos.length < 6) return;

    setUploadStatus('uploading');
    setUploadMessage('Mengunggah 6 foto mentah ke Google Drive...');
    setDriveFolderId(null);
    setDriveFolderLink(null);
    setUploadedFinalFrame(null);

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
      setUploadMessage('6 foto mentah (RAW) berhasil diarsipkan & siap di-scan via QR Code!');
      if (result.folderId) setDriveFolderId(result.folderId);
      if (result.folderLink) setDriveFolderLink(result.folderLink);
    } catch (error: unknown) {
      console.warn('Google Drive Upload Status:', error);
      setUploadStatus('error');
      setUploadMessage(
        error instanceof Error ? error.message : 'Terjadi kesalahan saat upload ke Google Drive.'
      );
    }
  };

  // Upload Hasil Frame 4R Final ke Folder Sesi Google Drive yang Sama
  const uploadFinalFrameToDrive = useCallback(
    async (frameBlob: Blob): Promise<UploadedDriveFile | null> => {
      setIsUploadingFinalFrame(true);
      try {
        const formData = new FormData();
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        formData.append('sessionName', `TesseraSession_${timestamp}`);
        if (driveFolderId) {
          formData.append('folderId', driveFolderId);
        }
        formData.append('finalFrame', frameBlob, `Tessera_Frame_${timestamp}.jpg`);

        const response = await fetch('/api/upload-drive', {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          if (result?.isPlaceholder) {
            setUploadStatus('idle');
            setUploadMessage(
              'Kredensial Google Drive di .env.local belum diisi atau masih template.'
            );
            return null;
          }
          throw new Error(result.error || 'Gagal mengunggah hasil frame ke Google Drive');
        }

        if (result.folderId) setDriveFolderId(result.folderId);
        if (result.folderLink) setDriveFolderLink(result.folderLink);
        if (result.finalFrameFile) {
          setUploadedFinalFrame(result.finalFrameFile);
          return result.finalFrameFile as UploadedDriveFile;
        }
        return null;
      } catch (error) {
        console.warn('Gagal mengunggah frame final ke Drive:', error);
        setUploadStatus('error');
        setUploadMessage(
          error instanceof Error
            ? error.message
            : 'Gagal mengunggah hasil frame ke Google Drive.'
        );
        return null;
      } finally {
        setIsUploadingFinalFrame(false);
      }
    },
    [driveFolderId]
  );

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
    setUploadedFinalFrame(null);
  };

  // 7. Handler Mulai Sesi Baru / Reset Total
  const handleStartNewSession = () => {
    setPhotos(Array(6).fill(null));
    setRetakeSlotIndex(null);
    setUploadStatus('idle');
    setUploadMessage('');
    setDriveFolderId(null);
    setDriveFolderLink(null);
    setUploadedFinalFrame(null);
    setStep('capture');
  };

  const completedCount = photos.filter((p) => p !== null).length;
  const has6Photos = completedCount === 6;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#f5f8fc] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-lg sm:text-xl font-black tracking-tight text-[#0b4bb3] uppercase">
              TESSERA STUDIO
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef4ff] text-[#0b4bb3] text-[11px] font-extrabold">
              <Cloud className="w-3.5 h-3.5" />
              <span>
                {uploadStatus === 'uploading' || isUploadingFinalFrame
                  ? 'Syncing...'
                  : uploadStatus === 'success'
                  ? 'Drive Synced'
                  : 'Cloud Ready'}
              </span>
            </span>

            <span className="text-[11px] font-black tracking-wider uppercase text-[#0b4bb3]">
              TESSERA EXPERIENCE
            </span>
          </div>
        </div>
      </header>

      {/* Horizontal Stepper Bar */}
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-6 pb-2">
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

      {/* Main Content Stage */}
      <main className="flex-1 flex flex-col items-center justify-center w-full px-4 sm:px-6 lg:px-8 py-6">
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
              setUploadedFinalFrame(null);
            }}
            customOverlayUrl={customOverlayUrl}
            onUploadCustomOverlay={handleCustomFrameUpload}
            frameDescription={frameDescription}
            onChangeFrameDescription={(val) => {
              setFrameDescription(val);
              setUploadedFinalFrame(null);
            }}
            uploadStatus={uploadStatus}
            uploadMessage={uploadMessage}
            driveFolderLink={driveFolderLink}
            uploadedFinalFrame={uploadedFinalFrame}
            isUploadingFinalFrame={isUploadingFinalFrame}
            onUploadFinalFrame={uploadFinalFrameToDrive}
            onBackToReview={() => setStep('review')}
            onStartNewSession={handleStartNewSession}
          />
        )}
      </main>

      {/* Studio Footer */}
      <footer className="w-full bg-white border-t border-slate-200/80 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-semibold text-slate-400">
          <span>TESSERA STUDIO © 2026</span>
          <span>6 foto. 1 cerita. Selamanya.</span>
        </div>
      </footer>
    </div>
  );
}
