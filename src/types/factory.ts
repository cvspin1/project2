export type NicheType = 'car-rental' | 'dental';

export type WebsiteStatus = 'no-website' | 'social-only' | 'has-website';

export type ThemeMode = 'dark' | 'light';

export type TemplateStyle =
  | 'editorial-dark'
  | 'daylight-clean'
  | 'luxury-serif'
  | 'athletic-bold';

export interface FleetVehicle {
  id: string;
  name: string;
  category: 'Citadine' | 'SUV' | 'Berline';
  transmission: 'Manuelle' | 'Automatique';
  fuel: 'Diesel' | 'Essence';
  seats: number;
  pricePerDay: number;
  imagePath: string;
  zipAssetName: string;
  enabled: boolean;
}

export interface DentalService {
  id: string;
  name: string;
  category: 'Prévention' | 'Esthétique' | 'Chirurgie & Ortho';
  duration: string;
  priceFrom: number;
  summary: string;
  imagePath: string;
  zipAssetName: string;
  enabled: boolean;
}

export interface LeadRecord {
  id: string;
  name: string;
  phoneRaw: string;
  whatsappDigits: string;
  city: string;
  address: string;
  mapsUrl: string;
  websiteRaw: string;
  websiteStatus: WebsiteStatus;
  igHandle?: string;
  igUrl?: string;
  logoSourceUrl: string;
  logoPreviewUrl: string;
  logoMimeType: string;
  logoStatus: 'idle' | 'loading' | 'ready' | 'error' | 'none';
  primaryColor: string;
  secondaryColor: string;
  themeMode: ThemeMode;
  templateStyle?: TemplateStyle;
  selected: boolean;
  notes?: string;
}
