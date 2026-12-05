import { LeadRecord, TemplateStyle, ThemeMode } from '../types/factory';
import { normalizeMoroccanPhone, slugifyBrand } from '../utils/colorExtractor';

interface RawDentalSeed {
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

const DENTAL_PALETTES: Array<{
  primary: string;
  secondary: string;
  themeMode: ThemeMode;
  templateStyle: TemplateStyle;
}> = [
  { primary: '#0D9488', secondary: '#134E4A', themeMode: 'light', templateStyle: 'daylight-clean' },
  { primary: '#0284C7', secondary: '#0C4A6E', themeMode: 'light', templateStyle: 'luxury-serif' },
  { primary: '#0F766E', secondary: '#064E3B', themeMode: 'dark', templateStyle: 'editorial-dark' },
  { primary: '#1D4ED8', secondary: '#1E3A8A', themeMode: 'light', templateStyle: 'daylight-clean' },
  { primary: '#B45309', secondary: '#451A03', themeMode: 'light', templateStyle: 'luxury-serif' },
  { primary: '#0891B2', secondary: '#164E63', themeMode: 'dark', templateStyle: 'editorial-dark' },
  { primary: '#059669', secondary: '#065F46', themeMode: 'light', templateStyle: 'daylight-clean' },
  { primary: '#4F46E5', secondary: '#312E81', themeMode: 'light', templateStyle: 'luxury-serif' },
];

const RAW_DENTAL_36: RawDentalSeed[] = [
  { name: 'Centre Dentaire Elfaid', phone: '+212 6 60 67 68 44', city: 'Casablanca' },
  { name: 'Cabinet Chahid Amina', phone: '+212 6 63 80 60 88', city: 'Casablanca' },
  { name: 'Benjelloun Abdelilah', phone: '+212 6 33 34 45 53', city: 'Casablanca' },
  { name: 'Centre Dr Mouhibi', phone: '+212 7 02 96 79 59', city: 'Casablanca' },
  {
    name: 'Centre Dentaire Hay Hassani',
    phone: '+212 6 64 91 30 01',
    city: 'Casablanca',
    address: 'Hay Hassani, Casablanca',
  },
  { name: 'Dr Chiker Houda', phone: '+212 6 69 08 09 04', city: 'Casablanca' },
  { name: 'Dr Berrada Mouhsine', phone: '+212 6 72 40 04 05', city: 'Casablanca' },
  {
    name: 'Dr Safae Toulout',
    phone: '+212 6 87 08 76 31',
    city: 'Mohammedia',
    address: 'Mohammedia, Maroc',
  },
  { name: 'Dr Hakim Saloua', phone: '+212 6 60 92 33 88', city: 'Casablanca' },
  { name: 'Centre Dentaire Les Iris', phone: '+212 7 71 82 63 28', city: 'Casablanca' },
  {
    name: 'Clinique Californie Dr Lemseffer',
    phone: '+212 6 52 52 51 14',
    city: 'Casablanca',
    address: 'Quartier Californie, Casablanca',
    primary: '#B45309',
    secondary: '#1E293B',
    themeMode: 'light',
    templateStyle: 'luxury-serif',
  },
  {
    name: 'Centre Victoria',
    phone: '+212 7 66 77 77 85',
    city: 'Bouskoura',
    address: 'Victoria / Ville Verte, Bouskoura',
  },
  { name: 'Centre Dentaire Rais', phone: '+212 6 32 74 55 01', city: 'Casablanca' },
  { name: 'Centre Dentaire Leghtas', phone: '+212 6 80 40 40 60', city: 'Casablanca' },
  { name: 'Docteur Abdellatif Amor', phone: '+212 6 32 52 54 44', city: 'Casablanca' },
  { name: 'Centre Dentaire Alami', phone: '+212 7 70 73 37 61', city: 'Casablanca' },
  { name: 'Centre Dentaire Laghlaly', phone: '+212 7 20 40 25 25', city: 'Casablanca' },
  {
    name: 'Cabinet Dr Azim Sara',
    phone: '+212 6 64 64 24 68',
    city: 'Bouskoura',
    address: 'Bouskoura, Maroc',
  },
  { name: 'Centre Dentaire Sekkat', phone: '+212 6 69 20 30 15', city: 'Casablanca' },
  {
    name: 'Dr Akallal Meryem',
    phone: '+212 6 15 68 23 24',
    city: 'Casablanca',
    igHandle: '@dr.akallalmeryem',
    igUrl: 'https://www.instagram.com/dr.akallalmeryem/',
    primary: '#0D9488',
    secondary: '#115E59',
    themeMode: 'light',
    templateStyle: 'luxury-serif',
  },
  {
    name: 'Dr Chraibi Abdelmalek',
    phone: '+212 6 65 81 60 19',
    city: 'Casablanca',
    igHandle: '@dentiste.casablanca',
    igUrl: 'https://www.instagram.com/dentiste.casablanca/',
    primary: '#0284C7',
    secondary: '#0F172A',
    themeMode: 'light',
    templateStyle: 'daylight-clean',
  },
  {
    name: 'Gauthier Smile Care',
    phone: '+212 6 94 43 71 95',
    city: 'Casablanca',
    address: 'Quartier Gauthier, Casablanca',
    igHandle: '@gauthier.smile.care',
    igUrl: 'https://www.instagram.com/gauthier.smile.care/',
    primary: '#0F766E',
    secondary: '#0F172A',
    themeMode: 'dark',
    templateStyle: 'luxury-serif',
  },
  {
    name: 'Centre Dentaire MORTADA',
    phone: '+212 6 61 44 06 23',
    city: 'Casablanca',
    address: 'Oulfa, Casablanca',
    igHandle: '@centre_dentaire_mortada',
    igUrl: 'https://www.instagram.com/centre_dentaire_mortada/',
    primary: '#1D4ED8',
    secondary: '#0F172A',
    themeMode: 'light',
    templateStyle: 'daylight-clean',
  },
  { name: 'ArtSmile', phone: '+212 6 88 12 16 59', city: 'Casablanca' },
  { name: 'Dr Chibraoui', phone: '+212 7 64 37 78 35', city: 'Casablanca' },
  { name: 'Dr Boukhris Sara', phone: '+212 6 33 91 83 91', city: 'Casablanca' },
  {
    name: 'Smilera Mohammedia',
    phone: '+212 6 60 60 25 13',
    city: 'Mohammedia',
    address: 'Mohammedia, Maroc',
  },
  {
    name: 'House of Smiles',
    phone: '+212 6 63 33 19 97',
    city: 'Casablanca',
    primary: '#B45309',
    secondary: '#0F172A',
    themeMode: 'dark',
    templateStyle: 'luxury-serif',
  },
  { name: 'Clinique dentaire Ramadan Nadia', phone: '+212 6 89 86 15 20', city: 'Casablanca' },
  {
    name: 'Basma Orthodontiste (Dr Aoutnil)',
    phone: '+212 6 00 64 23 42',
    city: 'Casablanca',
    notes: 'Spécialité Orthodontie — mettre en avant aligneurs & ODF',
  },
  {
    name: 'Oulfa Dental Clinic (Dr Soukaina)',
    phone: '+212 6 06 35 03 51',
    city: 'Casablanca',
    address: 'Oulfa, Casablanca',
  },
  {
    name: 'Geneva Dental Center Oulfa',
    phone: '+212 6 27 57 58 67',
    city: 'Casablanca',
    address: 'Oulfa, Casablanca',
  },
  {
    name: 'Centre Dentaire Al Adarissa',
    phone: '+212 6 82 76 04 00',
    city: 'Casablanca',
    address: 'Sidi Moumen, Casablanca',
  },
  {
    name: 'Riad El Bernoussi Dental Center',
    phone: '+212 6 84 84 33 34',
    city: 'Casablanca',
    address: 'Sidi Bernoussi, Casablanca',
  },
  {
    name: 'Dentiste de garde Casablanca',
    phone: '+212 6 06 91 91 95',
    city: 'Casablanca',
    address: 'Casablanca — Urgences & Garde',
    notes: 'Urgences dentaires — prise de RDV rapide mise en avant',
    primary: '#0284C7',
    secondary: '#0F172A',
    themeMode: 'dark',
    templateStyle: 'editorial-dark',
  },
  {
    name: 'Dr Maaraf Salma',
    phone: '+212 6 81 18 15 38',
    city: 'Casablanca',
    notes: 'Actuellement Linktree seul — site complet recommandé',
  },
];

function createDentalCrestDataUrl(name: string, primary: string, secondary: string): string {
  const words = name
    .replace(/\b(Dr|Docteur|Centre|Cabinet|Clinique|Dentaire|Dental|Center|Care)\b/gi, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const fallbackWords = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const list = words.length > 0 ? words : fallbackWords;
  const initials =
    list.length >= 2
      ? (list[0][0] + list[1][0]).toUpperCase()
      : (list[0]?.slice(0, 2) || 'DC').toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="28" fill="${secondary}"/>
    <rect x="10" y="10" width="140" height="140" rx="22" fill="none" stroke="${primary}" stroke-width="5"/>
    <text x="80" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="48" fill="${primary}">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DENTAL_BATCH_36: LeadRecord[] = RAW_DENTAL_36.map((item, idx) => {
  const preset = DENTAL_PALETTES[idx % DENTAL_PALETTES.length];
  const primaryColor = item.primary || preset.primary;
  const secondaryColor = item.secondary || preset.secondary;
  const themeMode = item.themeMode || preset.themeMode;
  const templateStyle = item.templateStyle || preset.templateStyle;
  const norm = normalizeMoroccanPhone(item.phone);

  return {
    id: `dental-${idx + 1}-${slugifyBrand(item.name)}`,
    name: item.name,
    phoneRaw: norm.display,
    whatsappDigits: norm.digits,
    city: item.city,
    address: item.address || `${item.city}, Maroc`,
    mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent(`${item.name} dentiste ${item.city}`)}`,
    websiteRaw: item.igUrl || '',
    websiteStatus: item.igUrl ? 'social-only' : 'no-website',
    igHandle: item.igHandle,
    igUrl: item.igUrl,
    logoSourceUrl: '',
    logoPreviewUrl: createDentalCrestDataUrl(item.name, primaryColor, secondaryColor),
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
