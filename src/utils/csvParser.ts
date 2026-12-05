import Papa from 'papaparse';
import { LeadRecord } from '../types/factory';
import {
  buildProxyLogoUrl,
  classifyWebsiteStatus,
  normalizeMoroccanPhone,
} from './colorExtractor';

function pickField(row: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const cand of candidates) {
    const found = entries.find(([k]) => k.trim().toLowerCase() === cand.toLowerCase());
    if (found && found[1] != null && String(found[1]).trim()) {
      return String(found[1]).trim();
    }
  }
  for (const cand of candidates) {
    const found = entries.find(([k]) => k.trim().toLowerCase().includes(cand.toLowerCase()));
    if (found && found[1] != null && String(found[1]).trim()) {
      return String(found[1]).trim();
    }
  }
  return '';
}

function isSafeHttpUrl(val: string): boolean {
  try {
    const u = new URL(val.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseCsvToLeads(csvText: string): LeadRecord[] {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const results: LeadRecord[] = [];
  parsed.data.forEach((row, index) => {
    const name = pickField(row, [
      'name',
      'title',
      'business_name',
      'company',
      'nom',
      'agence',
      'query_name',
    ]);
    if (!name) return;

    const phoneRaw = pickField(row, [
      'phone',
      'phone_number',
      'phonenumber',
      'telephone',
      'tel',
      'mobile',
      'whatsapp',
    ]);
    const websiteRaw = pickField(row, ['website', 'site', 'web', 'domain', 'external_url']);
    const address = pickField(row, ['full_address', 'address', 'adresse', 'street', 'location']);
    const city =
      pickField(row, ['city', 'ville', 'locality', 'municipality']) ||
      (address.toLowerCase().includes('rabat')
        ? 'Rabat'
        : address.toLowerCase().includes('marrakech')
          ? 'Marrakech'
          : address.toLowerCase().includes('tanger')
            ? 'Tanger'
            : address.toLowerCase().includes('agadir')
              ? 'Agadir'
              : address.toLowerCase().includes('fes') || address.toLowerCase().includes('fès')
                ? 'Fès'
                : 'Casablanca');

    const mapsCandidate = pickField(row, [
      'google_maps_url',
      'maps_url',
      'place_url',
      'gmaps_url',
      'link',
      'url',
    ]);
    const mapsUrl = isSafeHttpUrl(mapsCandidate)
      ? mapsCandidate
      : `https://www.google.com/maps/search/${encodeURIComponent(`${name} ${city}`)}`;

    const logoCandidate = pickField(row, [
      'logo',
      'logo_url',
      'featured_image',
      'profilepicurlhd',
      'profilepicurl',
      'profile_pic',
      'image_url',
      'photo',
      'thumbnail',
      'image',
    ]);
    const logoSourceUrl = isSafeHttpUrl(logoCandidate) ? logoCandidate : '';
    const websiteStatus = classifyWebsiteStatus(websiteRaw);
    const phone = normalizeMoroccanPhone(phoneRaw);

    results.push({
      id: `csv-${Date.now()}-${index}`,
      name,
      phoneRaw: phone.display,
      whatsappDigits: phone.digits,
      city,
      address: address || `${city}, Maroc`,
      mapsUrl,
      websiteRaw,
      websiteStatus,
      logoSourceUrl,
      logoPreviewUrl: logoSourceUrl ? buildProxyLogoUrl(logoSourceUrl) : '',
      logoMimeType: '',
      logoStatus: logoSourceUrl ? 'idle' : 'none',
      primaryColor: '#F59E0B',
      secondaryColor: '#D97706',
      themeMode: 'dark',
      selected: websiteStatus !== 'has-website',
    });
  });

  return results;
}

export function parseQuickBatchLines(text: string): LeadRecord[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const leads: LeadRecord[] = [];
  lines.forEach((line, index) => {
    const parts = line.split(/[|,;]\s*/).map((p) => p.trim());
    const name = parts[0];
    if (!name) return;

    const phonePart = parts[1] || '';
    const cityPart = parts[2] || 'Casablanca';
    const fourthPart = parts[3] || '';
    const logoSourceUrl = isSafeHttpUrl(fourthPart) ? fourthPart : '';
    const phone = normalizeMoroccanPhone(phonePart);

    leads.push({
      id: `batch-${Date.now()}-${index}`,
      name,
      phoneRaw: phone.display,
      whatsappDigits: phone.digits,
      city: cityPart,
      address: `${cityPart}, Maroc`,
      mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent(`${name} ${cityPart}`)}`,
      websiteRaw: '',
      websiteStatus: 'no-website',
      logoSourceUrl,
      logoPreviewUrl: logoSourceUrl ? buildProxyLogoUrl(logoSourceUrl) : '',
      logoMimeType: '',
      logoStatus: logoSourceUrl ? 'idle' : 'none',
      primaryColor: '#F59E0B',
      secondaryColor: '#D97706',
      themeMode: 'dark',
      selected: true,
    });
  });

  return leads;
}
