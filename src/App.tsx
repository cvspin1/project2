import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Menu,
  Monitor,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AddLeadsModal } from './components/AddLeadsModal';
import { CLIENT_BATCH_37 } from './data/clientBatch37';
import { DEFAULT_DENTAL_SERVICES } from './data/defaultDentalServices';
import { DEFAULT_FLEET } from './data/defaultFleet';
import { DENTAL_BATCH_36 } from './data/dentalBatch36';
import {
  DentalService,
  FleetVehicle,
  LeadRecord,
  NicheType,
  TemplateStyle,
} from './types/factory';
import {
  buildProxyLogoUrl,
  extractColorsFromImageSrc,
  normalizeMoroccanPhone,
} from './utils/colorExtractor';
import { parseCsvToLeads } from './utils/csvParser';
import {
  buildDentalClientZipBlob,
  buildDentalDashboardHubZipBlob,
  generateDentalSiteHtml,
} from './utils/dentalSiteGenerator';
import { buildEnglishDarijaPitch } from './utils/pitchGenerator';
import {
  buildClientZipBlob,
  buildDashboardHubZipBlob,
  generateRentalSiteHtml,
} from './utils/siteGenerator';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [activeNiche, setActiveNiche] = useState<NicheType>('dental');
  const [rentalLeads, setRentalLeads] = useState<LeadRecord[]>(CLIENT_BATCH_37);
  const [dentalLeads, setDentalLeads] = useState<LeadRecord[]>(DENTAL_BATCH_36);
  const [activeRentalId, setActiveRentalId] = useState<string>(CLIENT_BATCH_37[0].id);
  const [activeDentalId, setActiveDentalId] = useState<string>(DENTAL_BATCH_36[0].id);

  const [fleet, setFleet] = useState<FleetVehicle[]>(DEFAULT_FLEET);
  const [dentalServices, setDentalServices] = useState<DentalService[]>(DEFAULT_DENTAL_SERVICES);

  const isDental = activeNiche === 'dental';
  const leads = isDental ? dentalLeads : rentalLeads;
  const setLeads = isDental ? setDentalLeads : setRentalLeads;
  const activeLeadId = isDental ? activeDentalId : activeRentalId;
  const setActiveLeadId = isDental ? setActiveDentalId : setActiveRentalId;

  const [filterMode, setFilterMode] = useState<'no-site' | 'all'>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [pitchMode, setPitchMode] = useState<'full' | 'audio'>('full');
  const [copiedPitch, setCopiedPitch] = useState(false);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [customLiveLink, setCustomLiveLink] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string>('');
  const csvInputRef = useRef<HTMLInputElement>(null);

  const availableCities = useMemo(
    () => Array.from(new Set(leads.map((l) => l.city).filter(Boolean))),
    [leads],
  );

  const visibleLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (filterMode === 'no-site' && lead.websiteStatus === 'has-website') return false;
      if (cityFilter !== 'all' && lead.city !== cityFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.city.toLowerCase().includes(q) ||
        lead.phoneRaw.toLowerCase().includes(q)
      );
    });
  }, [leads, filterMode, cityFilter, searchQuery]);

  const activeLead = useMemo(
    () => leads.find((l) => l.id === activeLeadId) || visibleLeads[0] || leads[0] || null,
    [leads, visibleLeads, activeLeadId],
  );

  useEffect(() => {
    if (activeLead) {
      setLogoUrlInput(activeLead.logoSourceUrl || '');
      setCustomLiveLink('');
    }
  }, [activeLead?.id]);

  // Automatically extract logo colors for newly imported leads with remote logo URLs
  useEffect(() => {
    const pending = leads.filter((l) => l.logoStatus === 'idle' && l.logoPreviewUrl);
    if (pending.length === 0) return;

    let cancelled = false;
    (async () => {
      for (const item of pending) {
        if (cancelled) break;
        setLeads((prev) =>
          prev.map((l) => (l.id === item.id ? { ...l, logoStatus: 'loading' } : l)),
        );
        try {
          const colors = await extractColorsFromImageSrc(item.logoPreviewUrl);
          if (!cancelled) {
            setLeads((prev) =>
              prev.map((l) =>
                l.id === item.id
                  ? {
                      ...l,
                      primaryColor: colors.primary,
                      secondaryColor: colors.secondary,
                      themeMode: colors.suggestedTheme,
                      logoStatus: 'ready',
                    }
                  : l,
              ),
            );
          }
        } catch {
          if (!cancelled) {
            setLeads((prev) =>
              prev.map((l) => (l.id === item.id ? { ...l, logoStatus: 'error' } : l)),
            );
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [leads]);

  const stats = useMemo(() => {
    const total = leads.length;
    const hot = leads.filter((l) => l.websiteStatus !== 'has-website').length;
    const logosReady = leads.filter((l) => l.logoStatus === 'ready').length;
    const selectedCount = leads.filter((l) => l.selected).length;
    return { total, hot, logosReady, selectedCount };
  }, [leads]);

  const previewHtml = useMemo(() => {
    if (!activeLead) return '';
    return isDental
      ? generateDentalSiteHtml(activeLead, dentalServices, { previewMode: true })
      : generateRentalSiteHtml(activeLead, fleet, { previewMode: true });
  }, [activeLead, isDental, dentalServices, fleet]);

  const pitchBundle = useMemo(() => {
    if (!activeLead) return { fullMessage: '', shortPostAudio: '' };
    const linkText = customLiveLink.trim() || '[LIEN DYAL L-SITE]';
    return buildEnglishDarijaPitch(activeLead, linkText, activeNiche);
  }, [activeLead, customLiveLink, activeNiche]);

  const updateLead = (id: string, patch: Partial<LeadRecord>) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleCsvFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const parsed = parseCsvToLeads(reader.result);
      if (parsed.length === 0) {
        setStatusNotice('Aucune ligne valide trouvée dans ce fichier CSV.');
        return;
      }
      setLeads(parsed);
      setActiveLeadId(parsed[0].id);
      const hotCount = parsed.filter((l) => l.websiteStatus !== 'has-website').length;
      setStatusNotice(
        `${parsed.length} agences importées (${hotCount} sans site web). Extraction automatique des logos en cours.`,
      );
      setMobileSidebarOpen(false);
    };
    reader.readAsText(file);
  };

  const handleDropCsv = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleCsvFile(file);
  };

  const handleExtractActiveLogoUrl = async () => {
    if (!activeLead || !logoUrlInput.trim()) return;
    const proxied = buildProxyLogoUrl(logoUrlInput.trim());
    updateLead(activeLead.id, {
      logoSourceUrl: logoUrlInput.trim(),
      logoPreviewUrl: proxied,
      logoStatus: 'loading',
    });
    try {
      const colors = await extractColorsFromImageSrc(proxied);
      updateLead(activeLead.id, {
        logoPreviewUrl: proxied,
        primaryColor: colors.primary,
        secondaryColor: colors.secondary,
        themeMode: colors.suggestedTheme,
        logoStatus: 'ready',
      });
      setStatusNotice(`Couleurs extraites du logo de ${activeLead.name} (${colors.primary}).`);
    } catch {
      updateLead(activeLead.id, { logoPreviewUrl: '', logoStatus: 'error' });
      setStatusNotice('Impossible de charger ce lien logo. Utilisez un fichier PNG/JPG local.');
    }
  };

  const handleUploadActiveLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeLead) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      updateLead(activeLead.id, {
        logoPreviewUrl: dataUrl,
        logoMimeType: file.type || 'image/png',
        logoStatus: 'loading',
      });
      try {
        const colors = await extractColorsFromImageSrc(dataUrl);
        updateLead(activeLead.id, {
          logoPreviewUrl: dataUrl,
          logoMimeType: file.type || 'image/png',
          primaryColor: colors.primary,
          secondaryColor: colors.secondary,
          themeMode: colors.suggestedTheme,
          logoStatus: 'ready',
        });
        setStatusNotice(`Logo chargé et palette adaptée pour ${activeLead.name}.`);
      } catch {
        updateLead(activeLead.id, { logoStatus: 'error' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadSingleZip = async (lead: LeadRecord) => {
    setBusyAction(`zip-${lead.id}`);
    try {
      const { blob, filename } = isDental
        ? await buildDentalClientZipBlob(lead, dentalServices)
        : await buildClientZipBlob(lead, fleet);
      triggerBlobDownload(blob, filename);
      setStatusNotice(`ZIP propre généré : ${filename}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadDashboardZip = async () => {
    const targets = leads.filter((l) => l.selected);
    if (targets.length === 0) {
      setStatusNotice(
        isDental
          ? 'Cochez au moins un cabinet pour générer le Dashboard ZIP.'
          : 'Cochez au moins une agence pour générer le Dashboard ZIP.',
      );
      return;
    }
    setBusyAction('batch-zip');
    try {
      const { blob, filename } = isDental
        ? await buildDentalDashboardHubZipBlob(targets, dentalServices)
        : await buildDashboardHubZipBlob(targets, fleet);
      triggerBlobDownload(blob, filename);
      setStatusNotice(
        isDental
          ? `ZIP Dentistes prêt (8 fichiers · 1 dossier dental/ pour ${targets.length} cabinets) : ${filename}`
          : `ZIP Locations prêt (12 fichiers · 1 dossier fleet/ pour ${targets.length} agences) : ${filename}`,
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyPitch = async () => {
    const text = pitchMode === 'full' ? pitchBundle.fullMessage : pitchBundle.shortPostAudio;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 1800);
    } catch {
      setStatusNotice('Sélectionnez le texte et copiez-le avec Ctrl+C.');
    }
  };

  const allVisibleSelected =
    visibleLeads.length > 0 && visibleLeads.every((l) => l.selected);

  const toggleSelectAllVisible = () => {
    const visibleSet = new Set(visibleLeads.map((l) => l.id));
    const targetVal = !allVisibleSelected;
    setLeads((prev) =>
      prev.map((l) => (visibleSet.has(l.id) ? { ...l, selected: targetVal } : l)),
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-5">
      <div className="flex items-center justify-between">
        <span className="font-display text-lg font-extrabold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
          FleetSite Factory
        </span>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-400 lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Niche Switcher (Separated Services & ZIPs) */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-400">Service / Niche</div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveNiche('dental');
              setCityFilter('all');
              setSearchQuery('');
              setStatusNotice('Service Dentistes (36) actif — ZIP indépendant.');
            }}
            className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
              isDental ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Dentistes ({dentalLeads.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveNiche('car-rental');
              setCityFilter('all');
              setSearchQuery('');
              setStatusNotice('Service Location Voitures (37) actif — ZIP indépendant.');
            }}
            className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
              !isDental ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Location ({rentalLeads.length})
          </button>
        </div>
      </div>

      {/* Import CSV */}
      <div className="space-y-2.5 border-t border-slate-800 pt-4">
        <div className="text-xs font-semibold text-slate-400">Import Google Maps / Apify</div>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropCsv}
          className="rounded-xl border border-dashed border-slate-700 bg-slate-900/70 p-4 text-center transition-colors hover:border-amber-500/70"
        >
          <FileSpreadsheet className="mx-auto mb-2 h-5 w-5 text-amber-400" />
          <p className="mb-3 text-xs text-slate-400">
            Glissez votre export <code>.csv</code> ici
          </p>
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="w-full rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            Importer un CSV
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleCsvFile(f);
              e.target.value = '';
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setModalOpen(true);
              setMobileSidebarOpen(false);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-500 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ajouter</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isDental) {
                setDentalLeads(DENTAL_BATCH_36);
                setActiveDentalId(DENTAL_BATCH_36[0].id);
                setStatusNotice('Lot des 36 cabinets dentaires rechargé.');
              } else {
                setRentalLeads(CLIENT_BATCH_37);
                setActiveRentalId(CLIENT_BATCH_37[0].id);
                setStatusNotice('Lot des 37 agences rechargé.');
              }
              setCityFilter('all');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-700 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isDental ? 'Lot 36' : 'Lot 37'}</span>
          </button>
        </div>
      </div>

      {/* Filter Leads */}
      <div className="space-y-2 border-t border-slate-800 pt-5">
        <div className="text-xs font-semibold text-slate-400">Filtre prospects</div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setFilterMode('no-site')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'no-site'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Sans site
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Tous ({leads.length})
          </button>
        </div>

        <div className="pt-2">
          <div className="mb-1.5 text-xs font-semibold text-slate-400">Ville</div>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
          >
            <option value="all">Toutes les villes ({leads.length})</option>
            {availableCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Standard Catalog Configuration */}
      <div className="space-y-3 border-t border-slate-800 pt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">
            {isDental ? 'Soins dentaires (6 photos)' : 'Flotte standard (10 photos)'}
          </span>
        </div>
        <div className="space-y-2">
          {isDental
            ? dentalServices.map((srv) => (
                <div
                  key={srv.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-2"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={srv.enabled}
                      onChange={(e) =>
                        setDentalServices((prev) =>
                          prev.map((s) =>
                            s.id === srv.id ? { ...s, enabled: e.target.checked } : s,
                          ),
                        )
                      }
                      className="h-4 w-4 rounded accent-teal-500 shrink-0"
                    />
                    <span className="truncate text-xs font-medium text-slate-200">{srv.name}</span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min={100}
                      step={50}
                      value={srv.priceFrom}
                      onChange={(e) => {
                        const val = Math.max(100, Number(e.target.value) || 100);
                        setDentalServices((prev) =>
                          prev.map((s) => (s.id === srv.id ? { ...s, priceFrom: val } : s)),
                        );
                      }}
                      className="font-mono-tabular w-14 rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-right text-xs text-teal-400 focus:border-teal-500 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-500">MAD</span>
                  </div>
                </div>
              ))
            : fleet.map((car) => (
                <div
                  key={car.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-2"
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={car.enabled}
                      onChange={(e) =>
                        setFleet((prev) =>
                          prev.map((v) =>
                            v.id === car.id ? { ...v, enabled: e.target.checked } : v,
                          ),
                        )
                      }
                      className="h-4 w-4 rounded accent-amber-500 shrink-0"
                    />
                    <span className="truncate text-xs font-medium text-slate-200">{car.name}</span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min={100}
                      step={10}
                      value={car.pricePerDay}
                      onChange={(e) => {
                        const val = Math.max(100, Number(e.target.value) || 100);
                        setFleet((prev) =>
                          prev.map((v) =>
                            v.id === car.id ? { ...v, pricePerDay: val } : v,
                          ),
                        );
                      }}
                      className="font-mono-tabular w-14 rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-right text-xs text-amber-400 focus:border-amber-500 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-500">MAD</span>
                  </div>
                </div>
              ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[270px] shrink-0 border-r border-slate-800 bg-slate-950 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[280px] border-r border-slate-800 bg-slate-950">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-950/90 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 lg:hidden shrink-0"
              aria-label="Menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="truncate text-sm font-semibold text-slate-400">
              <span>Lead Factory</span>
              <span className="mx-2 text-slate-600">/</span>
              <span className="text-slate-100">
                {isDental ? 'Cabinets Dentaires (Service Indépendant)' : 'Location de Voitures'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setLeads([]);
                setStatusNotice('Liste vidée. Importez un nouveau CSV ou rechargez le lot.');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:text-slate-100 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Vider</span>
            </button>
            <button
              type="button"
              disabled={stats.selectedCount === 0 || busyAction === 'batch-zip'}
              onClick={handleDownloadDashboardZip}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50 whitespace-nowrap shrink-0 ${
                isDental ? 'bg-teal-500 hover:bg-teal-400' : 'bg-amber-500 hover:bg-amber-400'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {busyAction === 'batch-zip'
                  ? 'Génération ZIP...'
                  : isDental
                    ? `ZIP Dentistes (${stats.selectedCount})`
                    : `Dashboard 1-ZIP (${stats.selectedCount})`}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {statusNotice && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-200">
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice('')}
                className="text-slate-400 hover:text-slate-100"
                aria-label="Fermer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* 4-Column Flat KPI Strip */}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3.5">
              <div className="font-mono-tabular text-2xl font-bold text-slate-100">{stats.total}</div>
              <div className="text-xs text-slate-400">
                {isDental ? 'Cabinets chargés' : 'Agences chargées'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3.5">
              <div className="font-mono-tabular text-2xl font-bold text-emerald-400">{stats.hot}</div>
              <div className="text-xs text-slate-400">Sans site web (prioritaires)</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3.5">
              <div className="font-mono-tabular text-2xl font-bold text-amber-400">{stats.logosReady}</div>
              <div className="text-xs text-slate-400">Logos & couleurs extraits</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3.5">
              <div className="font-mono-tabular text-2xl font-bold text-slate-100">{stats.selectedCount}</div>
              <div className="text-xs text-slate-400">Prêts pour export ZIP</div>
            </div>
          </div>

          {/* Main Split: Lead Table + Live Preview & Pitch */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.05fr_1fr]">
            {/* Left: Lead Queue Table */}
            <section className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isDental
                        ? 'Rechercher cabinet, docteur, ville ou téléphone...'
                        : 'Rechercher agence, ville ou téléphone...'
                    }
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 py-1.5 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isDental ? 'Nouveau cabinet' : 'Nouvelle agence'}</span>
                </button>
              </div>

              {visibleLeads.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                  <FileSpreadsheet className="mb-3 h-8 w-8 text-slate-600" />
                  <h3 className="font-display text-base font-bold text-slate-200">
                    {isDental ? 'Aucun cabinet à afficher' : 'Aucune agence à afficher'}
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-slate-400">
                    Importez un export CSV Google Maps ou ajoutez un prospect manuellement pour générer son site ZIP.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
                  >
                    {isDental ? 'Ajouter un cabinet' : 'Ajouter une agence'}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="w-9 px-3 py-2.5">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            className="h-4 w-4 rounded accent-amber-500"
                            aria-label="Tout sélectionner"
                          />
                        </th>
                        <th className="px-3 py-2.5 font-semibold">
                          {isDental ? 'Cabinet & Logo' : 'Agence & Logo'}
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Couleurs</th>
                        <th className="px-3 py-2.5 font-semibold">Statut Web</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {visibleLeads.map((lead) => {
                        const isActive = activeLead?.id === lead.id;
                        return (
                          <tr
                            key={lead.id}
                            onClick={() => setActiveLeadId(lead.id)}
                            className={`cursor-pointer transition-colors ${
                              isActive ? 'bg-slate-800/70' : 'hover:bg-slate-900/80'
                            }`}
                          >
                            <td
                              className="px-3 py-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={lead.selected}
                                onChange={(e) => updateLead(lead.id, { selected: e.target.checked })}
                                className="h-4 w-4 rounded accent-amber-500"
                                aria-label={`Sélectionner ${lead.name}`}
                              />
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2.5">
                                {lead.logoPreviewUrl ? (
                                  <img
                                    src={lead.logoPreviewUrl}
                                    alt={lead.name}
                                    referrerPolicy="no-referrer"
                                    className="h-8 w-8 rounded-md border border-slate-700 object-cover shrink-0"
                                  />
                                ) : (
                                  <div
                                    className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 text-[11px] font-bold shrink-0"
                                    style={{
                                      background: lead.secondaryColor,
                                      color: lead.primaryColor,
                                    }}
                                  >
                                    {lead.name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="truncate font-semibold text-slate-100 max-w-[180px]">
                                    {lead.name}
                                  </div>
                                  <div className="font-mono-tabular truncate text-[11px] text-slate-400">
                                    {lead.city} · {lead.phoneRaw}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td
                              className="px-3 py-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color"
                                  value={lead.primaryColor}
                                  onChange={(e) =>
                                    updateLead(lead.id, { primaryColor: e.target.value })
                                  }
                                  title="Couleur principale"
                                  className="h-6 w-6 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                                />
                                <input
                                  type="color"
                                  value={lead.secondaryColor}
                                  onChange={(e) =>
                                    updateLead(lead.id, { secondaryColor: e.target.value })
                                  }
                                  title="Couleur secondaire"
                                  className="h-6 w-6 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {lead.websiteStatus === 'no-website' && (
                                <span className="font-semibold text-emerald-400">Sans site</span>
                              )}
                              {lead.websiteStatus === 'social-only' && (
                                <span className="font-semibold text-amber-400">Réseaux seuls</span>
                              )}
                              {lead.websiteStatus === 'has-website' && (
                                <span className="text-slate-400">Site existant</span>
                              )}
                            </td>
                            <td
                              className="px-3 py-2.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={busyAction === `zip-${lead.id}`}
                                onClick={() => handleDownloadSingleZip(lead)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:border-amber-500 hover:text-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                <Download className="h-3 w-3" />
                                <span>ZIP</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Right: Live Preview + Logo Studio + Pitch */}
            <section className="flex flex-col gap-5">
              {activeLead ? (
                <>
                  {/* Logo & Palette Controls */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div className="min-w-0">
                        <h2 className="font-display truncate text-base font-bold text-slate-100">
                          {activeLead.name}
                        </h2>
                        <div className="text-xs text-slate-400">
                          {activeLead.city} · {activeLead.phoneRaw}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex rounded-lg bg-slate-950 p-0.5">
                          <button
                            type="button"
                            onClick={() => setPreviewDevice('desktop')}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                              previewDevice === 'desktop'
                                ? 'bg-slate-800 text-slate-100'
                                : 'text-slate-400'
                            }`}
                          >
                            <Monitor className="h-3.5 w-3.5" />
                            <span>PC</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewDevice('mobile')}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                              previewDevice === 'mobile'
                                ? 'bg-slate-800 text-slate-100'
                                : 'text-slate-400'
                            }`}
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                            <span>Mobile</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingleZip(activeLead)}
                          disabled={busyAction === `zip-${activeLead.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Télécharger .zip</span>
                        </button>
                      </div>
                    </div>

                    {/* Logo URL / File Extraction Row */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={logoUrlInput}
                          onChange={(e) => setLogoUrlInput(e.target.value)}
                          placeholder="Lien logo (https://...) pour extraire les couleurs"
                          className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleExtractActiveLogoUrl}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500 whitespace-nowrap shrink-0"
                        >
                          <Palette className="h-3.5 w-3.5 text-amber-400" />
                          <span>Extraire</span>
                        </button>
                      </div>
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500 whitespace-nowrap shrink-0">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Logo local</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadActiveLogoFile}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Fine-tune controls */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Ville
                        </label>
                        <input
                          type="text"
                          value={activeLead.city}
                          onChange={(e) => updateLead(activeLead.id, { city: e.target.value })}
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          WhatsApp
                        </label>
                        <input
                          type="text"
                          value={activeLead.phoneRaw}
                          onChange={(e) => {
                            const norm = normalizeMoroccanPhone(e.target.value);
                            updateLead(activeLead.id, {
                              phoneRaw: e.target.value,
                              whatsappDigits: norm.digits,
                            });
                          }}
                          className="font-mono-tabular w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Style & Typo
                        </label>
                        <select
                          value={activeLead.templateStyle || 'editorial-dark'}
                          onChange={(e) =>
                            updateLead(activeLead.id, {
                              templateStyle: e.target.value as TemplateStyle,
                            })
                          }
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                        >
                          <option value="editorial-dark">Éditorial</option>
                          <option value="daylight-clean">Lumineux</option>
                          <option value="luxury-serif">Luxe Serif</option>
                          <option value="athletic-bold">Sport Bold</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Couleurs Logo
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={activeLead.primaryColor}
                            onChange={(e) =>
                              updateLead(activeLead.id, { primaryColor: e.target.value })
                            }
                            className="h-8 w-full cursor-pointer rounded border border-slate-800 bg-slate-950 p-0.5"
                          />
                          <input
                            type="color"
                            value={activeLead.secondaryColor}
                            onChange={(e) =>
                              updateLead(activeLead.id, { secondaryColor: e.target.value })
                            }
                            className="h-8 w-full cursor-pointer rounded border border-slate-800 bg-slate-950 p-0.5"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                          Fond du site
                        </label>
                        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950 p-0.5">
                          <button
                            type="button"
                            onClick={() => updateLead(activeLead.id, { themeMode: 'dark' })}
                            className={`rounded-md py-1 text-xs font-semibold ${
                              activeLead.themeMode === 'dark'
                                ? 'bg-slate-800 text-slate-100'
                                : 'text-slate-400'
                            }`}
                          >
                            Dark
                          </button>
                          <button
                            type="button"
                            onClick={() => updateLead(activeLead.id, { themeMode: 'light' })}
                            className={`rounded-md py-1 text-xs font-semibold ${
                              activeLead.themeMode === 'light'
                                ? 'bg-slate-800 text-slate-100'
                                : 'text-slate-400'
                            }`}
                          >
                            Clair
                          </button>
                        </div>
                      </div>
                    </div>
                    {activeLead.notes && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">
                        {activeLead.notes}
                      </div>
                    )}
                  </div>

                  {/* Live Rendered Website Iframe */}
                  <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
                      <span>Aperçu en direct du site ZIP généré</span>
                      <a
                        href={activeLead.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-amber-400 hover:underline"
                      >
                        <span>Fiche Maps</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="flex justify-center bg-slate-950 p-2">
                      <iframe
                        title={`Preview ${activeLead.name}`}
                        srcDoc={previewHtml}
                        className={`h-[430px] rounded-xl border border-slate-800 bg-slate-950 transition-all ${
                          previewDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                        }`}
                      />
                    </div>
                  </div>

                  {/* English + Darija Pitch Box */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-1 rounded-lg bg-slate-950 p-0.5">
                        <button
                          type="button"
                          onClick={() => setPitchMode('full')}
                          className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                            pitchMode === 'full'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          Message WhatsApp / DM
                        </button>
                        <button
                          type="button"
                          onClick={() => setPitchMode('audio')}
                          className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap ${
                            pitchMode === 'audio'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          Court (après audio)
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPitch}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-amber-500 whitespace-nowrap shrink-0"
                      >
                        {copiedPitch ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span>Copié</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copier le message</span>
                          </>
                        )}
                      </button>
                    </div>

                    <input
                      type="url"
                      value={customLiveLink}
                      onChange={(e) => setCustomLiveLink(e.target.value)}
                      placeholder={
                        isDental
                          ? 'Collez ici le lien GitHub Pages / Netlify (ex: https://cvspin1.github.io/dentistes/site.html?c=centre-dentaire-elfaid)'
                          : 'Collez ici le lien GitHub Pages / Netlify après upload (ex: https://cvspin1.github.io/locations/site.html?c=jazz-car)'
                      }
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />

                    <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-3 font-sans text-xs leading-relaxed text-slate-200">
                      {pitchMode === 'full' ? pitchBundle.fullMessage : pitchBundle.shortPostAudio}
                    </pre>
                  </div>
                </>
              ) : (
                <div className="flex h-full min-h-[380px] items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
                  {isDental
                    ? 'Sélectionnez un cabinet dentaire dans la liste pour prévisualiser son site et télécharger son fichier ZIP.'
                    : 'Sélectionnez une agence dans la liste pour prévisualiser son site et télécharger son fichier ZIP.'}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      <AddLeadsModal
        open={modalOpen}
        niche={activeNiche}
        onClose={() => setModalOpen(false)}
        onAddLeads={(newLeads) => {
          setLeads((prev) => [...newLeads, ...prev]);
          if (newLeads[0]) setActiveLeadId(newLeads[0].id);
          setStatusNotice(
            `${newLeads.length} ${isDental ? 'cabinet(s)' : 'agence(s)'} ajouté(s).`,
          );
        }}
      />
    </div>
  );
}
