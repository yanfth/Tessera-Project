// src/types/photobooth.ts

export interface CapturedPhoto {
  blob: Blob;
  dataUrl: string;
}

export interface UploadedDriveFile {
  id: string;
  name: string;
  webViewLink: string;
  webContentLink?: string;
}

export type PhotoboothStep = 'capture' | 'review' | 'frame';
