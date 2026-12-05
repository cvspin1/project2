import React, { useState } from 'react';
import { X, Upload, Plus } from 'lucide-react';
import { LeadRecord, NicheType } from '../types/factory';
import {
  buildProxyLogoUrl,
  extractColorsFromImageSrc,
  normalizeMoroccanPhone,
} from '../utils/colorExtractor';
import { parseQuickBatchLines } from '../utils/csvParser';

interface AddLeadsModalProps {
  open: boolean;
  niche?: NicheType;
  onClose: () => void;
  onAddLeads: (newLeads: LeadRecord[]) => void;
}

export const AddLeadsModal: React.FC<AddLeadsModalProps> = ({
  open,
  niche = 'car-rental',
  onClose,
  onAddLeads,
}) => {
  const isDental = niche === 'dental';
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Casablanca');
  const [address, setAddress] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [localLogoData, setLocalLogoData] = useState<{ url: string; mime: string } | null>(null);
  const [batchText, setBatchText] = useState(
    isDental
      ? 'Centre Dentaire Elfaid | +212 6 60 67 68 44 | Casablanca\nGauthier Smile Care | +212 6 94 43 71 95 | Casablanca'
      : 'Jazz Car | +212 6 73 08 17 09 | Casablanca\nDrive Express | 0661223344 | Rabat',
  );
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleLocalLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLocalLogoData({ url: reader.result, mime: file.type || 'image/png' });
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg(
        isDental
          ? "Merci d'indiquer le nom du cabinet dentaire."
          : "Merci d'indiquer le nom de l'agence.",
      );
      return;
    }
    setBusy(true);
    setErrorMsg('');

    const normalized = normalizeMoroccanPhone(phone);
    let logoPreviewUrl = '';
    let logoMimeType = '';
    let primaryColor = isDental ? '#0D9488' : '#F59E0B';
    let secondaryColor = isDental ? '#134E4A' : '#D97706';
    let themeMode: 'dark' | 'light' = isDental ? 'light' : 'dark';
    let logoStatus: LeadRecord['logoStatus'] = 'none';

    const candidateSrc = localLogoData?.url || (logoUrl.trim() ? buildProxyLogoUrl(logoUrl.trim()) : '');
    if (candidateSrc) {
      try {
        const extracted = await extractColorsFromImageSrc(candidateSrc);
        primaryColor = extracted.primary;
        secondaryColor = extracted.secondary;
        themeMode = extracted.suggestedTheme;
        logoPreviewUrl = candidateSrc;
        logoMimeType = localLogoData?.mime || 'image/png';
        logoStatus = 'ready';
      } catch {
        logoPreviewUrl = '';
        logoStatus = 'error';
      }
    }

    const newLead: LeadRecord = {
      id: `manual-${Date.now()}`,
      name: name.trim(),
      phoneRaw: normalized.display,
      whatsappDigits: normalized.digits,
      city: city.trim() || 'Casablanca',
      address: address.trim() || `${city.trim() || 'Casablanca'}, Maroc`,
      mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent(`${name.trim()} ${city.trim() || 'Casablanca'}`)}`,
      websiteRaw: '',
      websiteStatus: 'no-website',
      logoSourceUrl: logoUrl.trim(),
      logoPreviewUrl,
      logoMimeType,
      logoStatus,
      primaryColor,
      secondaryColor,
      themeMode,
      selected: true,
    };

    onAddLeads([newLead]);
    setBusy(false);
    setName('');
    setPhone('');
    setAddress('');
    setLogoUrl('');
    setLocalLogoData(null);
    onClose();
  };

  const handleSubmitBatch = () => {
    const parsed = parseQuickBatchLines(batchText);
    if (parsed.length === 0) {
      setErrorMsg('Ajoutez au moins une ligne au format : Nom | Téléphone | Ville');
      return;
    }
    onAddLeads(parsed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 className="font-display text-lg font-bold text-slate-100">
            {isDental ? 'Ajouter des cabinets dentaires' : 'Ajouter des agences'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-100"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-5 flex gap-1 rounded-lg bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('single');
              setErrorMsg('');
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'single' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {isDental ? 'Un cabinet + Logo' : 'Une agence + Logo'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('batch');
              setErrorMsg('');
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'batch' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Coller une liste (Lot)
          </button>
        </div>

        {errorMsg && (
          <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300">
            {errorMsg}
          </p>
        )}

        {mode === 'single' ? (
          <form onSubmit={handleSubmitSingle} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">
                  {isDental ? 'Nom du cabinet *' : 'Nom de l’agence *'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isDental ? 'Ex: Centre Dentaire Elfaid' : 'Ex: Jazz Car'}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">WhatsApp / Téléphone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+212 6 73 08 17 09"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Ville</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Casablanca"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Adresse</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Quartier Racine..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">
                Lien direct du Logo (optionnel — extraction auto des couleurs)
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5">
              <span className="text-xs text-slate-400">
                {localLogoData ? 'Logo local prêt pour extraction' : 'Ou importer un fichier logo (PNG/JPG)'}
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500 whitespace-nowrap shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>Choisir image</span>
                <input type="file" accept="image/*" onChange={handleLocalLogoUpload} className="hidden" />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {busy ? 'Extraction...' : isDental ? 'Ajouter le cabinet' : 'Ajouter l’agence'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">
              Collez une agence par ligne au format :{' '}
              <code className="text-amber-300">Nom | Téléphone | Ville | Lien Logo (optionnel)</code>
            </p>
            <textarea
              rows={6}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSubmitBatch}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                Importer les lignes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
