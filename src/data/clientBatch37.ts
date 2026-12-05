import { LeadRecord, TemplateStyle, ThemeMode } from '../types/factory';
import { normalizeMoroccanPhone, slugifyBrand } from '../utils/colorExtractor';

interface RawAgencySeed {
  name: string;
  phone: string;
  city: string;
  address?: string;
  igHandle?: string;
  igUrl?: string;
  primary?: string;
  secondary?: string;
  themeMode?: ThemeMode;
  templateStyle?: TemplateStyle;
  notes?: string;
}

const PALETTE_PRESETS: Array<{
  primary: string;
  secondary: string;
  themeMode: ThemeMode;
  templateStyle: TemplateStyle;
}> = [
  { primary: '#F59E0B', secondary: '#0F172A', themeMode: 'dark', templateStyle: 'editorial-dark' },
  { primary: '#0284C7', secondary: '#0C4A6E', themeMode: 'light', templateStyle: 'daylight-clean' },
  { primary: '#10B981', secondary: '#064E3B', themeMode: 'dark', templateStyle: 'athletic-bold' },
  { primary: '#C2410C', secondary: '#7C2D12', themeMode: 'light', templateStyle: 'luxury-serif' },
  { primary: '#E11D48', secondary: '#881337', themeMode: 'dark', templateStyle: 'athletic-bold' },
  { primary: '#2563EB', secondary: '#1E3A8A', themeMode: 'light', templateStyle: 'daylight-clean' },
  { primary: '#D97706', secondary: '#451A03', themeMode: 'dark', templateStyle: 'luxury-serif' },
  { primary: '#06B6D4', secondary: '#164E63', themeMode: 'dark', templateStyle: 'editorial-dark' },
  { primary: '#7C3AED', secondary: '#4C1D95', themeMode: 'light', templateStyle: 'daylight-clean' },
  { primary: '#EA580C', secondary: '#18181B', themeMode: 'dark', templateStyle: 'athletic-bold' },
  { primary: '#0D9488', secondary: '#134E4A', themeMode: 'light', templateStyle: 'luxury-serif' },
  { primary: '#CA8A04', secondary: '#111827', themeMode: 'dark', templateStyle: 'editorial-dark' },
];

const RAW_AGENCIES_37: RawAgencySeed[] = [
  {
    name: 'Jazz Car',
    phone: '+212 6 73 08 17 09',
    city: 'Casablanca',
    address: '605 Rue Goulmima, Quartier Racine, Casablanca 20250',
    primary: '#F59E0B',
    secondary: '#111827',
    themeMode: 'dark',
    templateStyle: 'luxury-serif',
  },
  { name: 'BenafCars', phone: '+212 6 61 56 15 09', city: 'Casablanca' },
  { name: 'Calidad Car', phone: '+212 6 61 64 77 42', city: 'Casablanca' },
  { name: 'Sisko Car', phone: '+212 6 26 70 32 75', city: 'Casablanca' },
  { name: 'Loubicar', phone: '+212 6 11 91 10 56', city: 'Casablanca' },
  { name: 'Chaabi Auto', phone: '+212 6 62 37 08 10', city: 'Casablanca' },
  {
    name: 'Carablanca Traveling',
    phone: '+212 6 77 77 22 51',
    city: 'Casablanca',
    igHandle: '@carablanca.traveling',
    igUrl: 'https://www.instagram.com/carablanca.traveling/',
    primary: '#0EA5E9',
    secondary: '#0F172A',
    themeMode: 'light',
    templateStyle: 'daylight-clean',
  },
  {
    name: 'Camilian Car',
    phone: '+212 5 22 40 93 53',
    city: 'Casablanca',
    notes: 'Téléphone fixe (05 22) — vérifier mobile WhatsApp',
  },
  { name: 'Mouni Rent Car', phone: '+212 6 61 54 72 32', city: 'Casablanca' },
  { name: 'Chakir Car', phone: '+212 6 62 01 71 17', city: 'Casablanca' },
  { name: 'Soft Drive Car', phone: '+212 6 60 99 61 80', city: 'Casablanca' },
  { name: 'Issal Car', phone: '+212 6 61 99 00 79', city: 'Casablanca' },
  { name: 'Location Hills Car', phone: '+212 6 60 73 41 49', city: 'Casablanca' },
  { name: 'Souini Cars', phone: '+212 6 61 44 51 21', city: 'Casablanca' },
  {
    name: 'Advice Cars',
    phone: '+212 6 61 69 66 02',
    city: 'Casablanca',
    address: 'Aïn Sebaâ, Casablanca',
    igHandle: '@advicecars1',
    igUrl: 'https://www.instagram.com/advicecars1/',
    primary: '#F59E0B',
    secondary: '#09090B',
    themeMode: 'dark',
    templateStyle: 'athletic-bold',
  },
  {
    name: 'D Car',
    phone: '',
    city: 'Casablanca',
    notes: 'Numéro manquant (bla nmra) — à compléter',
  },
  { name: 'Y-one Rent Car', phone: '+212 6 62 68 39 29', city: 'Casablanca' },
  { name: 'Carosselle Car', phone: '+212 6 62 70 52 92', city: 'Casablanca' },
  { name: 'Avenir Kamil', phone: '+212 6 63 65 50 67', city: 'Casablanca' },
  {
    name: 'Tarmil Car',
    phone: '',
    city: 'Casablanca',
    notes: 'Numéro manquant (bla nmra) — à compléter',
  },
  { name: 'Hidaly Car', phone: '+212 6 68 57 48 48', city: 'Casablanca' },
  { name: 'JessyCar', phone: '+212 6 61 64 27 30', city: 'Casablanca' },
  { name: 'Gouzi Car', phone: '+212 6 15 06 31 05', city: 'Casablanca' },
  { name: 'Benmou Eco Car', phone: '+212 6 64 61 04 89', city: 'Casablanca' },
  { name: 'RLC Rent a Car', phone: '+212 6 60 57 55 59', city: 'Casablanca' },
  { name: 'Idk Car (MTcar)', phone: '+212 6 61 13 05 78', city: 'Casablanca' },
  { name: 'Maître Car', phone: '+212 6 15 10 01 61', city: 'Casablanca' },
  { name: 'Fouzi Automobile', phone: '+212 6 65 02 38 57', city: 'Casablanca' },

  // Mohammedia (3)
  { name: 'Get In Drive', phone: '+212 6 50 23 54 59', city: 'Mohammedia' },
  { name: 'Atini Car', phone: '+212 6 35 31 56 17', city: 'Mohammedia' },
  {
    name: 'Amiri Lux Cars',
    phone: '+212 6 06 12 67 45',
    city: 'Mohammedia',
    primary: '#D4AF37',
    secondary: '#111111',
    themeMode: 'dark',
    templateStyle: 'luxury-serif',
  },

  // Rabat (2)
  { name: 'Positif Car', phone: '+212 6 10 61 46 86', city: 'Rabat' },
  { name: 'HBS Car', phone: '+212 6 61 45 44 61', city: 'Rabat' },

  // Fès (2)
  { name: 'BMD Car', phone: '+212 6 63 18 11 91', city: 'Fès' },
  { name: 'Elkouhencar', phone: '+212 6 61 70 38 28', city: 'Fès' },

  // Kénitra (2)
  { name: 'Sbiyaa Car', phone: '+212 6 45 21 31 91', city: 'Kénitra' },
  {
    name: 'Rent Elmrdi Luxury Cars',
    phone: '+212 6 67 22 67 21',
    city: 'Kénitra',
    primary: '#CA8A04',
    secondary: '#09090B',
    themeMode: 'dark',
    templateStyle: 'luxury-serif',
  },
];

function createMonogramDataUrl(name: string, primary: string, secondary: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : (words[0]?.slice(0, 2) || 'RC').toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="28" fill="${secondary}"/>
    <rect x="10" y="10" width="140" height="140" rx="22" fill="none" stroke="${primary}" stroke-width="5"/>
    <text x="80" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="48" fill="${primary}">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const CLIENT_BATCH_37: LeadRecord[] = RAW_AGENCIES_37.map((item, idx) => {
  const preset = PALETTE_PRESETS[idx % PALETTE_PRESETS.length];
  const primaryColor = item.primary || preset.primary;
  const secondaryColor = item.secondary || preset.secondary;
  const themeMode = item.themeMode || preset.themeMode;
  const templateStyle = item.templateStyle || preset.templateStyle;
  const hasPhone = Boolean(item.phone.trim());
  const norm = hasPhone
    ? normalizeMoroccanPhone(item.phone)
    : { digits: '212600000000', display: 'À compléter' };

  return {
    id: `agency-${idx + 1}-${slugifyBrand(item.name)}`,
    name: item.name,
    phoneRaw: norm.display,
    whatsappDigits: norm.digits,
    city: item.city,
    address: item.address || `${item.city}, Maroc`,
    mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent(`${item.name} location de voiture ${item.city}`)}`,
    websiteRaw: item.igUrl || '',
    websiteStatus: item.igUrl ? 'social-only' : 'no-website',
    igHandle: item.igHandle,
    igUrl: item.igUrl,
    logoSourceUrl: '',
    logoPreviewUrl: createMonogramDataUrl(item.name, primaryColor, secondaryColor),
    logoMimeType: 'image/svg+xml',
    logoStatus: 'ready',
    primaryColor,
    secondaryColor,
    themeMode,
    templateStyle,
    selected: true,
    notes: item.notes,
  };
});
