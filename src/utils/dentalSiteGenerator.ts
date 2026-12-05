import JSZip from 'jszip';
import { DentalService, LeadRecord, TemplateStyle } from '../types/factory';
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

function getDentalInitials(name: string): string {
  const words = name
    .replace(/\b(Dr|Docteur|Centre|Cabinet|Clinique|Dentaire|Dental|Center|Care)\b/gi, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const list =
    words.length > 0
      ? words
      : name
          .replace(/[^a-zA-Z0-9\s]/g, ' ')
          .trim()
          .split(/\s+/)
          .filter(Boolean);
  if (list.length >= 2) return (list[0][0] + list[1][0]).toUpperCase();
  return (list[0]?.slice(0, 2) || 'DC').toUpperCase();
}

function getDentalTokens(style: TemplateStyle, accent: string, isLight: boolean) {
  switch (style) {
    case 'luxury-serif':
      return {
        displayFont: "'Cormorant Garamond', Georgia, serif",
        fontsQuery: 'Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '20px',
        radiusMd: '11px',
        heroGlow: `radial-gradient(50% 45% at 85% 15%, ${accent}${isLight ? '15' : '22'}, transparent 70%)`,
      };
    case 'editorial-dark':
      return {
        displayFont: "'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif",
        fontsQuery: 'Bricolage+Grotesque:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '18px',
        radiusMd: '10px',
        heroGlow: `radial-gradient(52% 45% at 80% 18%, ${accent}20, transparent 70%)`,
      };
    case 'daylight-clean':
    case 'athletic-bold':
    default:
      return {
        displayFont: "'Outfit', 'Plus Jakarta Sans', sans-serif",
        fontsQuery: 'Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700',
        radiusLg: '22px',
        radiusMd: '12px',
        heroGlow: `radial-gradient(60% 50% at 15% 20%, ${accent}${isLight ? '14' : '22'}, transparent 70%)`,
      };
  }
}

export function generateDentalSiteHtml(
  lead: LeadRecord,
  services: DentalService[],
  options: {
    previewMode: boolean;
    zipLogoFileName?: string;
    sharedDentalBasePath?: string; // e.g. '../dental/' for shared 1-folder hub
  },
): string {
  const activeServices = services.filter((s) => s.enabled);
  const effectiveServices = activeServices.length > 0 ? activeServices : services.slice(0, 4);

  const style: TemplateStyle = lead.templateStyle || 'daylight-clean';
  const isLight = lead.themeMode === 'light';
  const bg = isLight ? '#F8FAFC' : '#0B0F14';
  const surface = isLight ? '#FFFFFF' : '#121821';
  const surface2 = isLight ? '#F1F5F9' : '#19222E';
  const ink = isLight ? '#0F172A' : '#F8FAFC';
  const muted = isLight ? '#475569' : '#94A3B8';
  const line = isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)';

  const accent = lead.primaryColor || '#0D9488';
  const accent2 = lead.secondaryColor || '#134E4A';
  const accentInk = getAccessibleTextOn(accent);
  const tokens = getDentalTokens(style, accent, isLight);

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
      ? options.sharedDentalBasePath
        ? options.zipLogoFileName
        : `assets/${options.zipLogoFileName}`
      : isRasterCustomLogo
        ? lead.logoPreviewUrl
        : '';

  const mediaBase = options.sharedDentalBasePath || 'assets/';
  const servicesForScript = effectiveServices.map((srv) => ({
    id: srv.id,
    name: srv.name,
    category: srv.category,
    duration: srv.duration,
    priceFrom: srv.priceFrom,
    summary: srv.summary,
    img: options.previewMode
      ? `${typeof window !== 'undefined' ? window.location.origin : ''}${srv.imagePath}`
      : `${mediaBase}${srv.zipAssetName}`,
  }));

  const heroService =
    servicesForScript.find((s) => s.id === 'soins-famille') || servicesForScript[0];
  const initials = escapeHtml(getDentalInitials(lead.name));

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
  <title>${brandSafe} — Cabinet Dentaire à ${citySafe}</title>
  <meta name="description" content="${brandSafe} à ${citySafe} : soins dentaires modernes, implantologie, orthodontie, blanchiment LED et prise de rendez-vous directe sur WhatsApp." />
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
      letter-spacing: ${style === 'luxury-serif' ? '-0.015em' : '-0.025em'};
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
      background: ${isLight ? 'rgba(248, 250, 252, 0.92)' : 'rgba(11, 15, 20, 0.92)'};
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
      font-weight: 800; font-size: ${style === 'luxury-serif' ? '1.18rem' : '1.04rem'};
      white-space: nowrap; flex-shrink: 0; max-width: 280px;
    }
    .brand-mark span { overflow: hidden; text-overflow: ellipsis; }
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
      display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;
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
      font-size: clamp(2.1rem, 4vw, ${style === 'luxury-serif' ? '3.65rem' : '3.35rem'});
      font-weight: 800; line-height: 1.07;
      margin-bottom: 16px; max-width: 18ch;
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
      background: linear-gradient(to top, rgba(11,15,20,0.9) 0%, rgba(11,15,20,0.32) 55%, transparent 100%);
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
      font-size: 1.55rem; font-weight: 800; color: var(--accent); line-height: 1.1;
    }
    .kpi-lbl { font-size: 0.84rem; color: var(--muted); margin-top: 4px; }

    /* Treatments Section */
    .section { padding: 64px 0; }
    .section-head {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 16px; margin-bottom: 28px;
    }
    .section-title { font-size: clamp(1.65rem, 2.8vw, 2.35rem); font-weight: 800; }

    .filter-tabs {
      display: flex; flex-wrap: wrap; gap: 6px; padding: 5px;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md);
    }
    .filter-tab {
      background: transparent; border: none; padding: 7px 14px; min-height: 36px;
      border-radius: 7px; font-size: 0.84rem; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .filter-tab.active, .filter-tab:hover { background: var(--accent); color: var(--accent-ink); }

    .care-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 22px;
    }
    .care-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-lg); overflow: hidden;
      display: flex; flex-direction: column;
      transition: transform 0.22s var(--ease), border-color 0.22s var(--ease);
    }
    .care-card:hover { transform: translateY(-4px); border-color: var(--accent); }
    .care-card.is-hidden { display: none; }
    .care-photo { aspect-ratio: 4 / 3; overflow: hidden; background: var(--surface-2); position: relative; }
    .care-photo img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s var(--ease); }
    .care-card:hover .care-photo img { transform: scale(1.05); }
    .care-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .care-meta { font-size: 0.8rem; font-weight: 600; color: var(--muted); display: flex; gap: 8px; flex-wrap: wrap; }
    .care-meta strong { color: var(--accent); }
    .care-title { font-size: 1.18rem; font-weight: 800; }
    .care-desc { font-size: 0.88rem; color: var(--muted); line-height: 1.5; }
    .care-foot {
      margin-top: auto; padding-top: 12px; border-top: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .care-price { font-size: 0.96rem; font-weight: 800; color: var(--accent); }

    /* Appointment Section */
    .rdv-section { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .rdv-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
    @media (min-width: 900px) { .rdv-grid { grid-template-columns: 1.2fr 0.8fr; } }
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
    .quote-row { display: flex; justify-content: space-between; color: var(--muted); font-size: 0.92rem; padding: 6px 0; gap: 12px; }
    .quote-total {
      display: flex; justify-content: space-between; align-items: baseline;
      border-top: 1px solid var(--line); padding-top: 14px; margin: 12px 0 18px;
      font-weight: 800; font-size: 1.1rem;
    }
    .quote-total span:last-child { color: var(--accent); font-size: 1.35rem; }
    #wa-ready-box {
      display: none; margin-top: 12px; padding: 12px; border-radius: var(--radius-md);
      background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.3); font-size: 0.85rem;
    }
    #wa-ready-box.visible { display: block; }
    #wa-ready-link { display: inline-block; margin-top: 4px; font-weight: 800; color: #16A34A; text-decoration: underline; }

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
        <a href="#soins" data-i18n="navCare">Soins & Spécialités</a>
        <a href="#rendez-vous" data-i18n="navRdv">Rendez-vous</a>
        <a href="#contact" data-i18n="navContact">Cabinet & Maps</a>
      </nav>

      <a href="#rendez-vous" class="btn btn-primary" data-i18n="ctaRdv">Prendre RDV</a>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container">
        <div class="hero-toolbar">
          <div class="location-line">
            <span data-i18n="locPrefix">Cabinet Dentaire à</span>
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
            <div class="hero-kicker" data-i18n="heroKicker">Soins Dentaires, Esthétique & Implantologie</div>
            <h1 class="hero-title" data-i18n="heroTitle">Votre sourire entre des mains expertes à ${citySafe}</h1>
            <p class="hero-desc" data-i18n="heroDesc">Plateau technique de dernière génération, protocoles d’hygiène stricts, soins sans douleur et prise de rendez-vous immédiate sur WhatsApp.</p>
            <div class="hero-actions">
              <a href="#rendez-vous" class="btn btn-primary" data-i18n="heroCta1">Prendre rendez-vous</a>
              <a href="#soins" class="btn btn-secondary" data-i18n="heroCta2">Découvrir nos soins</a>
            </div>
            <div class="hero-meta">
              <span><strong data-i18n="hl1">Radiologie & Scanner 3D</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl2">Stérilisation certifiée</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl3">Urgences prises en charge</strong></span>
            </div>
          </div>

          <div class="hero-stage">
            <img src="${escapeHtml(heroService.img)}" alt="${brandSafe}" referrerpolicy="no-referrer" />
            <div class="hero-scrim"></div>
            <div class="stage-overlay">
              <div>
                <div style="font-size:0.82rem;font-weight:700;color:${accent};">${citySafe} · ${addressSafe}</div>
                <h2 class="font-display" style="font-size:1.55rem;line-height:1.15;">${brandSafe}</h2>
                <div style="font-size:0.95rem;font-weight:600;color:rgba(255,255,255,0.85);" data-i18n="stageSub">Consultations sur RDV & Urgences</div>
              </div>
              <a href="#rendez-vous" class="btn btn-primary" data-i18n="heroBookBtn">Réserver un créneau</a>
            </div>
          </div>
        </div>

        <div class="kpi-row tabular">
          <div class="kpi-card">
            <div class="kpi-val">${servicesForScript.length}</div>
            <div class="kpi-lbl" data-i18n="kpi1">Pôles de soins dentaires</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">100%</div>
            <div class="kpi-lbl" data-i18n="kpi2">Stérilisation autoclave classe B</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">3D</div>
            <div class="kpi-lbl" data-i18n="kpi3">Diagnostic numérique & imagerie</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">Direct</div>
            <div class="kpi-lbl" data-i18n="kpi4">Confirmation RDV sur WhatsApp</div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="soins">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="careKicker">Nos Spécialités</div>
            <h2 class="section-title" data-i18n="careTitle">Des soins dentaires complets et rassurants</h2>
          </div>
          <div class="filter-tabs" role="tablist">
            <button type="button" class="filter-tab active" data-cat="all" data-i18n="catAll">Tous</button>
            <button type="button" class="filter-tab" data-cat="Prévention">Prévention</button>
            <button type="button" class="filter-tab" data-cat="Esthétique">Esthétique</button>
            <button type="button" class="filter-tab" data-cat="Chirurgie & Ortho">Chirurgie & Ortho</button>
          </div>
        </div>

        <div class="care-grid" id="care-grid"></div>
      </div>
    </section>

    <section class="section rdv-section" id="rendez-vous">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="rdvKicker">Prise de Rendez-vous en ligne</div>
            <h2 class="section-title" data-i18n="rdvTitle">Choisissez votre créneau & confirmez sur WhatsApp</h2>
          </div>
        </div>

        <div class="rdv-grid">
          <form class="panel" id="rdv-form" novalidate>
            <div class="form-grid">
              <div class="field full">
                <label for="care-select" data-i18n="lblCare">Soin ou consultation souhaité</label>
                <select id="care-select"></select>
              </div>
              <div class="field">
                <label for="rdv-date" data-i18n="lblDate">Date souhaitée</label>
                <input type="date" id="rdv-date" required />
              </div>
              <div class="field">
                <label for="rdv-slot" data-i18n="lblSlot">Créneau horaire</label>
                <select id="rdv-slot">
                  <option value="Matin (09h00 - 13h00)">Matin (09h00 - 13h00)</option>
                  <option value="Après-midi (14h00 - 18h00)">Après-midi (14h00 - 18h00)</option>
                  <option value="Fin de journée / Urgence">Fin de journée / Urgence</option>
                </select>
              </div>
              <div class="field">
                <label for="pat-name" data-i18n="lblName">Nom complet du patient *</label>
                <input type="text" id="pat-name" placeholder="Ex: Salma Benali" required />
              </div>
              <div class="field">
                <label for="pat-phone" data-i18n="lblPhone">Téléphone / WhatsApp *</label>
                <input type="tel" id="pat-phone" placeholder="+212 6..." required />
              </div>
              <div class="field full">
                <label for="pat-note" data-i18n="lblNote">Précision ou urgence (optionnel)</label>
                <input type="text" id="pat-note" placeholder="Ex: Douleur molaire, contrôle annuel, devis implant..." />
              </div>
            </div>
          </form>

          <aside class="panel">
            <h3 class="font-display" style="font-size:1.3rem;margin-bottom:14px;" data-i18n="sumHeading">Votre demande de RDV</h3>
            <div class="quote-row tabular"><span data-i18n="sumCare">Soin</span><strong id="sum-care-name">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumDuration">Durée estimée</span><strong id="sum-duration">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumDate">Date souhaitée</span><strong id="sum-date">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumSlot">Créneau</span><strong id="sum-slot">Matin (09h00 - 13h00)</strong></div>
            <div class="quote-total tabular">
              <span data-i18n="sumTarif">À partir de</span>
              <span id="sum-price">300 MAD</span>
            </div>
            <p id="form-err" style="display:none;color:#EF4444;font-size:0.84rem;font-weight:600;margin-bottom:10px;" data-i18n="errMsg">Merci d'indiquer votre nom et numéro WhatsApp.</p>
            <button type="button" id="wa-submit" class="btn btn-primary" style="width:100%;" data-i18n="waBtn">Confirmer sur WhatsApp</button>
            <div id="wa-ready-box">
              <div data-i18n="waReadyText">Demande prête ! Cliquez pour envoyer au cabinet :</div>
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
            <a href="https://wa.me/${waDigits}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">WhatsApp Cabinet</a>
            ${igButtonHtml}
            <a href="${mapsHref}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Itinéraire Maps ↗</a>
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
    const SERVICES = ${JSON.stringify(servicesForScript)};
    const WA_NUMBER = ${JSON.stringify(waDigits)};
    const BRAND_NAME = ${JSON.stringify(lead.name)};
    const I18N = {
      fr: {
        navCare: 'Soins & Spécialités', navRdv: 'Rendez-vous', navContact: 'Cabinet & Maps', ctaRdv: 'Prendre RDV',
        locPrefix: 'Cabinet Dentaire à', heroKicker: 'Soins Dentaires, Esthétique & Implantologie',
        heroTitle: 'Votre sourire entre des mains expertes à ${citySafe}',
        heroDesc: 'Plateau technique de dernière génération, protocoles d’hygiène stricts, soins sans douleur et prise de rendez-vous immédiate sur WhatsApp.',
        heroCta1: 'Prendre rendez-vous', heroCta2: 'Découvrir nos soins',
        hl1: 'Radiologie & Scanner 3D', hl2: 'Stérilisation certifiée', hl3: 'Urgences prises en charge',
        stageSub: 'Consultations sur RDV & Urgences', heroBookBtn: 'Réserver un créneau',
        kpi1: 'Pôles de soins dentaires', kpi2: 'Stérilisation autoclave classe B',
        kpi3: 'Diagnostic numérique & imagerie', kpi4: 'Confirmation RDV sur WhatsApp',
        careKicker: 'Nos Spécialités', careTitle: 'Des soins dentaires complets et rassurants', catAll: 'Tous',
        rdvKicker: 'Prise de Rendez-vous en ligne', rdvTitle: 'Choisissez votre créneau & confirmez sur WhatsApp',
        lblCare: 'Soin ou consultation souhaité', lblDate: 'Date souhaitée', lblSlot: 'Créneau horaire',
        lblName: 'Nom complet du patient *', lblPhone: 'Téléphone / WhatsApp *', lblNote: 'Précision ou urgence (optionnel)',
        sumHeading: 'Votre demande de RDV', sumCare: 'Soin', sumDuration: 'Durée estimée', sumDate: 'Date souhaitée', sumSlot: 'Créneau', sumTarif: 'À partir de',
        errMsg: "Merci d'indiquer votre nom et numéro WhatsApp.", waBtn: 'Confirmer sur WhatsApp',
        waReadyText: 'Demande prête ! Cliquez pour envoyer au cabinet :'
      },
      en: {
        navCare: 'Treatments', navRdv: 'Book Visit', navContact: 'Clinic & Maps', ctaRdv: 'Book Now',
        locPrefix: 'Dental Clinic in', heroKicker: 'Preventive Care, Aesthetics & Implantology',
        heroTitle: 'Trusted dental care for your smile in ${citySafe}',
        heroDesc: 'Digital 3D diagnostics, strict hospital-grade sterilization, gentle treatments, and instant WhatsApp appointment booking.',
        heroCta1: 'Book Appointment', heroCta2: 'View Treatments',
        hl1: '3D Digital X-Ray', hl2: 'Certified Sterilization', hl3: 'Dental Emergencies',
        stageSub: 'Scheduled Visits & Urgent Care', heroBookBtn: 'Reserve a Slot',
        kpi1: 'Dental Specialties', kpi2: 'Class-B Autoclave Hygiene',
        kpi3: 'Digital 3D Imaging', kpi4: 'Instant WhatsApp Booking',
        careKicker: 'Clinical Services', careTitle: 'Modern gentle dental treatments', catAll: 'All',
        rdvKicker: 'Online Appointment', rdvTitle: 'Pick your preferred slot & confirm via WhatsApp',
        lblCare: 'Requested Treatment', lblDate: 'Preferred Date', lblSlot: 'Time Window',
        lblName: 'Patient Full Name *', lblPhone: 'Phone / WhatsApp *', lblNote: 'Notes or urgency (optional)',
        sumHeading: 'Appointment Summary', sumCare: 'Treatment', sumDuration: 'Est. Duration', sumDate: 'Date', sumSlot: 'Time Slot', sumTarif: 'Starting from',
        errMsg: 'Please enter your name and WhatsApp number.', waBtn: 'Confirm on WhatsApp',
        waReadyText: 'Request ready! Click below to message the clinic:'
      },
      ar: {
        navCare: 'العلاجات والتخصصات', navRdv: 'حجز موعد', navContact: 'العيادة والخريطة', ctaRdv: 'احجز موعداً',
        locPrefix: 'عيادة طب الأسنان في', heroKicker: 'العلاجات الوقائية، تجميل الابتسامة وزراعة الأسنان',
        heroTitle: 'ابتسامتك بين أيدٍ خبيرة في ${citySafe}',
        heroDesc: 'أحدث التقنيات الرقمية، تعقيم طبي معتمد، علاجات بدون ألم وحجز موعد فوري مباشرة عبر واتساب.',
        heroCta1: 'احجز موعدك الآن', heroCta2: 'اكتشف العلاجات',
        hl1: 'فحص وتشخيص رقمي 3D', hl2: 'تعقيم طبي معتمد', hl3: 'استقبال الحالات المستعجلة',
        stageSub: 'مواعيد واستشارات طبية', heroBookBtn: 'اختر التوقيت',
        kpi1: 'تخصصات طبية متكاملة', kpi2: 'تعقيم أوتوكلاف طبي',
        kpi3: 'أشعة وتشخيص رقمي', kpi4: 'تأكيد الموعد عبر واتساب',
        careKicker: 'تخصصات العيادة', careTitle: 'عناية شاملة ومطمئنة لصحة أسنانك', catAll: 'الكل',
        rdvKicker: 'حجز المواعيد أونلاين', rdvTitle: 'اختر اليوم والتوقيت وأكّد عبر واتساب',
        lblCare: 'نوع العلاج المطلوب', lblDate: 'التاريخ المطلوب', lblSlot: 'الفترة الزمنية',
        lblName: 'الاسم الكامل للمريض *', lblPhone: 'الهاتف / واتساب *', lblNote: 'ملاحظات أو حالة مستعجلة (اختياري)',
        sumHeading: 'ملخص طلب الموعد', sumCare: 'العلاج', sumDuration: 'المدة التقديرية', sumDate: 'التاريخ', sumSlot: 'التوقيت', sumTarif: 'ابتداءً من',
        errMsg: 'يرجى إدخال الاسم ورقم الواتساب.', waBtn: 'تأكيد عبر واتساب',
        waReadyText: 'الطلب جاهز! اضغط لإرساله إلى العيادة:'
      }
    };

    document.getElementById('yr').textContent = String(new Date().getFullYear());

    const careGrid = document.getElementById('care-grid');
    const careSelect = document.getElementById('care-select');
    SERVICES.forEach((srv) => {
      const card = document.createElement('article');
      card.className = 'care-card';
      card.setAttribute('data-cat', srv.category);
      card.innerHTML = \`
        <div class="care-photo"><img src="\${srv.img}" alt="\${srv.name}" referrerpolicy="no-referrer" /></div>
        <div class="care-body">
          <div class="care-meta"><strong>\${srv.category}</strong><span>·</span><span>\${srv.duration}</span></div>
          <h3 class="care-title">\${srv.name}</h3>
          <p class="care-desc">\${srv.summary}</p>
          <div class="care-foot">
            <span class="care-price tabular">Dès \${srv.priceFrom} MAD</span>
            <button type="button" class="btn btn-primary pick-care" data-id="\${srv.id}">Choisir</button>
          </div>
        </div>
      \`;
      careGrid.appendChild(card);

      const opt = document.createElement('option');
      opt.value = srv.id;
      opt.textContent = \`\${srv.name} (\${srv.duration})\`;
      careSelect.appendChild(opt);
    });

    document.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-cat');
        document.querySelectorAll('.care-card').forEach((card) => {
          card.classList.toggle('is-hidden', cat !== 'all' && card.getAttribute('data-cat') !== cat);
        });
      });
    });

    const rdvDate = document.getElementById('rdv-date');
    const rdvSlot = document.getElementById('rdv-slot');
    const tomorrow = new Date(Date.now() + 86400000);
    rdvDate.value = tomorrow.toISOString().slice(0, 10);

    function updateSummary() {
      const srv = SERVICES.find((s) => s.id === careSelect.value) || SERVICES[0];
      document.getElementById('sum-care-name').textContent = srv.name;
      document.getElementById('sum-duration').textContent = srv.duration;
      document.getElementById('sum-date').textContent = rdvDate.value || '-';
      document.getElementById('sum-slot').textContent = rdvSlot.value;
      document.getElementById('sum-price').textContent = srv.priceFrom + ' MAD';
    }

    document.querySelectorAll('.pick-care').forEach((btn) => {
      btn.addEventListener('click', () => {
        careSelect.value = btn.getAttribute('data-id');
        updateSummary();
        document.getElementById('rendez-vous').scrollIntoView({ behavior: 'smooth' });
      });
    });

    [careSelect, rdvDate, rdvSlot].forEach((el) => el.addEventListener('change', updateSummary));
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
      const name = document.getElementById('pat-name').value.trim();
      const phone = document.getElementById('pat-phone').value.trim();
      const note = document.getElementById('pat-note').value.trim();
      const err = document.getElementById('form-err');
      if (!name || !phone) {
        err.style.display = 'block';
        return;
      }
      err.style.display = 'none';
      const srv = SERVICES.find((s) => s.id === careSelect.value) || SERVICES[0];
      const msg = \`Salam \${BRAND_NAME}, je souhaite prendre un rendez-vous :\\n- Soin : \${srv.name}\\n- Date souhaitée : \${rdvDate.value}\\n- Créneau : \${rdvSlot.value}\\n- Patient : \${name}\\n- Tél : \${phone}\${note ? '\\n- Note : ' + note : ''}\`;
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

function buildDentalClinicSeedList(leads: LeadRecord[]) {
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
      primary: lead.primaryColor || '#0D9488',
      secondary: lead.secondaryColor || '#134E4A',
      themeMode: lead.themeMode || 'light',
      style: lead.templateStyle || 'daylight-clean',
      notes: lead.notes || '',
      initials: getDentalInitials(lead.name),
    };
  });
}

export function generateDentalMultiSiteHtml(
  leads: LeadRecord[],
  services: DentalService[],
  logoFilesBySlug: Record<string, string> = {},
): string {
  const activeServices = services.filter((s) => s.enabled);
  const effectiveServices = activeServices.length > 0 ? activeServices : services.slice(0, 4);
  const clinics = buildDentalClinicSeedList(leads).map((c) => ({
    ...c,
    logoFile: logoFilesBySlug[c.slug] || '',
  }));

  const servicesForScript = effectiveServices.map((srv) => ({
    id: srv.id,
    name: srv.name,
    category: srv.category,
    duration: srv.duration,
    priceFrom: srv.priceFrom,
    summary: srv.summary,
    img: `dental/${srv.zipAssetName}`,
  }));

  return `<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cabinet Dentaire</title>
  <meta name="description" content="Soins dentaires modernes, implantologie, orthodontie, blanchiment LED et prise de rendez-vous directe sur WhatsApp." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Cormorant+Garamond:wght@600;700&family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Cairo:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #F8FAFC;
      --surface: #FFFFFF;
      --surface-2: #F1F5F9;
      --header-bg: rgba(248, 250, 252, 0.92);
      --ink: #0F172A;
      --muted: #475569;
      --line: rgba(15, 23, 42, 0.09);
      --accent: #0D9488;
      --accent-2: #134E4A;
      --accent-ink: #FFFFFF;
      --radius-lg: 22px;
      --radius-md: 12px;
      --display-font: 'Outfit', 'Plus Jakarta Sans', sans-serif;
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
      font-weight: 800; font-size: 1.05rem;
      white-space: nowrap; flex-shrink: 0; max-width: 280px;
    }
    .brand-mark span { overflow: hidden; text-overflow: ellipsis; }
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
      display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;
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
      font-size: clamp(2.1rem, 4vw, 3.4rem);
      font-weight: 800; line-height: 1.07;
      margin-bottom: 16px; max-width: 18ch;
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
      background: linear-gradient(to top, rgba(11,15,20,0.9) 0%, rgba(11,15,20,0.32) 55%, transparent 100%);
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
      font-size: 1.55rem; font-weight: 800; color: var(--accent); line-height: 1.1;
    }
    .kpi-lbl { font-size: 0.84rem; color: var(--muted); margin-top: 4px; }

    .section { padding: 64px 0; }
    .section-head {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between;
      gap: 16px; margin-bottom: 28px;
    }
    .section-title { font-size: clamp(1.65rem, 2.8vw, 2.35rem); font-weight: 800; }

    .filter-tabs {
      display: flex; flex-wrap: wrap; gap: 6px; padding: 5px;
      background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md);
    }
    .filter-tab {
      background: transparent; border: none; padding: 7px 14px; min-height: 36px;
      border-radius: 7px; font-size: 0.84rem; font-weight: 700; color: var(--muted); cursor: pointer;
    }
    .filter-tab.active, .filter-tab:hover { background: var(--accent); color: var(--accent-ink); }

    .care-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 22px;
    }
    .care-card {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: var(--radius-lg); overflow: hidden;
      display: flex; flex-direction: column;
      transition: transform 0.22s var(--ease), border-color 0.22s var(--ease);
    }
    .care-card:hover { transform: translateY(-4px); border-color: var(--accent); }
    .care-card.is-hidden { display: none; }
    .care-photo { aspect-ratio: 4 / 3; overflow: hidden; background: var(--surface-2); position: relative; }
    .care-photo img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s var(--ease); }
    .care-card:hover .care-photo img { transform: scale(1.05); }
    .care-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .care-meta { font-size: 0.8rem; font-weight: 600; color: var(--muted); display: flex; gap: 8px; flex-wrap: wrap; }
    .care-meta strong { color: var(--accent); }
    .care-title { font-size: 1.18rem; font-weight: 800; }
    .care-desc { font-size: 0.88rem; color: var(--muted); line-height: 1.5; }
    .care-foot {
      margin-top: auto; padding-top: 12px; border-top: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .care-price { font-size: 0.96rem; font-weight: 800; color: var(--accent); }

    .rdv-section { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .rdv-grid { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; }
    @media (min-width: 900px) { .rdv-grid { grid-template-columns: 1.2fr 0.8fr; } }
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
    .quote-row { display: flex; justify-content: space-between; color: var(--muted); font-size: 0.92rem; padding: 6px 0; gap: 12px; }
    .quote-total {
      display: flex; justify-content: space-between; align-items: baseline;
      border-top: 1px solid var(--line); padding-top: 14px; margin: 12px 0 18px;
      font-weight: 800; font-size: 1.1rem;
    }
    .quote-total span:last-child { color: var(--accent); font-size: 1.35rem; }
    #wa-ready-box {
      display: none; margin-top: 12px; padding: 12px; border-radius: var(--radius-md);
      background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.3); font-size: 0.85rem;
    }
    #wa-ready-box.visible { display: block; }
    #wa-ready-link { display: inline-block; margin-top: 4px; font-weight: 800; color: #16A34A; text-decoration: underline; }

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
        <span id="brand-name">Cabinet Dentaire</span>
      </a>

      <nav class="nav-links" aria-label="Navigation">
        <a href="#soins" data-i18n="navCare">Soins & Spécialités</a>
        <a href="#rendez-vous" data-i18n="navRdv">Rendez-vous</a>
        <a href="#contact" data-i18n="navContact">Cabinet & Maps</a>
      </nav>

      <a href="#rendez-vous" class="btn btn-primary" data-i18n="ctaRdv">Prendre RDV</a>
    </div>
  </header>

  <main id="top">
    <section class="hero">
      <div class="container">
        <div class="hero-toolbar">
          <div class="location-line">
            <span data-i18n="locPrefix">Cabinet Dentaire à</span>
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
            <div class="hero-kicker" data-i18n="heroKicker">Soins Dentaires, Esthétique & Implantologie</div>
            <h1 class="hero-title" data-i18n="heroTitle">Votre sourire entre des mains expertes</h1>
            <p class="hero-desc" data-i18n="heroDesc">Plateau technique de dernière génération, protocoles d’hygiène stricts, soins sans douleur et prise de rendez-vous immédiate sur WhatsApp.</p>
            <div class="hero-actions">
              <a href="#rendez-vous" class="btn btn-primary" data-i18n="heroCta1">Prendre rendez-vous</a>
              <a href="#soins" class="btn btn-secondary" data-i18n="heroCta2">Découvrir nos soins</a>
            </div>
            <div class="hero-meta">
              <span><strong data-i18n="hl1">Radiologie & Scanner 3D</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl2">Stérilisation certifiée</strong></span>
              <span aria-hidden="true">·</span>
              <span><strong data-i18n="hl3">Urgences prises en charge</strong></span>
            </div>
          </div>

          <div class="hero-stage">
            <img id="hero-img" src="dental/family.jpg" alt="Cabinet Dentaire" referrerpolicy="no-referrer" />
            <div class="hero-scrim"></div>
            <div class="stage-overlay">
              <div>
                <div id="stage-meta" style="font-size:0.82rem;font-weight:700;color:var(--accent);">Casablanca</div>
                <h2 id="stage-title" class="font-display" style="font-size:1.55rem;line-height:1.15;">Cabinet Dentaire</h2>
                <div style="font-size:0.95rem;font-weight:600;color:rgba(255,255,255,0.85);" data-i18n="stageSub">Consultations sur RDV & Urgences</div>
              </div>
              <a href="#rendez-vous" class="btn btn-primary" data-i18n="heroBookBtn">Réserver un créneau</a>
            </div>
          </div>
        </div>

        <div class="kpi-row tabular">
          <div class="kpi-card">
            <div class="kpi-val">${servicesForScript.length}</div>
            <div class="kpi-lbl" data-i18n="kpi1">Pôles de soins dentaires</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">100%</div>
            <div class="kpi-lbl" data-i18n="kpi2">Stérilisation autoclave classe B</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">3D</div>
            <div class="kpi-lbl" data-i18n="kpi3">Diagnostic numérique & imagerie</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-val">Direct</div>
            <div class="kpi-lbl" data-i18n="kpi4">Confirmation RDV sur WhatsApp</div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="soins">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="careKicker">Nos Spécialités</div>
            <h2 class="section-title" data-i18n="careTitle">Des soins dentaires complets et rassurants</h2>
          </div>
          <div class="filter-tabs" role="tablist">
            <button type="button" class="filter-tab active" data-cat="all" data-i18n="catAll">Tous</button>
            <button type="button" class="filter-tab" data-cat="Prévention">Prévention</button>
            <button type="button" class="filter-tab" data-cat="Esthétique">Esthétique</button>
            <button type="button" class="filter-tab" data-cat="Chirurgie & Ortho">Chirurgie & Ortho</button>
          </div>
        </div>

        <div class="care-grid" id="care-grid"></div>
      </div>
    </section>

    <section class="section rdv-section" id="rendez-vous">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="hero-kicker" data-i18n="rdvKicker">Prise de Rendez-vous en ligne</div>
            <h2 class="section-title" data-i18n="rdvTitle">Choisissez votre créneau & confirmez sur WhatsApp</h2>
          </div>
        </div>

        <div class="rdv-grid">
          <form class="panel" id="rdv-form" novalidate>
            <div class="form-grid">
              <div class="field full">
                <label for="care-select" data-i18n="lblCare">Soin ou consultation souhaité</label>
                <select id="care-select"></select>
              </div>
              <div class="field">
                <label for="rdv-date" data-i18n="lblDate">Date souhaitée</label>
                <input type="date" id="rdv-date" required />
              </div>
              <div class="field">
                <label for="rdv-slot" data-i18n="lblSlot">Créneau horaire</label>
                <select id="rdv-slot">
                  <option value="Matin (09h00 - 13h00)">Matin (09h00 - 13h00)</option>
                  <option value="Après-midi (14h00 - 18h00)">Après-midi (14h00 - 18h00)</option>
                  <option value="Fin de journée / Urgence">Fin de journée / Urgence</option>
                </select>
              </div>
              <div class="field">
                <label for="pat-name" data-i18n="lblName">Nom complet du patient *</label>
                <input type="text" id="pat-name" placeholder="Ex: Salma Benali" required />
              </div>
              <div class="field">
                <label for="pat-phone" data-i18n="lblPhone">Téléphone / WhatsApp *</label>
                <input type="tel" id="pat-phone" placeholder="+212 6..." required />
              </div>
              <div class="field full">
                <label for="pat-note" data-i18n="lblNote">Précision ou urgence (optionnel)</label>
                <input type="text" id="pat-note" placeholder="Ex: Douleur molaire, contrôle annuel, devis implant..." />
              </div>
            </div>
          </form>

          <aside class="panel">
            <h3 class="font-display" style="font-size:1.3rem;margin-bottom:14px;" data-i18n="sumHeading">Votre demande de RDV</h3>
            <div class="quote-row tabular"><span data-i18n="sumCare">Soin</span><strong id="sum-care-name">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumDuration">Durée estimée</span><strong id="sum-duration">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumDate">Date souhaitée</span><strong id="sum-date">-</strong></div>
            <div class="quote-row tabular"><span data-i18n="sumSlot">Créneau</span><strong id="sum-slot">Matin (09h00 - 13h00)</strong></div>
            <div class="quote-total tabular">
              <span data-i18n="sumTarif">À partir de</span>
              <span id="sum-price">300 MAD</span>
            </div>
            <p id="form-err" style="display:none;color:#EF4444;font-size:0.84rem;font-weight:600;margin-bottom:10px;" data-i18n="errMsg">Merci d'indiquer votre nom et numéro WhatsApp.</p>
            <button type="button" id="wa-submit" class="btn btn-primary" style="width:100%;" data-i18n="waBtn">Confirmer sur WhatsApp</button>
            <div id="wa-ready-box">
              <div data-i18n="waReadyText">Demande prête ! Cliquez pour envoyer au cabinet :</div>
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
            <h2 class="font-display" id="contact-name" style="font-size:1.65rem;margin-bottom:6px;">Cabinet Dentaire</h2>
            <p id="contact-meta" style="color:var(--muted);font-size:0.94rem;">Casablanca</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a id="wa-direct-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-primary">WhatsApp Cabinet</a>
            <a id="ig-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="display:none;">Instagram ↗</a>
            <a id="maps-btn" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Itinéraire Maps ↗</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>© <span id="yr"></span> <span id="footer-brand">Cabinet Dentaire</span></span>
      <span id="footer-phone"></span>
    </div>
  </footer>

  <a id="wa-fab" href="#" target="_blank" rel="noopener noreferrer" class="wa-fab" aria-label="WhatsApp">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.66 15l-1.15 4.2 4.3-1.12A10 10 0 1 0 12 2zm5.5 14.1c-.23.65-1.34 1.24-1.85 1.31-.49.07-1.11.1-1.79-.12-.41-.13-.95-.31-1.63-.6-2.87-1.24-4.74-4.14-4.88-4.33-.14-.19-1.16-1.55-1.16-2.95 0-1.4.73-2.09 1-2.37.26-.28.57-.35.76-.35h.55c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.33.02.52-.1.19-.15.3-.3.47-.14.17-.3.38-.43.51-.14.14-.29.3-.12.58.16.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.94.92.28.14.47.21.54.33.07.12.07.69-.16 1.34z"/></svg>
  </a>

  <script>
    const CLINICS = ${JSON.stringify(clinics)};
    const SERVICES = ${JSON.stringify(servicesForScript)};

    function accessibleInk(hex) {
      const c = String(hex || '#0D9488').replace('#', '');
      const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '0');
      const n = parseInt(full, 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      const toLin = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
      const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
      return lum > 0.36 ? '#0B0D12' : '#FFFFFF';
    }

    const params = new URLSearchParams(window.location.search);
    const wantedSlug = params.get('c') || window.location.hash.replace(/^#/, '') || CLINICS[0].slug;
    const ACTIVE = CLINICS.find((x) => x.slug === wantedSlug) || CLINICS[0];

    const isLight = ACTIVE.themeMode === 'light';
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--bg', isLight ? '#F8FAFC' : '#0B0F14');
    rootStyle.setProperty('--surface', isLight ? '#FFFFFF' : '#121821');
    rootStyle.setProperty('--surface-2', isLight ? '#F1F5F9' : '#19222E');
    rootStyle.setProperty('--header-bg', isLight ? 'rgba(248, 250, 252, 0.92)' : 'rgba(11, 15, 20, 0.92)');
    rootStyle.setProperty('--ink', isLight ? '#0F172A' : '#F8FAFC');
    rootStyle.setProperty('--muted', isLight ? '#475569' : '#94A3B8');
    rootStyle.setProperty('--line', isLight ? 'rgba(15, 23, 42, 0.09)' : 'rgba(255, 255, 255, 0.09)');
    rootStyle.setProperty('--accent', ACTIVE.primary);
    rootStyle.setProperty('--accent-2', ACTIVE.secondary);
    rootStyle.setProperty('--accent-ink', accessibleInk(ACTIVE.primary));

    if (ACTIVE.style === 'luxury-serif') {
      rootStyle.setProperty('--display-font', "'Cormorant Garamond', Georgia, serif");
      rootStyle.setProperty('--radius-lg', '20px');
      rootStyle.setProperty('--radius-md', '11px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(50% 45% at 85% 15%, \${ACTIVE.primary}20, transparent 70%)\`);
    } else if (ACTIVE.style === 'editorial-dark') {
      rootStyle.setProperty('--display-font', "'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif");
      rootStyle.setProperty('--radius-lg', '18px');
      rootStyle.setProperty('--radius-md', '10px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(52% 45% at 80% 18%, \${ACTIVE.primary}20, transparent 70%)\`);
    } else {
      rootStyle.setProperty('--display-font', "'Outfit', 'Plus Jakarta Sans', sans-serif");
      rootStyle.setProperty('--radius-lg', '22px');
      rootStyle.setProperty('--radius-md', '12px');
      rootStyle.setProperty('--hero-glow', \`radial-gradient(60% 50% at 15% 20%, \${ACTIVE.primary}18, transparent 70%)\`);
    }

    document.title = ACTIVE.name + ' — Cabinet Dentaire à ' + ACTIVE.city;
    document.getElementById('brand-name').textContent = ACTIVE.name;
    document.getElementById('hero-city').textContent = ACTIVE.city;
    document.getElementById('hero-phone').textContent = ACTIVE.phone;
    document.getElementById('stage-meta').textContent = ACTIVE.city + ' · ' + ACTIVE.address;
    document.getElementById('stage-title').textContent = ACTIVE.name;
    document.getElementById('contact-city').textContent = ACTIVE.city;
    document.getElementById('contact-name').textContent = ACTIVE.name;
    document.getElementById('contact-meta').textContent = ACTIVE.address + ' · ' + ACTIVE.phone;
    document.getElementById('footer-brand').textContent = ACTIVE.name + ' — ' + ACTIVE.city;
    document.getElementById('footer-phone').textContent = ACTIVE.phone;

    const heroSrv = SERVICES.find((s) => s.id === 'soins-famille') || SERVICES[0];
    if (heroSrv) {
      document.getElementById('hero-img').src = heroSrv.img;
      document.getElementById('hero-img').alt = ACTIVE.name;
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
        navCare: 'Soins & Spécialités', navRdv: 'Rendez-vous', navContact: 'Cabinet & Maps', ctaRdv: 'Prendre RDV',
        locPrefix: 'Cabinet Dentaire à', heroKicker: 'Soins Dentaires, Esthétique & Implantologie',
        heroTitle: 'Votre sourire entre des mains expertes à ' + ACTIVE.city,
        heroDesc: 'Plateau technique de dernière génération, protocoles d’hygiène stricts, soins sans douleur et prise de rendez-vous immédiate sur WhatsApp.',
        heroCta1: 'Prendre rendez-vous', heroCta2: 'Découvrir nos soins',
        hl1: 'Radiologie & Scanner 3D', hl2: 'Stérilisation certifiée', hl3: 'Urgences prises en charge',
        stageSub: 'Consultations sur RDV & Urgences', heroBookBtn: 'Réserver un créneau',
        kpi1: 'Pôles de soins dentaires', kpi2: 'Stérilisation autoclave classe B',
        kpi3: 'Diagnostic numérique & imagerie', kpi4: 'Confirmation RDV sur WhatsApp',
        careKicker: 'Nos Spécialités', careTitle: 'Des soins dentaires complets et rassurants', catAll: 'Tous',
        rdvKicker: 'Prise de Rendez-vous en ligne', rdvTitle: 'Choisissez votre créneau & confirmez sur WhatsApp',
        lblCare: 'Soin ou consultation souhaité', lblDate: 'Date souhaitée', lblSlot: 'Créneau horaire',
        lblName: 'Nom complet du patient *', lblPhone: 'Téléphone / WhatsApp *', lblNote: 'Précision ou urgence (optionnel)',
        sumHeading: 'Votre demande de RDV', sumCare: 'Soin', sumDuration: 'Durée estimée', sumDate: 'Date souhaitée', sumSlot: 'Créneau', sumTarif: 'À partir de',
        errMsg: "Merci d'indiquer votre nom et numéro WhatsApp.", waBtn: 'Confirmer sur WhatsApp',
        waReadyText: 'Demande prête ! Cliquez pour envoyer au cabinet :'
      },
      en: {
        navCare: 'Treatments', navRdv: 'Book Visit', navContact: 'Clinic & Maps', ctaRdv: 'Book Now',
        locPrefix: 'Dental Clinic in', heroKicker: 'Preventive Care, Aesthetics & Implantology',
        heroTitle: 'Trusted dental care for your smile in ' + ACTIVE.city,
        heroDesc: 'Digital 3D diagnostics, strict hospital-grade sterilization, gentle treatments, and instant WhatsApp appointment booking.',
        heroCta1: 'Book Appointment', heroCta2: 'View Treatments',
        hl1: '3D Digital X-Ray', hl2: 'Certified Sterilization', hl3: 'Dental Emergencies',
        stageSub: 'Scheduled Visits & Urgent Care', heroBookBtn: 'Reserve a Slot',
        kpi1: 'Dental Specialties', kpi2: 'Class-B Autoclave Hygiene',
        kpi3: 'Digital 3D Imaging', kpi4: 'Instant WhatsApp Booking',
        careKicker: 'Clinical Services', careTitle: 'Modern gentle dental treatments', catAll: 'All',
        rdvKicker: 'Online Appointment', rdvTitle: 'Pick your preferred slot & confirm via WhatsApp',
        lblCare: 'Requested Treatment', lblDate: 'Preferred Date', lblSlot: 'Time Window',
        lblName: 'Patient Full Name *', lblPhone: 'Phone / WhatsApp *', lblNote: 'Notes or urgency (optional)',
        sumHeading: 'Appointment Summary', sumCare: 'Treatment', sumDuration: 'Est. Duration', sumDate: 'Date', sumSlot: 'Time Slot', sumTarif: 'Starting from',
        errMsg: 'Please enter your name and WhatsApp number.', waBtn: 'Confirm on WhatsApp',
        waReadyText: 'Request ready! Click below to message the clinic:'
      },
      ar: {
        navCare: 'العلاجات والتخصصات', navRdv: 'حجز موعد', navContact: 'العيادة والخريطة', ctaRdv: 'احجز موعداً',
        locPrefix: 'عيادة طب الأسنان في', heroKicker: 'العلاجات الوقائية، تجميل الابتسامة وزراعة الأسنان',
        heroTitle: 'ابتسامتك بين أيدٍ خبيرة في ' + ACTIVE.city,
        heroDesc: 'أحدث التقنيات الرقمية، تعقيم طبي معتمد، علاجات بدون ألم وحجز موعد فوري مباشرة عبر واتساب.',
        heroCta1: 'احجز موعدك الآن', heroCta2: 'اكتشف العلاجات',
        hl1: 'فحص وتشخيص رقمي 3D', hl2: 'تعقيم طبي معتمد', hl3: 'استقبال الحالات المستعجلة',
        stageSub: 'مواعيد واستشارات طبية', heroBookBtn: 'اختر التوقيت',
        kpi1: 'تخصصات طبية متكاملة', kpi2: 'تعقيم أوتوكلاف طبي',
        kpi3: 'أشعة وتشخيص رقمي', kpi4: 'تأكيد الموعد عبر واتساب',
        careKicker: 'تخصصات العيادة', careTitle: 'عناية شاملة ومطمئنة لصحة أسنانك', catAll: 'الكل',
        rdvKicker: 'حجز المواعيد أونلاين', rdvTitle: 'اختر اليوم والتوقيت وأكّد عبر واتساب',
        lblCare: 'نوع العلاج المطلوب', lblDate: 'التاريخ المطلوب', lblSlot: 'الفترة الزمنية',
        lblName: 'الاسم الكامل للمريض *', lblPhone: 'الهاتف / واتساب *', lblNote: 'ملاحظات أو حالة مستعجلة (اختياري)',
        sumHeading: 'ملخص طلب الموعد', sumCare: 'العلاج', sumDuration: 'المدة التقديرية', sumDate: 'التاريخ', sumSlot: 'التوقيت', sumTarif: 'ابتداءً من',
        errMsg: 'يرجى إدخال الاسم ورقم الواتساب.', waBtn: 'تأكيد عبر واتساب',
        waReadyText: 'الطلب جاهز! اضغط لإرساله إلى العيادة:'
      }
    };

    document.querySelector('[data-i18n="heroTitle"]').textContent = I18N.fr.heroTitle;
    document.getElementById('yr').textContent = String(new Date().getFullYear());

    const careGrid = document.getElementById('care-grid');
    const careSelect = document.getElementById('care-select');
    SERVICES.forEach((srv) => {
      const card = document.createElement('article');
      card.className = 'care-card';
      card.setAttribute('data-cat', srv.category);
      card.innerHTML = \`
        <div class="care-photo"><img src="\${srv.img}" alt="\${srv.name}" referrerpolicy="no-referrer" /></div>
        <div class="care-body">
          <div class="care-meta"><strong>\${srv.category}</strong><span>·</span><span>\${srv.duration}</span></div>
          <h3 class="care-title">\${srv.name}</h3>
          <p class="care-desc">\${srv.summary}</p>
          <div class="care-foot">
            <span class="care-price tabular">Dès \${srv.priceFrom} MAD</span>
            <button type="button" class="btn btn-primary pick-care" data-id="\${srv.id}">Choisir</button>
          </div>
        </div>
      \`;
      careGrid.appendChild(card);

      const opt = document.createElement('option');
      opt.value = srv.id;
      opt.textContent = \`\${srv.name} (\${srv.duration})\`;
      careSelect.appendChild(opt);
    });

    document.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-cat');
        document.querySelectorAll('.care-card').forEach((card) => {
          card.classList.toggle('is-hidden', cat !== 'all' && card.getAttribute('data-cat') !== cat);
        });
      });
    });

    const rdvDate = document.getElementById('rdv-date');
    const rdvSlot = document.getElementById('rdv-slot');
    const tomorrow = new Date(Date.now() + 86400000);
    rdvDate.value = tomorrow.toISOString().slice(0, 10);

    function updateSummary() {
      const srv = SERVICES.find((s) => s.id === careSelect.value) || SERVICES[0];
      document.getElementById('sum-care-name').textContent = srv.name;
      document.getElementById('sum-duration').textContent = srv.duration;
      document.getElementById('sum-date').textContent = rdvDate.value || '-';
      document.getElementById('sum-slot').textContent = rdvSlot.value;
      document.getElementById('sum-price').textContent = srv.priceFrom + ' MAD';
    }

    document.querySelectorAll('.pick-care').forEach((btn) => {
      btn.addEventListener('click', () => {
        careSelect.value = btn.getAttribute('data-id');
        updateSummary();
        document.getElementById('rendez-vous').scrollIntoView({ behavior: 'smooth' });
      });
    });

    [careSelect, rdvDate, rdvSlot].forEach((el) => el.addEventListener('change', updateSummary));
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
      const name = document.getElementById('pat-name').value.trim();
      const phone = document.getElementById('pat-phone').value.trim();
      const note = document.getElementById('pat-note').value.trim();
      const err = document.getElementById('form-err');
      if (!name || !phone) {
        err.style.display = 'block';
        return;
      }
      err.style.display = 'none';
      const srv = SERVICES.find((s) => s.id === careSelect.value) || SERVICES[0];
      const msg = \`Salam \${ACTIVE.name}, je souhaite prendre un rendez-vous :\\n- Soin : \${srv.name}\\n- Date souhaitée : \${rdvDate.value}\\n- Créneau : \${rdvSlot.value}\\n- Patient : \${name}\\n- Tél : \${phone}\${note ? '\\n- Note : ' + note : ''}\`;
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

export function generateDentalDashboardHubHtml(leads: LeadRecord[]): string {
  const items = buildDentalClinicSeedList(leads);
  const cities = Array.from(new Set(items.map((i) => i.city)));

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dashboard Dentistes — ${items.length} Cabinets Dentaires</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #091118;
      --surface: #101C26;
      --ink: #F8FAFC;
      --muted: #94A3B8;
      --line: rgba(255,255,255,0.09);
      --accent: #14B8A6;
      --ease: cubic-bezier(0.16, 1, 0.3, 1);
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg); color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased;
    }
    h1, h2, .font-display { font-family: 'Outfit', sans-serif; letter-spacing: -0.02em; }
    .tabular { font-variant-numeric: tabular-nums; }
    a { color: inherit; text-decoration: none; }
    button, input { font: inherit; color: inherit; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }

    header {
      position: sticky; top: 0; z-index: 30;
      background: rgba(9, 17, 24, 0.92); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .topbar {
      display: flex; align-items: center; justify-content: space-between;
      gap: 20px; min-height: 64px; flex-wrap: wrap;
    }
    .brand { font-family: 'Outfit', sans-serif; font-weight: 800; font-size: 1.08rem; white-space: nowrap; }
    .search-box {
      flex: 1; max-width: 340px; min-width: 210px;
      background: var(--surface); border: 1px solid var(--line); border-radius: 10px;
      padding: 8px 14px; font-size: 0.88rem;
    }
    .search-box:focus { outline: 2px solid var(--accent); border-color: transparent; }

    .hero { padding: 36px 0 24px; border-bottom: 1px solid var(--line); }
    .hero h1 { font-size: clamp(1.75rem, 3vw, 2.5rem); font-weight: 800; margin-bottom: 8px; }
    .hero p { color: var(--muted); max-width: 66ch; font-size: 0.95rem; }

    .city-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 20px; }
    .city-btn {
      background: var(--surface); border: 1px solid var(--line); color: var(--muted);
      padding: 7px 14px; border-radius: 9px; font-size: 0.82rem; font-weight: 700; cursor: pointer;
    }
    .city-btn.active, .city-btn:hover { background: var(--accent); color: #091118; border-color: var(--accent); }

    .grid {
      padding: 28px 0 56px;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(305px, 1fr)); gap: 18px;
    }
    .card {
      background: var(--surface); border: 1px solid var(--line); border-radius: 16px;
      padding: 18px; display: flex; flex-direction: column; gap: 12px;
      transition: transform 0.2s var(--ease), border-color 0.2s var(--ease);
    }
    .card:hover { transform: translateY(-3px); border-color: rgba(20, 184, 166, 0.55); }
    .card-top { display: flex; align-items: center; gap: 12px; }
    .crest {
      width: 42px; height: 42px; border-radius: 10px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 0.9rem;
    }
    .card-title { font-size: 1.08rem; font-weight: 800; line-height: 1.2; }
    .card-meta { font-size: 0.8rem; color: var(--muted); margin-top: 2px; }
    .note { font-size: 0.78rem; color: #5EEAD4; }
    .actions { display: flex; gap: 8px; margin-top: auto; padding-top: 6px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      min-height: 38px; padding: 8px 14px; border-radius: 9px; font-size: 0.82rem; font-weight: 700;
      cursor: pointer; border: 1px solid transparent; white-space: nowrap;
    }
    .btn-open { flex: 1; background: var(--accent); color: #091118; }
    .btn-copy { background: rgba(255,255,255,0.06); border-color: var(--line); color: var(--ink); }
    .btn-copy:hover { border-color: var(--accent); }
  </style>
</head>
<body>
  <header>
    <div class="container topbar">
      <div class="brand">Dashboard Dentistes (${items.length})</div>
      <input type="search" id="search" class="search-box" placeholder="Rechercher cabinet, docteur, ville ou numéro..." />
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <h1>Tous les cabinets dentaires (Pack Léger 8 fichiers)</h1>
      <p>Cliquez sur un cabinet pour ouvrir son site avec les 6 pôles de soins partagés (<code>dental/</code>) et la prise de rendez-vous WhatsApp. Le bouton <strong>Copier Pitch</strong> copie automatiquement le message English + Darija avec le vrai lien.</p>
      <div class="city-tabs" id="city-tabs">
        <button type="button" class="city-btn active" data-city="all">Tous (${items.length})</button>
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
    const CLINICS = ${JSON.stringify(items)};
    const grid = document.getElementById('cards-grid');
    let activeCity = 'all';

    function getBaseUrl() {
      const raw = window.location.href.split('#')[0].split('?')[0].replace(/index\\.html$/, '');
      return raw.endsWith('/') ? raw : raw + '/';
    }

    function renderCards() {
      const q = document.getElementById('search').value.trim().toLowerCase();
      grid.innerHTML = '';
      CLINICS.forEach((c) => {
        const matchCity = activeCity === 'all' || c.city === activeCity;
        const matchSearch = !q || c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q) || c.address.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
        if (!matchCity || !matchSearch) return;

        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = \`
          <div class="card-top">
            <div class="crest" style="background:\${c.secondary};color:\${c.primary};border:2px solid \${c.primary};">\${c.initials}</div>
            <div>
              <h2 class="card-title">\${c.name}</h2>
              <div class="card-meta tabular">\${c.city} · \${c.phone}\${c.igHandle ? ' · ' + c.igHandle : ''}</div>
            </div>
          </div>
          \${c.notes ? \`<div class="note">\${c.notes}</div>\` : ''}
          <div class="actions">
            <a href="./site.html?c=\${encodeURIComponent(c.slug)}" target="_blank" rel="noopener noreferrer" class="btn btn-open">Ouvrir le site ↗</a>
            <button type="button" class="btn btn-copy" data-slug="\${c.slug}">Copier Pitch</button>
          </div>
        \`;
        card.querySelector('.btn-copy').addEventListener('click', (e) => {
          const url = getBaseUrl() + 'site.html?c=' + encodeURIComponent(c.slug);
          const msg = \`Salam \${c.name} team! Hope the clinic is doing great.\\n\\nAlready gadit likom had l-preview dyal site web khass b \${c.name} (\${c.city}) fih les spécialités (implantologie, blanchiment, orthodontie...) + prise de rendez-vous directe f WhatsApp:\\n\${url}\\n\\nPaiement merra wehda (bla frais mensuels) o n-9dro n-bdlo fih les photos o les tarifs dyalkom f 10 minutes. Goulo liya ra2ykom!\`;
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

export async function buildDentalClientZipBlob(
  lead: LeadRecord,
  services: DentalService[],
): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip();
  const assets = zip.folder('assets');
  const activeServices = services.filter((s) => s.enabled);
  const usedServices = activeServices.length > 0 ? activeServices : services.slice(0, 4);

  if (assets) {
    await Promise.all(
      usedServices.map(async (srv) => {
        const res = await fetch(srv.imagePath);
        if (res.ok) {
          const blob = await res.blob();
          assets.file(srv.zipAssetName, blob);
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
      // Fallback to crisp inline monogram crest
    }
  }

  zip.file(
    'index.html',
    generateDentalSiteHtml(lead, usedServices, {
      previewMode: false,
      zipLogoFileName,
    }),
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  return {
    blob,
    filename: `${slugifyBrand(lead.name)}.zip`,
  };
}

export async function buildDentalDashboardHubZipBlob(
  leads: LeadRecord[],
  services: DentalService[],
): Promise<{ blob: Blob; filename: string }> {
  const rootZip = new JSZip();
  const activeServices = services.filter((s) => s.enabled);
  const usedServices = activeServices.length > 0 ? activeServices : services.slice(0, 4);

  // 1. Single shared dental folder ONCE at root (6 files)
  const dentalFolder = rootZip.folder('dental');
  if (dentalFolder) {
    await Promise.all(
      usedServices.map(async (srv) => {
        const res = await fetch(srv.imagePath);
        if (res.ok) {
          const blob = await res.blob();
          dentalFolder.file(srv.zipAssetName, blob);
        }
      }),
    );
  }

  // 2. Optional custom raster logos only for clinics with custom images
  const logoFilesBySlug: Record<string, string> = {};
  const usedSlugs = new Map<string, number>();
  for (const lead of leads) {
    const base = slugifyBrand(lead.name);
    const count = usedSlugs.get(base) || 0;
    usedSlugs.set(base, count + 1);
    const slug = count === 0 ? base : `${base}-${count + 1}`;
    const hasCustomRaster =
      lead.logoPreviewUrl && !lead.logoPreviewUrl.startsWith('data:image/svg+xml');
    if (hasCustomRaster && dentalFolder) {
      try {
        const res = await fetch(lead.logoPreviewUrl);
        if (res.ok) {
          const blob = await res.blob();
          const ext = extensionFromMime(blob.type || lead.logoMimeType || 'image/png');
          const logoFile = `logo-${slug}.${ext}`;
          dentalFolder.file(logoFile, blob);
          logoFilesBySlug[slug] = `dental/${logoFile}`;
        }
      } catch {
        // Fallback to inline SVG crest
      }
    }
  }

  // 3. Root index.html (Dashboard) + site.html (Dynamic renderer for all 36 clinics)
  rootZip.file('index.html', generateDentalDashboardHubHtml(leads));
  rootZip.file('site.html', generateDentalMultiSiteHtml(leads, usedServices, logoFilesBySlug));

  const blob = await rootZip.generateAsync({ type: 'blob' });
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    blob,
    filename: `dashboard-dentistes-${stamp}.zip`,
  };
}
