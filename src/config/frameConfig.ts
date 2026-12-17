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
    id: 'lilac-dream',
    name: 'Lilac Dream',
    subtitle: 'Soft Lavender Glow',
    badge: 'Populer',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#f3eeff',
    accentColor: '#7c3aed',
    textColor: '#2e1065',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'strawberry-milk',
    name: 'Strawberry Milk',
    subtitle: 'Blush Candy Pink',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#fff0f6',
    accentColor: '#db2777',
    textColor: '#831843',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'cloud-cream',
    name: 'Cloud Cream',
    subtitle: 'Warm Ivory & Milk',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#fefce8',
    accentColor: '#d97706',
    textColor: '#451a03',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    subtitle: 'Fresh Pastel Sage',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#ecfdf5',
    accentColor: '#059669',
    textColor: '#064e3b',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'sky-soda',
    name: 'Sky Soda',
    subtitle: 'Airy Cerulean Mist',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#f0f9ff',
    accentColor: '#0284c7',
    textColor: '#0c4a6e',
    slots: SIX_SLOTS_LAYOUT,
  },
  {
    id: 'obsidian-dark',
    name: 'Obsidian Noir',
    subtitle: 'Classic Monochrome Dark',
    badge: 'Klasik',
    canvasWidth: 1200,
    canvasHeight: 1800,
    bgColor: '#0f172a',
    accentColor: '#38bdf8',
    textColor: '#f8fafc',
    slots: SIX_SLOTS_LAYOUT,
  },
];
