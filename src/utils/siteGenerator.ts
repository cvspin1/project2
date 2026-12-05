import JSZip from 'jszip';
import { FleetVehicle, LeadRecord, TemplateStyle } from '../types/factory';
import { getAccessibleTextOn, slugifyBrand } from './colorExtractor';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(raw: string, fallback = 'https://maps.google.com/'): string {
  try {
    const u = new URL(raw);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return fallback;
  } catch {
    return fallback;
  }
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0]?.slice(0, 2) || 'RC').toUpperCase();
}

interface StyleTokens {
  displayFont: string;
  fontsQuery: string;
  radiusLg: string;
  radiusMd: string;
  heroGlow: string;
  cardHoverTransform: string;
}

function getStyleTokens(style: TemplateStyle, accent: string, isLight: boolean): StyleTokens {
  switch (style) {
    case 'luxury-serif':
      return {
        displayFont: "'Cormorant Garamond', Georgia, serif",
        fontsQuery: 'Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '20px',
        radiusMd: '10px',
        heroGlow: `radial-gradient(50% 45% at 85% 15%, ${accent}22, transparent 70%)`,
        cardHoverTransform: 'translateY(-4px)',
      };
    case 'athletic-bold':
      return {
        displayFont: "'Barlow Condensed', 'Plus Jakarta Sans', sans-serif",
        fontsQuery: 'Barlow+Condensed:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '10px',
        radiusMd: '6px',
        heroGlow: `radial-gradient(55% 40% at 75% 20%, ${accent}26, transparent 65%)`,
        cardHoverTransform: 'translateY(-5px) scale(1.01)',
      };
    case 'daylight-clean':
      return {
        displayFont: "'Outfit', 'Plus Jakarta Sans', sans-serif",
        fontsQuery: 'Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '22px',
        radiusMd: '12px',
        heroGlow: `radial-gradient(60% 50% at 15% 20%, ${accent}${isLight ? '18' : '22'}, transparent 70%)`,
        cardHoverTransform: 'translateY(-4px)',
      };
    case 'editorial-dark':
    default:
      return {
        displayFont: "'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif",
        fontsQuery: 'Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '18px',
        radiusMd: '11px',
        heroGlow: `radial-gradient(52% 45% at 80% 18%, ${accent}20, transparent 70%)`,
        cardHoverTransform: 'translateY(-4px)',
      };
  }
}

export function generateRentalSiteHtml(
  lead: LeadRecord,
  fleet: FleetVehicle[],
  options: {
    previewMode: boolean;
    zipLogoFileName?: string;
    sharedFleetBasePath?: string; // e.g. '../fleet/' for shared 1-repo hub
  },
): string {
  const activeFleet = fleet.filter((v) => v.enabled);
  const effectiveFleet = activeFleet.length > 0 ? activeFleet : fleet.slice(0, 4);

  const style: TemplateStyle = lead.templateStyle || 'editorial-dark';
  const isLight = lead.themeMode === 'light';
  const bg = isLight ? '#F8FAFC' : '#0B0D12';
  const surface = isLight ? '#FFFFFF' : '#13161E';
  const surface2 = isLight ? '#F1F5F9' : '#1B1F2B';
  const ink = isLight ? '#0F172A' : '#F8FAFC';
  const muted = isLight ? '#475569' : '#9CA3AF';
  const line = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';

  const accent = lead.primaryColor || '#F59E0B';
  const accent2 = lead.secondaryColor || '#D97706';
  const accentInk = getAccessibleTextOn(accent);
  const tokens = getStyleTokens(style, accent, isLight);

  const brandSafe = escapeHtml(lead.name);
  const citySafe = escapeHtml(lead.city || 'Casablanca');
  const addressSafe = escapeHtml(lead.address || `${lead.city || 'Casablanca'}, Maroc`);
  const phoneSafe = escapeHtml(lead.phoneRaw || '+212 6 00 00 00 00');
  const waDigits = (lead.whatsappDigits || '212600000000').replace(/\D/g, '');
  const mapsHref = escapeHtml(safeHref(lead.mapsUrl));
  const igButtonHtml = lead.igUrl
    ? `<a href="${escapeHtml(safeHref(lead.igUrl, 'https://www.instagram.com/'))}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">${escapeHtml(lead.igHandle || 'Instagram')} ↗</a>`
    : '';

  const isRasterCustomLogo =
    lead.logoPreviewUrl && !lead.logoPreviewUrl.startsWith('data:image/svg+xml');
  const logoSrc = options.previewMode
    ? lead.logoPreviewUrl
    : options.zipLogoFileName
      ? options.sharedFleetBasePath
        ? options.zipLogoFileName
        : `assets/${options.zipLogoFileName}`
      : isRasterCustomLogo
        ? lead.logoPreviewUrl
        : '';

  const fleetBase = options.sharedFleetBasePath || 'assets/';
  const fleetForScript = effectiveFleet.map((car) => ({
    id: car.id,
    name: car.name,
    category: car.category,
    transmission: car.transmission,
    fuel: car.fuel,
    seats: car.seats,
    pricePerDay: car.pricePerDay,
    img: options.previewMode
      ? `${typeof window !== 'undefined' ? window.location.origin : ''}${car.imagePath}`
      : `${fleetBase}${car.zipAssetName}`,
  }));

  const heroCar = fleetForScript[0];
  const initials = escapeHtml(getInitials(lead.name));

  const brandMarkHtml = logoSrc
    ? `<img src="${escapeHtml(logoSrc)}" alt="${brandSafe} logo" referrerpolicy="no-referrer" style="width:36px;height:36px;object-fit:cover;border-radius:9px;border:1px solid ${line};flex-shrink:0;" />`
    : `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" style="flex-shrink:0;">
        <rect width="36" height="36" rx="9" fill="${accent2}"/>
        <rect x="2.5" y="2.5" width="31" height="31" rx="7" stroke="${accent}" stroke-width="1.8"/>
        <text x="18" y="22.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="${accent}">${initials}</text>
      </svg>`;

  return `<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brandSafe} — Location de Voitures à ${citySafe}</title>
  <meta name="description" content="${brandSafe} à ${citySafe} : location de voitures économiques, SUV et berlines avec livraison aéroport et réservation directe sur WhatsApp." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=${tokens.fontsQuery}&family=Cairo:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: ${bg};
      --surface: ${surface};
      --surface-2: ${surface2};
      --ink: ${ink};
      --muted: ${muted};
      --line: ${line};
      --accent: ${accent};
      --accent-2: ${accent2};
      --accent-ink: ${accentInk};
      --radius-lg: ${tokens.radiusLg};
      --radius-md: ${tokens.radiusMd};
      --ease: cubic-bezier(0.16, 1, 0.3, 1);
    }

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      background: var(--bg);
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      font-size: 16px;
      line-height: 1.6;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    html[dir="rtl"] body { font-family: 'Cairo', 'Plus Jakarta Sans', sans-serif; }
    h1, h2, h3, .font-display {
      font-family: ${tokens.displayFont};
      letter-spacing: ${style === 'luxury-serif' ? '-0.015em' : style === 'athletic-bold' ? '0.01em' : '-0.025em'};
      text-wrap: balance;
    }
    html[dir="rtl"] h1, html[dir="rtl"] h2, html[dir="rtl"] h3, html[dir="rtl"] .font-display {
      font-family: 'Cairo', sans-serif;
      letter-spacing: 0;
    }

    .tabular { font-variant-numeric: tabular-nums; }
    a { color: inherit; text-decoration: none; }
    button, input, select { font: inherit; color: inherit; }
    button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .container { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 24px; }

    /* Strict 3-Zone Top Bar */
    .site-header {
      position: sticky; top: 0; z-index: 50;
      background: ${isLight ? 'rgba(248, 250, 252, 0.9)' : 'rgba(11, 13, 18, 0.9)'};
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .nav-bar {
      display: flex; align-items: center; justify-content: space-between;
      gap: 28px; min-height: 68px;
    }
    .brand-mark {
      display: inline-flex; align-items: center; gap: 10px;
      font-family: ${tokens.displayFont};
      font-weight: 800; font-size: ${style === 'luxury-serif' ? '1.22rem' : '1.08rem'};
      white-space: nowrap; flex-shrink: 0;
    }
    .nav-links { display: none; align-items: center; gap: 26px; }
    .nav-links a {
      font-size: 0.9rem; font-weight: 600; color: var(--muted);
      white-space: nowrap; flex-shrink: 0;
      transition: color 0.18s var(--ease);
    }
    .nav-links a:hover { color: var(--ink); }
    @media (min-width: 880px) { .nav-links { display: flex; } }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-height: 44px; padding: 10px 20px; border-radius: var(--radius-md);
      font-weight: 700; font-size: 0.9rem; border: 1px solid transparent;
      cursor: pointer; white-space: nowrap; flex-shrink: 0;
      transition: transform 0.18s var(--ease), opacity 0.18s var(--ease), border-color 0.18s var(--ease);
    }
    .btn-primary { background: var(--accent); color: var(--accent-ink); }
    .btn-primary:hover { transform: translateY(-2px); opacity: 0.95; }
    .btn-secondary {
      background: var(--surface-2); border-color: var(--line); color: var(--ink);
    }
    .btn-secondary:hover { border-color: var(--accent); transform: translateY(-2px); }

    /* Hero */
    .hero {
      padding: 36px 0 56px;
      background-image: ${tokens.heroGlow};
    }
    .hero-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 12px; margin-bottom: 28px;
    }
    .location-line {
      font-size: 0.88rem; font-weight: 600; color: var(--muted);
      display: inline-flex; align-items: center; gap: 8px;
    }
    .lang-bar {
      display: inline-flex; gap: 4px; padding: 4px;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md);
    }
    .lang-btn {
      background: transparent; border: none; padding: 5px 11px; min-height: 32px;
      border-radius: 7px; font-size: 0.78rem; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .lang-btn.active { background: var(--accent); color: var(--accent-ink); }

    .hero-grid {
      display: grid; grid-template-columns: 1fr; gap: 36px; align-items: stretch;
    }
    @media (min-width: 920px) { .hero-grid { grid-template-columns: 1fr 1.05fr; gap: 44px; } }
    .hero-copy { display: flex; flex-direction: column; justify-content: center; }
    .hero-kicker { font-size: 0.85rem; font-weight: 700; color: var(--accent); margin-bottom: 10px; }
    .hero-title {
      font-size: clamp(2.2rem, 4.1vw, ${style === 'luxury-serif' ? '3.75rem' : '3.45rem'});
      font-weight: 800; line-height: 1.05;
      margin-bottom: 16px; max-width: 17ch;
    }
    .hero-desc { color: var(--muted); font-size: 1.02rem; max-width: 52ch; margin-bottom: 24px; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
    .hero-meta {
      display: flex; flex-wrap: wrap; gap: 14px; padding-top: 18px;
      border-top: 1px solid var(--line); font-size: 0.86rem; color: var(--muted);
    }
    .hero-meta strong { color: var(--ink); }

    .hero-stage {
      position: relative; border-radius: var(--radius-lg); overflow: hidden;
      background: var(--surface); border: 1px solid var(--line);
      min-height: 350px; display: flex; flex-direction: column; justify-content: flex-end;
    }
    .hero-stage img {
      position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
      transition: transform 0.6s var(--ease);
    }
    .hero-stage:hover img { transform: scale(1.04); }
    .hero-scrim {
      position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(to top, rgba(11,13,18,0.92) 0%, rgba(11,13,18,0.35) 55%, transparent 100%);
    }
    .stage-overlay {
      position: relative; z-index: 2; padding: 24px; color: #FFFFFF;
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px;
    }

    /* Full-width Proof Row */
    .kpi-row {
      margin-top: 32px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px;
    }
    @media (min-width: 760px) { .kpi-row { grid-template-columns: repeat(4, 1fr); } }
    .kpi-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-md); padding: 16px 18px;
    }
    .kpi-val {
      font-family: ${tokens.displayFont};
      font-size: 1.65rem; font-weight: 800; color: var(--accent); line-height: 1.1;
    }
    .kpi-lbl { font-size: 0.84rem; color: var(--muted); margin-top: 4px; }

    /* Fleet Section */
    .section { padding: 64px 0; }
    .section-head {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 16px; margin-bottom: 28px;
    }
    .section-title { font-size: clamp(1.65rem, 2.8vw, 2.4rem); font-weight: 800; }

    .filter-tabs {
      display: flex; flex-wrap: wrap; gap: 6px; padding: 5px;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md);
    }
    .filter-tab {
      background: transparent; border: none; padding: 7px 14px; min-height: 36px;
      border-radius: 7px; font-size: 0.84rem; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .filter-tab.active, .filter-tab:hover { background: var(--accent); color: var(--accent-ink); }

    .fleet-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(255px, 1fr)); gap: 22px;
    }
    .car-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-lg); overflow: hidden;
      display: flex; flex-direction: column;
      transition: transform 0.22s var(--ease), border-color 0.22s var(--ease);
    }
    .car-card:hover { transform: ${tokens.cardHoverTransform}; border-color: var(--accent); }
    .car-card.is-hidden { display: none; }
    .car-photo { aspect-ratio: 4 / 3; overflow: hidden; background: var(--surface-2); position: relative; }
    .car-photo img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s var(--ease); }
    .car-card:hover .car-photo img { transform: scale(1.05); }
    .car-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .car-meta { font-size: 0.8rem; font-weight: 600; color: var(--muted); display: flex; gap: 8px; flex-wrap: wrap; }
    .car-meta strong { color: var(--accent); }
    .car-title { font-size: 1.22rem; font-weight: 800; }
    .car-foot {
      margin-top: auto; padding-top: 12px; border-top: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .car-price { font-size: 1.15rem; font-weight: 800; color: var(--accent); }

    /* Calculator */
    .calc-section { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .calc-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
    @media (min-width: 900px) { .calc-grid { grid-template-columns: 1.2fr 0.8fr; } }
    .panel {
      background: var(--bg); border: 1px solid var(--line);
      border-radius: var(--radius-lg); padding: 24px;
    }
    .form-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
    @media (min-width: 600px) { .form-grid { grid-template-columns: repeat(2, 1fr); } }
    .field { display: flex; flex-direction: column; gap: 6px; }
    .field.full { grid-column: 1 / -1; }
    .field label { font-size: 0.82rem; font-weight: 700; color: var(--muted); }
    .field input, .field select {
      min-height: 44px; background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-md); padding: 10px 14px; color: var(--ink);
    }
    .quote-row { display: flex; justify-content: space-between; color: var(--muted); font-size: 0.92rem; padding: 6px 0; }
    .quote-total {
      display: flex; justify-content: space-between; align-items: baseline;
      border-top: 1px solid var(--line); padding-top: 14px; margin: 12px 0 18px;
      font-weight: 800; font-size: 1.15rem;
    }
    .quote-total span:last-child { color: var(--accent); font-size: 1.6rem; }
    #wa-ready-box {
      display: none; margin-top: 12px; padding: 12px; border-radius: var(--radius-md);
      background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.3); font-size: 0.85rem;
    }
    #wa-ready-box.visible { display: block; }
    #wa-ready-link { display: inline-block; margin-top: 4px; font-weight: 800; color: #22C55E; text-decoration: underline; }

    /* Contact & Footer */
    .contact-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-lg); padding: 28px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px;
    }
    .site-footer { padding: 26px 0 34px; color: var(--muted); font-size: 0.85rem; }
    .footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; }

    .wa-fab {
      position: fixed; right: 18px; bottom: 18px; z-index: 45;
      width: 50px; height: 50px; border-radius: 14px;
      background: #22C55E; color: #FFFFFF;
      display: inline-flex; align-items: center; justify-content: center;
      box-shadow: 0 12px 26px rgba(34, 197, 94, 0.35);
    }
    html[dir="rtl"] .wa-fab { right: auto; left: 18px; }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; }
    }
  </style>
</head>
<body>

  <header class="site-header">
    <div class="container nav-bar">
      <a href="#top" class="brand-mark">
        ${brandMarkHtml}
        <span>${brandSafe}</span>
      </a>

      <nav class="nav-links" aria-label="Navigation">
        <a href="#fleet" data-i18n="navFleet">Flotte</a>
        <a href="#booking" data-i18n="navBook">Calculateur</a>
        <a href="#contact" data-i18n="navContact">Agence & Maps</a>
      </nav>

      <a href="#booking" class="btn btn-primary" data-i18n="ctaBook">Réserver</a>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container">
        <div class="hero-toolbar">
          <div class="location-line">
            <span data-i18n="locPrefix">Agence basée à</span>
            <strong>${citySafe}</strong>
            <span aria-hidden="true">·</span>
            <span>${phoneSafe}</span>
          </div>
          <div class="lang-bar" role="group" aria-label="Langue">
            <button type="button" class="lang-btn active" data-lang="fr">FR</button>
            <button type="button" class="lang-btn" data-lang="en">EN</button>
            <button type="button" class="lang-btn" data-lang="ar">AR</button>
          </div>
        </div>

        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-kicker" data-i18n="heroKicker">Location Courte & Longue Durée</div>
            <h1 class="hero-title" data-i18n="heroTitle">Louez votre véhicule à ${citySafe} en 2 minutes</h1>
            <p class="hero-desc" data-i18n="heroDesc">Véhicules récents, assurance incluse, livraison rapide à l’aéroport ou à votre hôtel, et confirmation immédiate sur WhatsApp sans commission.</p>
            <div class="hero-actions">
              <a href="#booking" class="btn btn-primary" data-i18n="heroCta1">Calculer mon tarif</a>
              <a href="#fleet" class="btn btn-secondary" data-i18n="heroCta2">Voir la flotte</a>
            </div>
            <div class="hero-meta">
              <span><strong data-i18n="hl1">Livraison Aéroport 24/7</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl2">Kilométrage illimité</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl3">0% Commission</strong></span>
            </div>
          </div>

          <div class="hero-stage">
            <img src="${escapeHtml(heroCar.img)}" alt="${escapeHtml(heroCar.name)}" referrerpolicy="no-referrer" />
            <div class="hero-scrim"></div>
            <div class="stage-overlay">
              <div>
                <div style="font-size:0.82rem;font-weight:700;color:${accent};">${escapeHtml(heroCar.category)} · ${escapeHtml(heroCar.transmission)}</div>
                <h2 class="font-display" style="font-size:1.6rem;line-height:1.15;">${escapeHtml(heroCar.name)}</h2>
                <div class="tabular" style="font-size:1.15rem;font-weight:800;color:${accent};">${heroCar.pricePerDay} MAD / jour</div>
              </div>
              <a href="#booking" class="btn btn-primary" data-i18n="heroBookBtn">Réserver</a>
            </div>
          </div>
        </div>

        <div class="kpi-row tabular">
          <div class="kpi-card">
            <div class="kpi-val">${fleetForScript.length}</div>
            <div class="kpi-lbl" data-i18n="kpi1">Modèles disponibles</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">24/7</div>
            <div class="kpi-lbl" data-i18n="kpi2">Livraison Aéroport & Ville</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">100%</div>
            <div class="kpi-lbl" data-i18n="kpi3">Véhicules récents & assurés</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">0%</div>
            <div class="kpi-lbl" data-i18n="kpi4">Frais d’intermédiaire</div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="fleet">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="fleetKicker">Parc Automobile</div>
            <h2 class="section-title" data-i18n="fleetTitle">Choisissez votre véhicule</h2>
          </div>
          <div class="filter-tabs" role="tablist">
            <button type="button" class="filter-tab active" data-cat="all" data-i18n="catAll">Toutes</button>
            <button type="button" class="filter-tab" data-cat="Citadine">Citadine</button>
            <button type="button" class="filter-tab" data-cat="SUV">SUV</button>
            <button type="button" class="filter-tab" data-cat="Berline">Berline</button>
          </div>
        </div>

        <div class="fleet-grid" id="fleet-grid"></div>
      </div>
    </section>

    <section class="section calc-section" id="booking">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="calcKicker">Devis Instantané</div>
            <h2 class="section-title" data-i18n="calcTitle">Simulez vos dates & confirmez sur WhatsApp</h2>
          </div>
        </div>

        <div class="calc-grid">
          <form class="panel" id="calc-form" novalidate>
            <div class="form-grid">
              <div class="field full">
                <label for="car-select" data-i18n="lblCar">Véhicule</label>
                <select id="car-select"></select>
              </div>
              <div class="field">
                <label for="date-start" data-i18n="lblStart">Date de départ</label>
                <input type="date" id="date-start" required />
              </div>
              <div class="field">
                <label for="date-end" data-i18n="lblEnd">Date de retour</label>
                <input type="date" id="date-end" required />
              </div>
              <div class="field full">
                <label for="pickup-place" data-i18n="lblPlace">Lieu de livraison</label>
                <select id="pickup-place">
                  <option value="Aéroport / Terminal">Aéroport / Terminal</option>
                  <option value="Agence ${citySafe}">Agence (${citySafe})</option>
                  <option value="Livraison Hôtel / Domicile">Hôtel / Domicile</option>
                </select>
              </div>
              <div class="field">
                <label for="cust-name" data-i18n="lblName">Nom complet *</label>
                <input type="text" id="cust-name" placeholder="Ex: Yassine El Amrani" required />
              </div>
              <div class="field">
                <label for="cust-phone" data-i18n="lblPhone">WhatsApp / Téléphone *</label>
                <input type="tel" id="cust-phone" placeholder="+212 6..." required />
              </div>
            </div>
          </form>

          <aside class="panel">
            <h3 class="font-display" style="font-size:1.3rem;margin-bottom:14px;" data-i18n="sumHeading">Récapitulatif</h3>
            <div class="quote-row tabular"><span data-i18n="sumCar">Véhicule</span><strong id="sum-car-name">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumRate">Tarif / jour</span><strong id="sum-rate">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumDays">Durée</span><strong id="sum-days">3 jours</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumPlace">Livraison</span><strong id="sum-place">Aéroport / Terminal</strong></div>
            <div class="quote-total tabular">
              <span data-i18n="sumTotal">Total estimé</span>
              <span id="sum-total">0 MAD</span>
            </div>
            <p id="form-err" style="display:none;color:#EF4444;font-size:0.84rem;font-weight:600;margin-bottom:10px;" data-i18n="errMsg">Merci d'indiquer votre nom et numéro WhatsApp.</p>
            <button type="button" id="wa-submit" class="btn btn-primary" style="width:100%;" data-i18n="waBtn">Confirmer sur WhatsApp</button>
            <div id="wa-ready-box">
              <div data-i18n="waReadyText">Message prêt ! Cliquez pour ouvrir WhatsApp :</div>
              <a id="wa-ready-link" href="#" target="_blank" rel="noopener noreferrer">Ouvrir WhatsApp →</a>
            </div>
          </aside>
        </div>
      </div>
    </section>

    <section class="section" id="contact">
      <div class="container">
        <div class="contact-card">
          <div>
            <div class="hero-kicker">${citySafe}</div>
            <h2 class="font-display" style="font-size:1.65rem;margin-bottom:6px;">${brandSafe}</h2>
            <p style="color:var(--muted);font-size:0.94rem;">${addressSafe} · ${phoneSafe}</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a href="https://wa.me/${waDigits}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">WhatsApp Direct</a>
            ${igButtonHtml}
            <a href="${mapsHref}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Google Maps ↗</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© <span id="yr"></span> ${brandSafe} — ${citySafe}</span>
      <span>${phoneSafe}</span>
    </div>
  </footer>

  <a href="https://wa.me/${waDigits}" target="_blank" rel="noopener noreferrer" class="wa-fab" aria-label="WhatsApp">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.66 15l-1.15 4.2 4.3-1.12A10 10 0 1 0 12 2zm5.5 14.1c-.23.65-1.34 1.24-1.85 1.31-.49.07-1.11.1-1.79-.12-.41-.13-.95-.31-1.63-.6-2.87-1.24-4.74-4.14-4.88-4.33-.14-.19-1.16-1.55-1.16-2.95 0-1.4.73-2.09 1-2.37.26-.28.57-.35.76-.35h.55c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.33.02.52-.1.19-.15.3-.3.47-.14.17-.3.38-.43.51-.14.14-.29.3-.12.58.16.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.94.92.28.14.47.21.54.33.07.12.07.69-.16 1.34z"/></svg>
  </a>

  <script>
    const FLEET = ${JSON.stringify(fleetForScript)};
    const WA_NUMBER = ${JSON.stringify(waDigits)};
    const BRAND_NAME = ${JSON.stringify(lead.name)};
    const I18N = {
      fr: {
        navFleet: 'Flotte', navBook: 'Calculateur', navContact: 'Agence & Maps', ctaBook: 'Réserver',
        locPrefix: 'Agence basée à', heroKicker: 'Location Courte & Longue Durée',
        heroTitle: 'Louez votre véhicule à ${citySafe} en 2 minutes',
        heroDesc: 'Véhicules récents, assurance incluse, livraison rapide à l’aéroport ou à votre hôtel, et confirmation immédiate sur WhatsApp sans commission.',
        heroCta1: 'Calculer mon tarif', heroCta2: 'Voir la flotte',
        hl1: 'Livraison Aéroport 24/7', hl2: 'Kilométrage illimité', hl3: '0% Commission',
        heroBookBtn: 'Réserver', kpi1: 'Modèles disponibles', kpi2: 'Livraison Aéroport & Ville',
        kpi3: 'Véhicules récents & assurés', kpi4: 'Frais d’intermédiaire',
        fleetKicker: 'Parc Automobile', fleetTitle: 'Choisissez votre véhicule', catAll: 'Toutes',
        calcKicker: 'Devis Instantané', calcTitle: 'Simulez vos dates & confirmez sur WhatsApp',
        lblCar: 'Véhicule', lblStart: 'Date de départ', lblEnd: 'Date de retour', lblPlace: 'Lieu de livraison',
        lblName: 'Nom complet *', lblPhone: 'WhatsApp / Téléphone *',
        sumHeading: 'Récapitulatif', sumCar: 'Véhicule', sumRate: 'Tarif / jour', sumDays: 'Durée', sumPlace: 'Livraison', sumTotal: 'Total estimé',
        errMsg: "Merci d'indiquer votre nom et numéro WhatsApp.", waBtn: 'Confirmer sur WhatsApp',
        waReadyText: 'Message prêt ! Cliquez pour ouvrir WhatsApp :'
      },
      en: {
        navFleet: 'Fleet', navBook: 'Calculator', navContact: 'Location & Maps', ctaBook: 'Book Now',
        locPrefix: 'Agency in', heroKicker: 'Short & Long Term Car Rental',
        heroTitle: 'Rent your car in ${citySafe} in 2 minutes',
        heroDesc: 'Modern fleet, full insurance, airport or hotel delivery, and instant WhatsApp confirmation with zero broker fees.',
        heroCta1: 'Calculate Price', heroCta2: 'Browse Fleet',
        hl1: '24/7 Airport Delivery', hl2: 'Unlimited Mileage', hl3: '0% Commission',
        heroBookBtn: 'Book Now', kpi1: 'Available Models', kpi2: 'Airport & City Delivery',
        kpi3: 'Insured Modern Fleet', kpi4: 'Middleman Fees',
        fleetKicker: 'Car Fleet', fleetTitle: 'Pick your vehicle', catAll: 'All',
        calcKicker: 'Instant Quote', calcTitle: 'Select your dates & book on WhatsApp',
        lblCar: 'Vehicle', lblStart: 'Pickup Date', lblEnd: 'Return Date', lblPlace: 'Delivery Location',
        lblName: 'Full Name *', lblPhone: 'WhatsApp / Phone *',
        sumHeading: 'Quote Summary', sumCar: 'Vehicle', sumRate: 'Daily Rate', sumDays: 'Duration', sumPlace: 'Pickup', sumTotal: 'Estimated Total',
        errMsg: 'Please enter your name and WhatsApp number.', waBtn: 'Confirm via WhatsApp',
        waReadyText: 'Message ready! Click below to open WhatsApp:'
      },
      ar: {
        navFleet: 'الأسطول', navBook: 'الحاسبة', navContact: 'الوكالة والخريطة', ctaBook: 'احجز الآن',
        locPrefix: 'الوكالة في', heroKicker: 'كراء السيارات قصير وطويل الأمد',
        heroTitle: 'اكترِ سيارتك في ${citySafe} في دقيقتين',
        heroDesc: 'سيارات حديثة ومؤمنة، توصيل سريع للمطار أو الفندق، وتأكيد فوري عبر واتساب بدون أي عمولة.',
        heroCta1: 'احسب الثمن', heroCta2: 'شاهد السيارات',
        hl1: 'توصيل للمطار 24/7', hl2: 'كيلومتراج غير محدود', hl3: '0% عمولة',
        heroBookBtn: 'احجز الآن', kpi1: 'فئات متوفرة', kpi2: 'توصيل للمطار والمدينة',
        kpi3: 'سيارات حديثة ومؤمنة', kpi4: 'رسوم وسطاء',
        fleetKicker: 'أسطول السيارات', fleetTitle: 'اختر سيارتك', catAll: 'الكل',
        calcKicker: 'تقدير فوري', calcTitle: 'اختر التواريخ وأكّد عبر واتساب',
        lblCar: 'السيارة', lblStart: 'تاريخ الاستلام', lblEnd: 'تاريخ الإرجاع', lblPlace: 'مكان التسليم',
        lblName: 'الاسم الكامل *', lblPhone: 'واتساب / الهاتف *',
        sumHeading: 'ملخص الحجز', sumCar: 'السيارة', sumRate: 'السعر اليومي', sumDays: 'المدة', sumPlace: 'التسليم', sumTotal: 'المجموع التقديري',
        errMsg: 'يرجى إدخال الاسم ورقم الواتساب.', waBtn: 'تأكيد عبر واتساب',
        waReadyText: 'الرسالة جاهزة! اضغط لفتح واتساب:'
      }
    };

    document.getElementById('yr').textContent = String(new Date().getFullYear());

    const fleetGrid = document.getElementById('fleet-grid');
    const carSelect = document.getElementById('car-select');
    FLEET.forEach((car) => {
      const card = document.createElement('article');
      card.className = 'car-card';
      card.setAttribute('data-cat', car.category);
      card.innerHTML = \`
        <div class="car-photo"><img src="\${car.img}" alt="\${car.name}" referrerpolicy="no-referrer" /></div>
        <div class="car-body">
          <div class="car-meta"><strong>\${car.category}</strong><span>·</span><span>\${car.transmission}</span><span>·</span><span>\${car.fuel}</span></div>
          <h3 class="car-title">\${car.name}</h3>
          <div class="car-foot">
            <span class="car-price tabular">\${car.pricePerDay} MAD / j</span>
            <button type="button" class="btn btn-primary pick-car" data-id="\${car.id}">Choisir</button>
          </div>
        </div>
      \`;
      fleetGrid.appendChild(card);

      const opt = document.createElement('option');
      opt.value = car.id;
      opt.textContent = \`\${car.name} — \${car.pricePerDay} MAD / jour\`;
      carSelect.appendChild(opt);
    });

    document.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-cat');
        document.querySelectorAll('.car-card').forEach((card) => {
          card.classList.toggle('is-hidden', cat !== 'all' && card.getAttribute('data-cat') !== cat);
        });
      });
    });

    const dateStart = document.getElementById('date-start');
    const dateEnd = document.getElementById('date-end');
    const pickupPlace = document.getElementById('pickup-place');
    const today = new Date();
    const d1 = new Date(today.getTime() + 86400000);
    const d2 = new Date(today.getTime() + 4 * 86400000);
    dateStart.value = d1.toISOString().slice(0, 10);
    dateEnd.value = d2.toISOString().slice(0, 10);

    function calcDays() {
      const a = new Date(dateStart.value);
      const b = new Date(dateEnd.value);
      const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
      return Number.isFinite(diff) && diff > 0 ? diff : 1;
    }

    function updateSummary() {
      const car = FLEET.find((c) => c.id === carSelect.value) || FLEET[0];
      const days = calcDays();
      const total = car.pricePerDay * days;
      document.getElementById('sum-car-name').textContent = car.name;
      document.getElementById('sum-rate').textContent = car.pricePerDay + ' MAD';
      document.getElementById('sum-days').textContent = days + (days > 1 ? ' jours' : ' jour');
      document.getElementById('sum-place').textContent = pickupPlace.value;
      document.getElementById('sum-total').textContent = total + ' MAD';
    }

    document.querySelectorAll('.pick-car').forEach((btn) => {
      btn.addEventListener('click', () => {
        carSelect.value = btn.getAttribute('data-id');
        updateSummary();
        document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
      });
    });

    [carSelect, dateStart, dateEnd, pickupPlace].forEach((el) => el.addEventListener('change', updateSummary));
    updateSummary();

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-lang');
        document.querySelectorAll('.lang-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        const dict = I18N[lang];
        document.querySelectorAll('[data-i18n]').forEach((el) => {
          const key = el.getAttribute('data-i18n');
          if (dict[key]) el.textContent = dict[key];
        });
      });
    });

    document.getElementById('wa-submit').addEventListener('click', () => {
      const name = document.getElementById('cust-name').value.trim();
      const phone = document.getElementById('cust-phone').value.trim();
      const err = document.getElementById('form-err');
      if (!name || !phone) {
        err.style.display = 'block';
        return;
      }
      err.style.display = 'none';
      const car = FLEET.find((c) => c.id === carSelect.value) || FLEET[0];
      const days = calcDays();
      const total = car.pricePerDay * days;
      const msg = \`Salam \${BRAND_NAME}, je souhaite réserver :\\n- Véhicule : \${car.name}\\n- Du \${dateStart.value} au \${dateEnd.value} (\${days} j)\\n- Livraison : \${pickupPlace.value}\\n- Nom : \${name}\\n- Tél : \${phone}\\n- Total estimé : \${total} MAD\`;
      const waUrl = \`https://wa.me/\${WA_NUMBER}?text=\${encodeURIComponent(msg)}\`;
      const link = document.getElementById('wa-ready-link');
      link.href = waUrl;
      document.getElementById('wa-ready-box').classList.add('visible');
      link.click();
    });
  </script>
</body>
</html>`;
}

function buildRentalAgencySeedList(leads: LeadRecord[]) {
  const usedSlugs = new Map<string, number>();
  return leads.map((lead) => {
    const base = slugifyBrand(lead.name);
    const count = usedSlugs.get(base) || 0;
    usedSlugs.set(base, count + 1);
    const slug = count === 0 ? base : `${base}-${count + 1}`;
    return {
      name: lead.name,
      slug,
      city: lead.city || 'Casablanca',
      address: lead.address || `${lead.city || 'Casablanca'}, Maroc`,
      phone: lead.phoneRaw || 'À compléter',
      wa: (lead.whatsappDigits || '212600000000').replace(/\D/g, ''),
      mapsUrl: safeHref(lead.mapsUrl),
      igHandle: lead.igHandle || '',
      igUrl: lead.igUrl ? safeHref(lead.igUrl, 'https://www.instagram.com/') : '',
      primary: lead.primaryColor || '#F59E0B',
      secondary: lead.secondaryColor || '#111827',
      themeMode: lead.themeMode || 'dark',
      style: lead.templateStyle || 'editorial-dark',
      notes: lead.notes || '',
      initials: getInitials(lead.name),
    };
  });
}

export function generateRentalMultiSiteHtml(
  leads: LeadRecord[],
  fleet: FleetVehicle[],
  logoFilesBySlug: Record<string, string> = {},
): string {
  const activeFleet = fleet.filter((v) => v.enabled);
  const effectiveFleet = activeFleet.length > 0 ? activeFleet : fleet.slice(0, 4);
  const agencies = buildRentalAgencySeedList(leads).map((a) => ({
    ...a,
    logoFile: logoFilesBySlug[a.slug] || '',
  }));

  const fleetForScript = effectiveFleet.map((car) => ({
    id: car.id,
    name: car.name,
    category: car.category,
    transmission: car.transmission,
    fuel: car.fuel,
    seats: car.seats,
    pricePerDay: car.pricePerDay,
    img: `fleet/${car.zipAssetName}`,
  }));

  return `<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Location de Voitures</title>
  <meta name="description" content="Location de voitures économiques, SUV et berlines avec livraison aéroport et réservation directe sur WhatsApp." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Bricolage+Grotesque:wght@600;700;800&family=Cormorant+Garamond:wght@600;700&family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Cairo:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #0B0D12;
      --surface: #13161E;
      --surface-2: #1B1F2B;
      --header-bg: rgba(11, 13, 18, 0.9);
      --ink: #F8FAFC;
      --muted: #9CA3AF;
      --line: rgba(255, 255, 255, 0.09);
      --accent: #F59E0B;
      --accent-2: #D97706;
      --accent-ink: #0B0D12;
      --radius-lg: 18px;
      --radius-md: 11px;
      --display-font: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
      --hero-glow: none;
      --ease: cubic-bezier(0.16, 1, 0.3, 1);
    }

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      background: var(--bg);
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      font-size: 16px;
      line-height: 1.6;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    html[dir="rtl"] body { font-family: 'Cairo', 'Plus Jakarta Sans', sans-serif; }
    h1, h2, h3, .font-display {
      font-family: var(--display-font);
      letter-spacing: -0.025em;
      text-wrap: balance;
    }
    html[dir="rtl"] h1, html[dir="rtl"] h2, html[dir="rtl"] h3, html[dir="rtl"] .font-display {
      font-family: 'Cairo', sans-serif;
      letter-spacing: 0;
    }

    .tabular { font-variant-numeric: tabular-nums; }
    a { color: inherit; text-decoration: none; }
    button, input, select { font: inherit; color: inherit; }
    button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .container { width: 100%; max-width: 1180px; margin: 0 auto; padding: 0 24px; }

    .site-header {
      position: sticky; top: 0; z-index: 50;
      background: var(--header-bg);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .nav-bar {
      display: flex; align-items: center; justify-content: space-between;
      gap: 28px; min-height: 68px;
    }
    .brand-mark {
      display: inline-flex; align-items: center; gap: 10px;
      font-family: var(--display-font);
      font-weight: 800; font-size: 1.08rem;
      white-space: nowrap; flex-shrink: 0;
    }
    .nav-links { display: none; align-items: center; gap: 26px; }
    .nav-links a {
      font-size: 0.9rem; font-weight: 600; color: var(--muted);
      white-space: nowrap; flex-shrink: 0;
      transition: color 0.18s var(--ease);
    }
    .nav-links a:hover { color: var(--ink); }
    @media (min-width: 880px) { .nav-links { display: flex; } }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-height: 44px; padding: 10px 20px; border-radius: var(--radius-md);
      font-weight: 700; font-size: 0.9rem; border: 1px solid transparent;
      cursor: pointer; white-space: nowrap; flex-shrink: 0;
      transition: transform 0.18s var(--ease), opacity 0.18s var(--ease), border-color 0.18s var(--ease);
    }
    .btn-primary { background: var(--accent); color: var(--accent-ink); }
    .btn-primary:hover { transform: translateY(-2px); opacity: 0.95; }
    .btn-secondary {
      background: var(--surface-2); border-color: var(--line); color: var(--ink);
    }
    .btn-secondary:hover { border-color: var(--accent); transform: translateY(-2px); }

    .hero {
      padding: 36px 0 56px;
      background-image: var(--hero-glow);
    }
    .hero-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 12px; margin-bottom: 28px;
    }
    .location-line {
      font-size: 0.88rem; font-weight: 600; color: var(--muted);
      display: inline-flex; align-items: center; gap: 8px;
    }
    .lang-bar {
      display: inline-flex; gap: 4px; padding: 4px;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md);
    }
    .lang-btn {
      background: transparent; border: none; padding: 5px 11px; min-height: 32px;
      border-radius: 7px; font-size: 0.78rem; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .lang-btn.active { background: var(--accent); color: var(--accent-ink); }

    .hero-grid {
      display: grid; grid-template-columns: 1fr; gap: 36px; align-items: stretch;
    }
    @media (min-width: 920px) { .hero-grid { grid-template-columns: 1fr 1.05fr; gap: 44px; } }
    .hero-copy { display: flex; flex-direction: column; justify-content: center; }
    .hero-kicker { font-size: 0.85rem; font-weight: 700; color: var(--accent); margin-bottom: 10px; }
    .hero-title {
      font-size: clamp(2.2rem, 4.1vw, 3.45rem);
      font-weight: 800; line-height: 1.05;
      margin-bottom: 16px; max-width: 17ch;
    }
    .hero-desc { color: var(--muted); font-size: 1.02rem; max-width: 52ch; margin-bottom: 24px; }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
    .hero-meta {
      display: flex; flex-wrap: wrap; gap: 14px; padding-top: 18px;
      border-top: 1px solid var(--line); font-size: 0.86rem; color: var(--muted);
    }
    .hero-meta strong { color: var(--ink); }

    .hero-stage {
      position: relative; border-radius: var(--radius-lg); overflow: hidden;
      background: var(--surface); border: 1px solid var(--line);
      min-height: 350px; display: flex; flex-direction: column; justify-content: flex-end;
    }
    .hero-stage img {
      position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
      transition: transform 0.6s var(--ease);
    }
    .hero-stage:hover img { transform: scale(1.04); }
    .hero-scrim {
      position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(to top, rgba(11,13,18,0.92) 0%, rgba(11,13,18,0.35) 55%, transparent 100%);
    }
    .stage-overlay {
      position: relative; z-index: 2; padding: 24px; color: #FFFFFF;
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px;
    }

    .kpi-row {
      margin-top: 32px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px;
    }
    @media (min-width: 760px) { .kpi-row { grid-template-columns: repeat(4, 1fr); } }
    .kpi-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-md); padding: 16px 18px;
    }
    .kpi-val {
      font-family: var(--display-font);
      font-size: 1.65rem; font-weight: 800; color: var(--accent); line-height: 1.1;
    }
    .kpi-lbl { font-size: 0.84rem; color: var(--muted); margin-top: 4px; }

    .section { padding: 64px 0; }
    .section-head {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 16px; margin-bottom: 28px;
    }
    .section-title { font-size: clamp(1.65rem, 2.8vw, 2.4rem); font-weight: 800; }

    .filter-tabs {
      display: flex; flex-wrap: wrap; gap: 6px; padding: 5px;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md);
    }
    .filter-tab {
      background: transparent; border: none; padding: 7px 14px; min-height: 36px;
      border-radius: 7px; font-size: 0.84rem; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .filter-tab.active, .filter-tab:hover { background: var(--accent); color: var(--accent-ink); }

    .fleet-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(255px, 1fr)); gap: 22px;
    }
    .car-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-lg); overflow: hidden;
      display: flex; flex-direction: column;
      transition: transform 0.22s var(--ease), border-color 0.22s var(--ease);
    }
    .car-card:hover { transform: translateY(-4px); border-color: var(--accent); }
    .car-card.is-hidden { display: none; }
    .car-photo { aspect-ratio: 4 / 3; overflow: hidden; background: var(--surface-2); position: relative; }
    .car-photo img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s var(--ease); }
    .car-card:hover .car-photo img { transform: scale(1.05); }
    .car-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .car-meta { font-size: 0.8rem; font-weight: 600; color: var(--muted); display: flex; gap: 8px; flex-wrap: wrap; }
    .car-meta strong { color: var(--accent); }
    .car-title { font-size: 1.22rem; font-weight: 800; }
    .car-foot {
      margin-top: auto; padding-top: 12px; border-top: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .car-price { font-size: 1.15rem; font-weight: 800; color: var(--accent); }

    .calc-section { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .calc-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
    @media (min-width: 900px) { .calc-grid { grid-template-columns: 1.2fr 0.8fr; } }
    .panel {
      background: var(--bg); border: 1px solid var(--line);
      border-radius: var(--radius-lg); padding: 24px;
    }
    .form-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
    @media (min-width: 600px) { .form-grid { grid-template-columns: repeat(2, 1fr); } }
    .field { display: flex; flex-direction: column; gap: 6px; }
    .field.full { grid-column: 1 / -1; }
    .field label { font-size: 0.82rem; font-weight: 700; color: var(--muted); }
    .field input, .field select {
      min-height: 44px; background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-md); padding: 10px 14px; color: var(--ink);
    }
    .quote-row { display: flex; justify-content: space-between; color: var(--muted); font-size: 0.92rem; padding: 6px 0; }
    .quote-total {
      display: flex; justify-content: space-between; align-items: baseline;
      border-top: 1px solid var(--line); padding-top: 14px; margin: 12px 0 18px;
      font-weight: 800; font-size: 1.15rem;
    }
    .quote-total span:last-child { color: var(--accent); font-size: 1.6rem; }
    #wa-ready-box {
      display: none; margin-top: 12px; padding: 12px; border-radius: var(--radius-md);
      background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.3); font-size: 0.85rem;
    }
    #wa-ready-box.visible { display: block; }
    #wa-ready-link { display: inline-block; margin-top: 4px; font-weight: 800; color: #22C55E; text-decoration: underline; }

    .contact-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-lg); padding: 28px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px;
    }
    .site-footer { padding: 26px 0 34px; color: var(--muted); font-size: 0.85rem; }
    .footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; }

    .wa-fab {
      position: fixed; right: 18px; bottom: 18px; z-index: 45;
      width: 50px; height: 50px; border-radius: 14px;
      background: #22C55E; color: #FFFFFF;
      display: inline-flex; align-items: center; justify-content: center;
      box-shadow: 0 12px 26px rgba(34, 197, 94, 0.35);
    }
    html[dir="rtl"] .wa-fab { right: auto; left: 18px; }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition-duration: 0.01ms !important; }
    }
  </style>
</head>
<body>

  <header class="site-header">
    <div class="container nav-bar">
      <a href="#top" class="brand-mark">
        <span id="brand-mark-wrap" style="display:inline-flex;"></span>
        <span id="brand-name">Agence Location</span>
      </a>

      <nav class="nav-links" aria-label="Navigation">
        <a href="#fleet" data-i18n="navFleet">Flotte</a>
        <a href="#booking" data-i18n="navBook">Calculateur</a>
        <a href="#contact" data-i18n="navContact">Agence & Maps</a>
      </nav>

      <a href="#booking" class="btn btn-primary" data-i18n="ctaBook">Réserver</a>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container">
        <div class="hero-toolbar">
          <div class="location-line">
            <span data-i18n="locPrefix">Agence basée à</span>
            <strong id="hero-city">Casablanca</strong>
            <span aria-hidden="true">·</span>
            <span id="hero-phone">+212 6 00 00 00 00</span>
          </div>
          <div class="lang-bar" role="group" aria-label="Langue">
            <button type="button" class="lang-btn active" data-lang="fr">FR</button>
            <button type="button" class="lang-btn" data-lang="en">EN</button>
            <button type="button" class="lang-btn" data-lang="ar">AR</button>
          </div>
        </div>

        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-kicker" data-i18n="heroKicker">Location Courte & Longue Durée</div>
            <h1 class="hero-title" data-i18n="heroTitle">Louez votre véhicule en 2 minutes</h1>
            <p class="hero-desc" data-i18n="heroDesc">Véhicules récents, assurance incluse, livraison rapide à l’aéroport ou à votre hôtel, et confirmation immédiate sur WhatsApp sans commission.</p>
            <div class="hero-actions">
              <a href="#booking" class="btn btn-primary" data-i18n="heroCta1">Calculer mon tarif</a>
              <a href="#fleet" class="btn btn-secondary" data-i18n="heroCta2">Voir la flotte</a>
            </div>
            <div class="hero-meta">
              <span><strong data-i18n="hl1">Livraison Aéroport 24/7</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl2">Kilométrage illimité</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl3">0% Commission</strong></span>
            </div>
          </div>

          <div class="hero-stage">
            <img id="hero-img" src="fleet/logan.jpg" alt="Véhicule" referrerpolicy="no-referrer" />
            <div class="hero-scrim"></div>
            <div class="stage-overlay">
              <div>
                <div id="stage-cat" style="font-size:0.82rem;font-weight:700;color:var(--accent);">Berline · Manuelle</div>
                <h2 id="stage-name" class="font-display" style="font-size:1.6rem;line-height:1.15;">Dacia Logan</h2>
                <div id="stage-price" class="tabular" style="font-size:1.15rem;font-weight:800;color:var(--accent);">230 MAD / jour</div>
              </div>
              <a href="#booking" class="btn btn-primary" data-i18n="heroBookBtn">Réserver</a>
            </div>
          </div>
        </div>

        <div class="kpi-row tabular">
          <div class="kpi-card">
            <div class="kpi-val">${fleetForScript.length}</div>
            <div class="kpi-lbl" data-i18n="kpi1">Modèles disponibles</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">24/7</div>
            <div class="kpi-lbl" data-i18n="kpi2">Livraison Aéroport & Ville</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">100%</div>
            <div class="kpi-lbl" data-i18n="kpi3">Véhicules récents & assurés</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">0%</div>
            <div class="kpi-lbl" data-i18n="kpi4">Frais d’intermédiaire</div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="fleet">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="fleetKicker">Parc Automobile</div>
            <h2 class="section-title" data-i18n="fleetTitle">Choisissez votre véhicule</h2>
          </div>
          <div class="filter-tabs" role="tablist">
            <button type="button" class="filter-tab active" data-cat="all" data-i18n="catAll">Toutes</button>
            <button type="button" class="filter-tab" data-cat="Citadine">Citadine</button>
            <button type="button" class="filter-tab" data-cat="SUV">SUV</button>
            <button type="button" class="filter-tab" data-cat="Berline">Berline</button>
          </div>
        </div>

        <div class="fleet-grid" id="fleet-grid"></div>
      </div>
    </section>

    <section class="section calc-section" id="booking">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="calcKicker">Devis Instantané</div>
            <h2 class="section-title" data-i18n="calcTitle">Simulez vos dates & confirmez sur WhatsApp</h2>
          </div>
        </div>

        <div class="calc-grid">
          <form class="panel" id="calc-form" novalidate>
            <div class="form-grid">
              <div class="field full">
                <label for="car-select" data-i18n="lblCar">Véhicule</label>
                <select id="car-select"></select>
              </div>
              <div class="field">
                <label for="date-start" data-i18n="lblStart">Date de départ</label>
                <input type="date" id="date-start" required />
              </div>
              <div class="field">
                <label for="date-end" data-i18n="lblEnd">Date de retour</label>
                <input type="date" id="date-end" required />
              </div>
              <div class="field full">
                <label for="pickup-place" data-i18n="lblPlace">Lieu de livraison</label>
                <select id="pickup-place">
                  <option value="Aéroport / Terminal">Aéroport / Terminal</option>
                  <option id="opt-agency" value="Agence Casablanca">Agence (Casablanca)</option>
                  <option value="Livraison Hôtel / Domicile">Hôtel / Domicile</option>
                </select>
              </div>
              <div class="field">
                <label for="cust-name" data-i18n="lblName">Nom complet *</label>
                <input type="text" id="cust-name" placeholder="Ex: Yassine El Amrani" required />
              </div>
              <div class="field">
                <label for="cust-phone" data-i18n="lblPhone">WhatsApp / Téléphone *</label>
                <input type="tel" id="cust-phone" placeholder="+212 6..." required />
              </div>
            </div>
          </form>

          <aside class="panel">
            <h3 class="font-display" style="font-size:1.3rem;margin-bottom:14px;" data-i18n="sumHeading">Récapitulatif</h3>
            <div class="quote-row tabular"><span data-i18n="sumCar">Véhicule</span><strong id="sum-car-name">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumRate">Tarif / jour</span><strong id="sum-rate">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumDays">Durée</span><strong id="sum-days">3 jours</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumPlace">Livraison</span><strong id="sum-place">Aéroport / Terminal</strong></div>
            <div class="quote-total tabular">
              <span data-i18n="sumTotal">Total estimé</span>
              <span id="sum-total">0 MAD</span>
            </div>
            <p id="form-err" style="display:none;color:#EF4444;font-size:0.84rem;font-weight:600;margin-bottom:10px;" data-i18n="errMsg">Merci d'indiquer votre nom et numéro WhatsApp.</p>
            <button type="button" id="wa-submit" class="btn btn-primary" style="width:100%;" data-i18n="waBtn">Confirmer sur WhatsApp</button>
            <div id="wa-ready-box">
              <div data-i18n="waReadyText">Message prêt ! Cliquez pour ouvrir WhatsApp :</div>
              <a id="wa-ready-link" href="#" target="_blank" rel="noopener noreferrer">Ouvrir WhatsApp →</a>
            </div>
          </aside>
        </div>
      </div>
    </section>

    <section class="section" id="contact">
      <div class="container">
        <div class="contact-card">
          <div>
            <div class="hero-kicker" id="contact-city">Casablanca</div>
            <h2 class="font-display" id="contact-name" style="font-size:1.65rem;margin-bottom:6px;">Agence</h2>
            <p id="contact-meta" style="color:var(--muted);font-size:0.94rem;">Casablanca</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a id="wa-direct-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-primary">WhatsApp Direct</a>
            <a id="ig-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="display:none;">Instagram ↗</a>
            <a id="maps-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Google Maps ↗</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© <span id="yr"></span> <span id="footer-brand">Agence Location</span></span>
      <span id="footer-phone"></span>
    </div>
  </footer>

  <a id="wa-fab" href="#" target="_blank" rel="noopener noreferrer" class="wa-fab" aria-label="WhatsApp">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.66 15l-1.15 4.2 4.3-1.12A10 10 0 1 0 12 2zm5.5 14.1c-.23.65-1.34 1.24-1.85 1.31-.49.07-1.11.1-1.79-.12-.41-.13-.95-.31-1.63-.6-2.87-1.24-4.74-4.14-4.88-4.33-.14-.19-1.16-1.55-1.16-2.95 0-1.4.73-2.09 1-2.37.26-.28.57-.35.76-.35h.55c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.33.02.52-.1.19-.15.3-.3.47-.14.17-.3.38-.43.51-.14.14-.29.3-.12.58.16.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.94.92.28.14.47.21.54.33.07.12.07.69-.16 1.34z"/></svg>
  </a>

  <script>
    const AGENCIES = ${JSON.stringify(agencies)};
    const FLEET = ${JSON.stringify(fleetForScript)};

    function accessibleInk(hex) {
      const c = String(hex || '#F59E0B').replace('#', '');
      const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '0');
      const n = parseInt(full, 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      const toLin = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
      const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
      return lum > 0.36 ? '#0B0D12' : '#FFFFFF';
    }

    const params = new URLSearchParams(window.location.search);
    const wantedSlug = params.get('c') || window.location.hash.replace(/^#/, '') || AGENCIES[0].slug;
    const ACTIVE = AGENCIES.find((x) => x.slug === wantedSlug) || AGENCIES[0];

    const isLight = ACTIVE.themeMode === 'light';
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--bg', isLight ? '#F8FAFC' : '#0B0D12');
    rootStyle.setProperty('--surface', isLight ? '#FFFFFF' : '#13161E');
    rootStyle.setProperty('--surface-2', isLight ? '#F1F5F9' : '#1B1F2B');
    rootStyle.setProperty('--header-bg', isLight ? 'rgba(248, 250, 252, 0.9)' : 'rgba(11, 13, 18, 0.9)');
    rootStyle.setProperty('--ink', isLight ? '#0F172A' : '#F8FAFC');
    rootStyle.setProperty('--muted', isLight ? '#475569' : '#9CA3AF');
    rootStyle.setProperty('--line', isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)');
    rootStyle.setProperty('--accent', ACTIVE.primary);
    rootStyle.setProperty('--accent-2', ACTIVE.secondary);
    rootStyle.setProperty('--accent-ink', accessibleInk(ACTIVE.primary));

    if (ACTIVE.style === 'luxury-serif') {
      rootStyle.setProperty('--display-font', "'Cormorant Garamond', Georgia, serif");
      rootStyle.setProperty('--radius-lg', '20px');
      rootStyle.setProperty('--radius-md', '10px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(50% 45% at 85% 15%, \${ACTIVE.primary}22, transparent 70%)\`);
    } else if (ACTIVE.style === 'athletic-bold') {
      rootStyle.setProperty('--display-font', "'Barlow Condensed', 'Plus Jakarta Sans', sans-serif");
      rootStyle.setProperty('--radius-lg', '10px');
      rootStyle.setProperty('--radius-md', '6px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(55% 40% at 75% 20%, \${ACTIVE.primary}26, transparent 65%)\`);
    } else if (ACTIVE.style === 'daylight-clean') {
      rootStyle.setProperty('--display-font', "'Outfit', 'Plus Jakarta Sans', sans-serif");
      rootStyle.setProperty('--radius-lg', '22px');
      rootStyle.setProperty('--radius-md', '12px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(60% 50% at 15% 20%, \${ACTIVE.primary}18, transparent 70%)\`);
    } else {
      rootStyle.setProperty('--display-font', "'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif");
      rootStyle.setProperty('--radius-lg', '18px');
      rootStyle.setProperty('--radius-md', '11px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(52% 45% at 80% 18%, \${ACTIVE.primary}20, transparent 70%)\`);
    }

    document.title = ACTIVE.name + ' — Location de Voitures à ' + ACTIVE.city;
    document.getElementById('brand-name').textContent = ACTIVE.name;
    document.getElementById('hero-city').textContent = ACTIVE.city;
    document.getElementById('hero-phone').textContent = ACTIVE.phone;
    document.getElementById('contact-city').textContent = ACTIVE.city;
    document.getElementById('contact-name').textContent = ACTIVE.name;
    document.getElementById('contact-meta').textContent = ACTIVE.address + ' · ' + ACTIVE.phone;
    document.getElementById('footer-brand').textContent = ACTIVE.name + ' — ' + ACTIVE.city;
    document.getElementById('footer-phone').textContent = ACTIVE.phone;
    const optAg = document.getElementById('opt-agency');
    optAg.value = 'Agence ' + ACTIVE.city;
    optAg.textContent = 'Agence (' + ACTIVE.city + ')';

    const heroCar = FLEET[0];
    if (heroCar) {
      document.getElementById('hero-img').src = heroCar.img;
      document.getElementById('hero-img').alt = heroCar.name;
      document.getElementById('stage-cat').textContent = heroCar.category + ' · ' + heroCar.transmission;
      document.getElementById('stage-name').textContent = heroCar.name;
      document.getElementById('stage-price').textContent = heroCar.pricePerDay + ' MAD / jour';
    }

    const markWrap = document.getElementById('brand-mark-wrap');
    if (ACTIVE.logoFile) {
      markWrap.innerHTML = \`<img src="\${ACTIVE.logoFile}" alt="\${ACTIVE.name}" referrerpolicy="no-referrer" style="width:36px;height:36px;object-fit:cover;border-radius:9px;border:1px solid var(--line);flex-shrink:0;" />\`;
    } else {
      markWrap.innerHTML = \`<svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" style="flex-shrink:0;"><rect width="36" height="36" rx="9" fill="\${ACTIVE.secondary}"/><rect x="2.5" y="2.5" width="31" height="31" rx="7" stroke="\${ACTIVE.primary}" stroke-width="1.8"/><text x="18" y="22.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="13" fill="\${ACTIVE.primary}">\${ACTIVE.initials}</text></svg>\`;
    }

    const waHref = 'https://wa.me/' + ACTIVE.wa;
    document.getElementById('wa-direct-btn').href = waHref;
    document.getElementById('wa-fab').href = waHref;
    document.getElementById('maps-btn').href = ACTIVE.mapsUrl;
    if (ACTIVE.igUrl) {
      const ig = document.getElementById('ig-btn');
      ig.href = ACTIVE.igUrl;
      ig.textContent = (ACTIVE.igHandle || 'Instagram') + ' ↗';
      ig.style.display = 'inline-flex';
    }

    const I18N = {
      fr: {
        navFleet: 'Flotte', navBook: 'Calculateur', navContact: 'Agence & Maps', ctaBook: 'Réserver',
        locPrefix: 'Agence basée à', heroKicker: 'Location Courte & Longue Durée',
        heroTitle: 'Louez votre véhicule à ' + ACTIVE.city + ' en 2 minutes',
        heroDesc: 'Véhicules récents, assurance incluse, livraison rapide à l’aéroport ou à votre hôtel, et confirmation immédiate sur WhatsApp sans commission.',
        heroCta1: 'Calculer mon tarif', heroCta2: 'Voir la flotte',
        hl1: 'Livraison Aéroport 24/7', hl2: 'Kilométrage illimité', hl3: '0% Commission',
        heroBookBtn: 'Réserver', kpi1: 'Modèles disponibles', kpi2: 'Livraison Aéroport & Ville',
        kpi3: 'Véhicules récents & assurés', kpi4: 'Frais d’intermédiaire',
        fleetKicker: 'Parc Automobile', fleetTitle: 'Choisissez votre véhicule', catAll: 'Toutes',
        calcKicker: 'Devis Instantané', calcTitle: 'Simulez vos dates & confirmez sur WhatsApp',
        lblCar: 'Véhicule', lblStart: 'Date de départ', lblEnd: 'Date de retour', lblPlace: 'Lieu de livraison',
        lblName: 'Nom complet *', lblPhone: 'WhatsApp / Téléphone *',
        sumHeading: 'Récapitulatif', sumCar: 'Véhicule', sumRate: 'Tarif / jour', sumDays: 'Durée', sumPlace: 'Livraison', sumTotal: 'Total estimé',
        errMsg: "Merci d'indiquer votre nom et numéro WhatsApp.", waBtn: 'Confirmer sur WhatsApp',
        waReadyText: 'Message prêt ! Cliquez pour ouvrir WhatsApp :'
      },
      en: {
        navFleet: 'Fleet', navBook: 'Calculator', navContact: 'Location & Maps', ctaBook: 'Book Now',
        locPrefix: 'Agency in', heroKicker: 'Short & Long Term Car Rental',
        heroTitle: 'Rent your car in ' + ACTIVE.city + ' in 2 minutes',
        heroDesc: 'Modern fleet, full insurance, airport or hotel delivery, and instant WhatsApp confirmation with zero broker fees.',
        heroCta1: 'Calculate Price', heroCta2: 'Browse Fleet',
        hl1: '24/7 Airport Delivery', hl2: 'Unlimited Mileage', hl3: '0% Commission',
        heroBookBtn: 'Book Now', kpi1: 'Available Models', kpi2: 'Airport & City Delivery',
        kpi3: 'Insured Modern Fleet', kpi4: 'Middleman Fees',
        fleetKicker: 'Car Fleet', fleetTitle: 'Pick your vehicle', catAll: 'All',
        calcKicker: 'Instant Quote', calcTitle: 'Select your dates & book on WhatsApp',
        lblCar: 'Vehicle', lblStart: 'Pickup Date', lblEnd: 'Return Date', lblPlace: 'Delivery Location',
        lblName: 'Full Name *', lblPhone: 'WhatsApp / Phone *',
        sumHeading: 'Quote Summary', sumCar: 'Vehicle', sumRate: 'Daily Rate', sumDays: 'Duration', sumPlace: 'Pickup', sumTotal: 'Estimated Total',
        errMsg: 'Please enter your name and WhatsApp number.', waBtn: 'Confirm via WhatsApp',
        waReadyText: 'Message ready! Click below to open WhatsApp:'
      },
      ar: {
        navFleet: 'الأسطول', navBook: 'الحاسبة', navContact: 'الوكالة والخريطة', ctaBook: 'احجز الآن',
        locPrefix: 'الوكالة في', heroKicker: 'كراء السيارات قصير وطويل الأمد',
        heroTitle: 'اكترِ سيارتك في ' + ACTIVE.city + ' في دقيقتين',
        heroDesc: 'سيارات حديثة ومؤمنة، توصيل سريع للمطار أو الفندق، وتأكيد فوري عبر واتساب بدون أي عمولة.',
        heroCta1: 'احسب الثمن', heroCta2: 'شاهد السيارات',
        hl1: 'توصيل للمطار 24/7', hl2: 'كيلومتراج غير محدود', hl3: '0% عمولة',
        heroBookBtn: 'احجز الآن', kpi1: 'فئات متوفرة', kpi2: 'توصيل للمطار والمدينة',
        kpi3: 'سيارات حديثة ومؤمنة', kpi4: 'رسوم وسطاء',
        fleetKicker: 'أسطول السيارات', fleetTitle: 'اختر سيارتك', catAll: 'الكل',
        calcKicker: 'تقدير فوري', calcTitle: 'اختر التواريخ وأكّد عبر واتساب',
        lblCar: 'السيارة', lblStart: 'تاريخ الاستلام', lblEnd: 'تاريخ الإرجاع', lblPlace: 'مكان التسليم',
        lblName: 'الاسم الكامل *', lblPhone: 'واتساب / الهاتف *',
        sumHeading: 'ملخص الحجز', sumCar: 'السيارة', sumRate: 'السعر اليومي', sumDays: 'المدة', sumPlace: 'التسليم', sumTotal: 'المجموع التقديري',
        errMsg: 'يرجى إدخال الاسم ورقم الواتساب.', waBtn: 'تأكيد عبر واتساب',
        waReadyText: 'الرسالة جاهزة! اضغط لفتح واتساب:'
      }
    };

    document.querySelector('[data-i18n="heroTitle"]').textContent = I18N.fr.heroTitle;
    document.getElementById('yr').textContent = String(new Date().getFullYear());

    const fleetGrid = document.getElementById('fleet-grid');
    const carSelect = document.getElementById('car-select');
    FLEET.forEach((car) => {
      const card = document.createElement('article');
      card.className = 'car-card';
      card.setAttribute('data-cat', car.category);
      card.innerHTML = \`
        <div class="car-photo"><img src="\${car.img}" alt="\${car.name}" referrerpolicy="no-referrer" /></div>
        <div class="car-body">
          <div class="car-meta"><strong>\${car.category}</strong><span>·</span><span>\${car.transmission}</span><span>·</span><span>\${car.fuel}</span></div>
          <h3 class="car-title">\${car.name}</h3>
          <div class="car-foot">
            <span class="car-price tabular">\${car.pricePerDay} MAD / j</span>
            <button type="button" class="btn btn-primary pick-car" data-id="\${car.id}">Choisir</button>
          </div>
        </div>
      \`;
      fleetGrid.appendChild(card);

      const opt = document.createElement('option');
      opt.value = car.id;
      opt.textContent = \`\${car.name} — \${car.pricePerDay} MAD / jour\`;
      carSelect.appendChild(opt);
    });

    document.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-cat');
        document.querySelectorAll('.car-card').forEach((card) => {
          card.classList.toggle('is-hidden', cat !== 'all' && card.getAttribute('data-cat') !== cat);
        });
      });
    });

    const dateStart = document.getElementById('date-start');
    const dateEnd = document.getElementById('date-end');
    const pickupPlace = document.getElementById('pickup-place');
    const today = new Date();
    const d1 = new Date(today.getTime() + 86400000);
    const d2 = new Date(today.getTime() + 4 * 86400000);
    dateStart.value = d1.toISOString().slice(0, 10);
    dateEnd.value = d2.toISOString().slice(0, 10);

    function calcDays() {
      const a = new Date(dateStart.value);
      const b = new Date(dateEnd.value);
      const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
      return Number.isFinite(diff) && diff > 0 ? diff : 1;
    }

    function updateSummary() {
      const car = FLEET.find((c) => c.id === carSelect.value) || FLEET[0];
      const days = calcDays();
      const total = car.pricePerDay * days;
      document.getElementById('sum-car-name').textContent = car.name;
      document.getElementById('sum-rate').textContent = car.pricePerDay + ' MAD';
      document.getElementById('sum-days').textContent = days + (days > 1 ? ' jours' : ' jour');
      document.getElementById('sum-place').textContent = pickupPlace.value;
      document.getElementById('sum-total').textContent = total + ' MAD';
    }

    document.querySelectorAll('.pick-car').forEach((btn) => {
      btn.addEventListener('click', () => {
        carSelect.value = btn.getAttribute('data-id');
        updateSummary();
        document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
      });
    });

    [carSelect, dateStart, dateEnd, pickupPlace].forEach((el) => el.addEventListener('change', updateSummary));
    updateSummary();

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.getAttribute('data-lang');
        document.querySelectorAll('.lang-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        const dict = I18N[lang];
        document.querySelectorAll('[data-i18n]').forEach((el) => {
          const key = el.getAttribute('data-i18n');
          if (dict[key]) el.textContent = dict[key];
        });
      });
    });

    document.getElementById('wa-submit').addEventListener('click', () => {
      const name = document.getElementById('cust-name').value.trim();
      const phone = document.getElementById('cust-phone').value.trim();
      const err = document.getElementById('form-err');
      if (!name || !phone) {
        err.style.display = 'block';
        return;
      }
      err.style.display = 'none';
      const car = FLEET.find((c) => c.id === carSelect.value) || FLEET[0];
      const days = calcDays();
      const total = car.pricePerDay * days;
      const msg = \`Salam \${ACTIVE.name}, je souhaite réserver :\\n- Véhicule : \${car.name}\\n- Du \${dateStart.value} au \${dateEnd.value} (\${days} j)\\n- Livraison : \${pickupPlace.value}\\n- Nom : \${name}\\n- Tél : \${phone}\\n- Total estimé : \${total} MAD\`;
      const waUrl = \`https://wa.me/\${ACTIVE.wa}?text=\${encodeURIComponent(msg)}\`;
      const link = document.getElementById('wa-ready-link');
      link.href = waUrl;
      document.getElementById('wa-ready-box').classList.add('visible');
      link.click();
    });
  </script>
</body>
</html>`;
}

export function generateDashboardHubHtml(leads: LeadRecord[]): string {
  const items = buildRentalAgencySeedList(leads);
  const cities = Array.from(new Set(items.map((i) => i.city)));

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dashboard Agences — ${items.length} Sites Location de Voitures</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #0B0D12;
      --surface: #13161E;
      --ink: #F8FAFC;
      --muted: #9CA3AF;
      --line: rgba(255,255,255,0.09);
      --accent: #F59E0B;
      --ease: cubic-bezier(0.16, 1, 0.3, 1);
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg); color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased;
    }
    h1, h2, .font-display { font-family: 'Bricolage Grotesque', sans-serif; letter-spacing: -0.025em; }
    .tabular { font-variant-numeric: tabular-nums; }
    a { color: inherit; text-decoration: none; }
    button, input { font: inherit; color: inherit; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }

    header {
      position: sticky; top: 0; z-index: 30;
      background: rgba(11, 13, 18, 0.9); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .topbar {
      display: flex; align-items: center; justify-content: space-between;
      gap: 20px; min-height: 64px; flex-wrap: wrap;
    }
    .brand { font-family: 'Bricolage Grotesque', sans-serif; font-weight: 800; font-size: 1.08rem; white-space: nowrap; }
    .search-box {
      flex: 1; max-width: 340px; min-width: 210px;
      background: var(--surface); border: 1px solid var(--line); border-radius: 10px;
      padding: 8px 14px; font-size: 0.88rem;
    }
    .search-box:focus { outline: 2px solid var(--accent); border-color: transparent; }

    .hero { padding: 36px 0 24px; border-bottom: 1px solid var(--line); }
    .hero h1 { font-size: clamp(1.75rem, 3vw, 2.5rem); font-weight: 800; margin-bottom: 8px; }
    .hero p { color: var(--muted); max-width: 65ch; font-size: 0.95rem; }

    .city-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 20px; }
    .city-btn {
      background: var(--surface); border: 1px solid var(--line); color: var(--muted);
      padding: 7px 14px; border-radius: 9px; font-size: 0.82rem; font-weight: 700; cursor: pointer;
    }
    .city-btn.active, .city-btn:hover { background: var(--accent); color: #0B0D12; border-color: var(--accent); }

    .grid {
      padding: 28px 0 56px;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 18px;
    }
    .card {
      background: var(--surface); border: 1px solid var(--line); border-radius: 16px;
      padding: 18px; display: flex; flex-direction: column; gap: 12px;
      transition: transform 0.2s var(--ease), border-color 0.2s var(--ease);
    }
    .card:hover { transform: translateY(-3px); border-color: rgba(245, 158, 11, 0.45); }
    .card.hidden { display: none; }
    .card-top { display: flex; align-items: center; gap: 12px; }
    .crest {
      width: 42px; height: 42px; border-radius: 10px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 0.9rem;
    }
    .card-title { font-size: 1.12rem; font-weight: 800; line-height: 1.2; }
    .card-meta { font-size: 0.8rem; color: var(--muted); margin-top: 2px; }
    .note { font-size: 0.78rem; color: #FBBF24; }
    .actions { display: flex; gap: 8px; margin-top: auto; padding-top: 6px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      min-height: 38px; padding: 8px 14px; border-radius: 9px; font-size: 0.82rem; font-weight: 700;
      cursor: pointer; border: 1px solid transparent; white-space: nowrap;
    }
    .btn-open { flex: 1; background: var(--accent); color: #0B0D12; }
    .btn-copy { background: rgba(255,255,255,0.06); border-color: var(--line); color: var(--ink); }
    .btn-copy:hover { border-color: var(--accent); }
  </style>
</head>
<body>
  <header>
    <div class="container topbar">
      <div class="brand">Dashboard Locations (${items.length})</div>
      <input type="search" id="search" class="search-box" placeholder="Rechercher une agence, ville ou numéro..." />
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <h1>Toutes les agences (Pack Léger 12 fichiers)</h1>
      <p>Cliquez sur une agence pour ouvrir son site avec les 10 voitures partagées (<code>fleet/</code>). Le bouton <strong>Copier Pitch</strong> copie automatiquement le message English + Darija avec le vrai lien du site.</p>
      <div class="city-tabs" id="city-tabs">
        <button type="button" class="city-btn active" data-city="all">Toutes (${items.length})</button>
        ${cities
          .map((c) => {
            const count = items.filter((i) => i.city === c).length;
            return `<button type="button" class="city-btn" data-city="${escapeHtml(c)}">${escapeHtml(c)} (${count})</button>`;
          })
          .join('')}
      </div>
    </section>

    <section class="grid" id="cards-grid"></section>
  </main>

  <script>
    const AGENCIES = ${JSON.stringify(items)};
    const grid = document.getElementById('cards-grid');
    let activeCity = 'all';

    function getBaseUrl() {
      const raw = window.location.href.split('#')[0].split('?')[0].replace(/index\\.html$/, '');
      return raw.endsWith('/') ? raw : raw + '/';
    }

    function renderCards() {
      const q = document.getElementById('search').value.trim().toLowerCase();
      grid.innerHTML = '';
      AGENCIES.forEach((a) => {
        const matchCity = activeCity === 'all' || a.city === activeCity;
        const matchSearch = !q || a.name.toLowerCase().includes(q) || a.city.toLowerCase().includes(q) || a.phone.toLowerCase().includes(q);
        if (!matchCity || !matchSearch) return;

        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = \`
          <div class="card-top">
            <div class="crest" style="background:\${a.secondary};color:\${a.primary};border:2px solid \${a.primary};">\${a.initials}</div>
            <div>
              <h2 class="card-title">\${a.name}</h2>
              <div class="card-meta tabular">\${a.city} · \${a.phone}</div>
            </div>
          </div>
          \${a.notes ? \`<div class="note">\${a.notes}</div>\` : ''}
          <div class="actions">
            <a href="./site.html?c=\${encodeURIComponent(a.slug)}" target="_blank" rel="noopener noreferrer" class="btn btn-open">Ouvrir le site ↗</a>
            <button type="button" class="btn btn-copy" data-slug="\${a.slug}">Copier Pitch</button>
          </div>
        \`;
        card.querySelector('.btn-copy').addEventListener('click', (e) => {
          const url = getBaseUrl() + 'site.html?c=' + encodeURIComponent(a.slug);
          const msg = \`Salam \${a.name} team! Hope business is going great.\\n\\nAlready gadit likom had l-preview dyal site web khass b \${a.name} (\${a.city}) b 10 tomobilat + calculateur automatique dyal l-prix b l-iyam li kay-sifet l-commande directement l WhatsApp (0% commission):\\n\${url}\\n\\nPaiement merra wehda o n-9dro n-bdlo fih tomobilat dyalkom f 10 minutes. Goulo liya ra2ykom!\`;
          navigator.clipboard.writeText(msg).then(() => {
            e.target.textContent = 'Copié !';
            setTimeout(() => { e.target.textContent = 'Copier Pitch'; }, 1500);
          });
        });
        grid.appendChild(card);
      });
    }

    document.getElementById('search').addEventListener('input', renderCards);
    document.querySelectorAll('.city-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.city-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeCity = btn.getAttribute('data-city');
        renderCards();
      });
    });

    renderCards();
  </script>
</body>
</html>`;
}

function extensionFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('gif')) return 'gif';
  if (mime.includes('svg')) return 'svg';
  return 'jpg';
}

async function populateStandaloneClientFolder(
  folder: JSZip,
  lead: LeadRecord,
  fleet: FleetVehicle[],
): Promise<void> {
  const assets = folder.folder('assets');
  const activeFleet = fleet.filter((v) => v.enabled);
  const usedFleet = activeFleet.length > 0 ? activeFleet : fleet.slice(0, 4);

  if (assets) {
    await Promise.all(
      usedFleet.map(async (car) => {
        const res = await fetch(car.imagePath);
        if (res.ok) {
          const blob = await res.blob();
          assets.file(car.zipAssetName, blob);
        }
      }),
    );
  }

  let zipLogoFileName: string | undefined;
  const hasCustomRaster =
    lead.logoPreviewUrl && !lead.logoPreviewUrl.startsWith('data:image/svg+xml');
  if (assets && hasCustomRaster) {
    try {
      const res = await fetch(lead.logoPreviewUrl);
      if (res.ok) {
        const blob = await res.blob();
        const ext = extensionFromMime(blob.type || lead.logoMimeType || 'image/png');
        zipLogoFileName = `logo.${ext}`;
        assets.file(zipLogoFileName, blob);
      }
    } catch {
      // Fallback to crisp inline SVG monogram
    }
  }

  const html = generateRentalSiteHtml(lead, usedFleet, {
    previewMode: false,
    zipLogoFileName,
  });
  folder.file('index.html', html);
}

export async function buildClientZipBlob(
  lead: LeadRecord,
  fleet: FleetVehicle[],
): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip();
  await populateStandaloneClientFolder(zip, lead, fleet);
  const blob = await zip.generateAsync({ type: 'blob' });
  return {
    blob,
    filename: `${slugifyBrand(lead.name)}.zip`,
  };
}

export async function buildBatchZipBlob(
  leads: LeadRecord[],
  fleet: FleetVehicle[],
): Promise<{ blob: Blob; filename: string }> {
  return buildDashboardHubZipBlob(leads, fleet);
}

export async function buildDashboardHubZipBlob(
  leads: LeadRecord[],
  fleet: FleetVehicle[],
): Promise<{ blob: Blob; filename: string }> {
  const rootZip = new JSZip();
  const activeFleet = fleet.filter((v) => v.enabled);
  const usedFleet = activeFleet.length > 0 ? activeFleet : fleet.slice(0, 4);

  // 1. Single shared fleet folder ONCE at root (10 files)
  const fleetFolder = rootZip.folder('fleet');
  if (fleetFolder) {
    await Promise.all(
      usedFleet.map(async (car) => {
        const res = await fetch(car.imagePath);
        if (res.ok) {
          const blob = await res.blob();
          fleetFolder.file(car.zipAssetName, blob);
        }
      }),
    );
  }

  // 2. Optional custom raster logos only for agencies with custom images
  const logoFilesBySlug: Record<string, string> = {};
  const usedSlugs = new Map<string, number>();
  for (const lead of leads) {
    const base = slugifyBrand(lead.name);
    const count = usedSlugs.get(base) || 0;
    usedSlugs.set(base, count + 1);
    const slug = count === 0 ? base : `${base}-${count + 1}`;
    const hasCustomRaster =
      lead.logoPreviewUrl && !lead.logoPreviewUrl.startsWith('data:image/svg+xml');
    if (hasCustomRaster && fleetFolder) {
      try {
        const res = await fetch(lead.logoPreviewUrl);
        if (res.ok) {
          const blob = await res.blob();
          const ext = extensionFromMime(blob.type || lead.logoMimeType || 'image/png');
          const logoFile = `logo-${slug}.${ext}`;
          fleetFolder.file(logoFile, blob);
          logoFilesBySlug[slug] = `fleet/${logoFile}`;
        }
      } catch {
        // Fallback to inline SVG monogram
      }
    }
  }

  // 3. Root index.html (Dashboard) + site.html (Dynamic renderer for all 37 agencies)
  rootZip.file('index.html', generateDashboardHubHtml(leads));
  rootZip.file('site.html', generateRentalMultiSiteHtml(leads, usedFleet, logoFilesBySlug));

  const blob = await rootZip.generateAsync({ type: 'blob' });
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `dashboard-agences-${stamp}.zip`,
  };
}
