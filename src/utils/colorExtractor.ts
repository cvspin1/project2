import { ThemeMode, WebsiteStatus } from '../types/factory';

export function slugifyBrand(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'agence-location';
}

export function normalizeMoroccanPhone(raw: string): {
  digits: string;
  display: string;
} {
  const cleaned = raw.replace(/[^\d+]/g, '');
  let digits = cleaned.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 10) {
    digits = '212' + digits.slice(1);
  } else if (!digits.startsWith('212') && digits.length === 9) {
    digits = '212' + digits;
  }

  if (digits.length >= 12 && digits.startsWith('212')) {
    const rest = digits.slice(3);
    const formatted = `+212 ${rest.slice(0, 1)} ${rest.slice(1, 3)} ${rest.slice(3, 5)} ${rest.slice(5, 7)} ${rest.slice(7, 9)}`.trim();
    return { digits, display: formatted };
  }
  return {
    digits: digits || '212600000000',
    display: raw.trim() || '+212 6 00 00 00 00',
  };
}

export function classifyWebsiteStatus(website: string): WebsiteStatus {
  const clean = website.trim().toLowerCase();
  if (!clean) return 'no-website';
  const socialHosts = [
    'instagram.com',
    'facebook.com',
    'fb.com',
    'm.facebook.com',
    'linktr.ee',
    'wa.me',
    'whatsapp.com',
    'tiktok.com',
    'youtube.com',
    'localo.site',
  ];
  if (socialHosts.some((host) => clean.includes(host))) {
    return 'social-only';
  }
  return 'has-website';
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getAccessibleTextOn(hex: string): '#0B0D12' | '#FFFFFF' {
  const { r, g, b } = hexToRgb(hex);
  const lum = getLuminance(r, g, b);
  return lum > 0.36 ? '#0B0D12' : '#FFFFFF';
}

function getSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const d = max - min;
  if (d === 0) return 0;
  const l = (max + min) / 2;
  return d / (1 - Math.abs(2 * l - 1));
}

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

function shiftShade(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r * factor, g * factor, b * factor);
}

export async function extractColorsFromImageSrc(
  src: string,
): Promise<{ primary: string; secondary: string; suggestedTheme: ThemeMode }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 72;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        interface Bucket {
          rSum: number;
          gSum: number;
          bSum: number;
          count: number;
          satSum: number;
        }
        const buckets = new Map<string, Bucket>();
        let brightPixels = 0;
        let darkPixels = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 140) continue;

          const lum = getLuminance(r, g, b);
          if (lum > 0.72) brightPixels++;
          if (lum < 0.12) darkPixels++;

          // Skip pure white/cream background and near-black background when picking accent colors
          const sat = getSaturation(r, g, b);
          if ((r > 235 && g > 235 && b > 235) || (r < 22 && g < 22 && b < 22 && sat < 0.25)) {
            continue;
          }

          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;
          const existing = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, count: 0, satSum: 0 };
          existing.rSum += r;
          existing.gSum += g;
          existing.bSum += b;
          existing.count += 1;
          existing.satSum += sat;
          buckets.set(key, existing);
        }

        const candidates = [...buckets.values()]
          .map((bucket) => {
            const r = bucket.rSum / bucket.count;
            const g = bucket.gSum / bucket.count;
            const b = bucket.bSum / bucket.count;
            const avgSat = bucket.satSum / bucket.count;
            // Weight vibrant colors higher so gray backgrounds don't win over brand colors
            const score = bucket.count * (0.45 + avgSat * 2.4);
            return { r, g, b, avgSat, count: bucket.count, score };
          })
          .sort((a, b) => b.score - a.score);

        if (candidates.length === 0) {
          resolve({ primary: '#F59E0B', secondary: '#D97706', suggestedTheme: 'dark' });
          return;
        }

        const top = candidates[0];
        const primary = rgbToHex(top.r, top.g, top.b);

        const distinctSecond = candidates.find(
          (c, idx) => idx > 0 && colorDistance(top, c) > 65 && c.count >= 4,
        );
        const secondary = distinctSecond
          ? rgbToHex(distinctSecond.r, distinctSecond.g, distinctSecond.b)
          : shiftShade(primary, getLuminance(top.r, top.g, top.b) > 0.35 ? 0.78 : 1.25);

        const suggestedTheme: ThemeMode = darkPixels > brightPixels * 1.4 ? 'dark' : 'dark';
        resolve({ primary, secondary, suggestedTheme });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

export function buildProxyLogoUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('blob:') || clean.startsWith('/api/logo-proxy')) {
    return clean;
  }
  return `/api/logo-proxy?url=${encodeURIComponent(clean)}`;
}
