// src/config/frameConfig.ts

export interface SlotPosition {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameTemplate {
  id: string;
  name: string;
  subtitle: string;
  badge?: string;
  canvasWidth: number;
  canvasHeight: number;
  bgColor: string;
  accentColor: string;
  textColor: string;
  overlayPngUrl?: string; // Isi dengan path '/frames/template-1.png' jika punya desain PNG transparan
  slots: SlotPosition[];
}

// Koordinat baku 6 slot (Grid 2 Kolom x 3 Baris)
export const SIX_SLOTS_LAYOUT: SlotPosition[] = [
  { id: 1, x: 60,  y: 120, width: 510, height: 380 }, // Baris 1 - Kiri
  { id: 2, x: 630, y: 120, width: 510, height: 380 }, // Baris 1 - Kanan
  { id: 3, x: 60,  y: 540, width: 510, height: 380 }, // Baris 2 - Kiri
  { id: 4, x: 630, y: 540, width: 510, height: 380 }, // Baris 2 - Kanan
  { id: 5, x: 60,  y: 960, width: 510, height: 380 }, // Baris 3 - Kiri
  { id: 6, x: 630, y: 960, width: 510, height: 380 }, // Baris 3 - Kanan
];

export const FRAME_TEMPLATES: FrameTemplate[] = [
  {
    id: 'classic',
    name: 'Classic',
    subtitle: 'Bersih & timeless',
    badge: 'Populer',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#ffffff',
    accentColor: '#0b4bb3',
    textColor: '#0b4bb3',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'retro',
    name: 'Retro',
    subtitle: 'Hangat & berkarakter',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#fef3c7',
    accentColor: '#0b4bb3',
    textColor: '#78350f',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'playful',
    name: 'Playful',
    subtitle: 'Biru, kuning, berani',
    badge: 'Favorit',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#ffd400',
    accentColor: '#0b4bb3',
    textColor: '#0b4bb3',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    subtitle: 'Sederhana & elegan',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#eef4ff',
    accentColor: '#1e3a8a',
    textColor: '#0f172a',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'lilac-dream',
    name: 'Lilac',
    subtitle: 'Soft lavender studio',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#f3eeff',
    accentColor: '#6d28d9',
    textColor: '#2e1065',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'obsidian-dark',
    name: 'Noir',
    subtitle: 'Monokrom gelap elegan',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#0f172a',
    accentColor: '#ffd400',
    textColor: '#f8fafc',
    slots: SIX_SLOTS_LAYOUT,
  },
];
