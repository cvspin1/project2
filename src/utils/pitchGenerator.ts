import { LeadRecord, NicheType } from '../types/factory';

export function buildEnglishDarijaPitch(
  lead: LeadRecord,
  liveUrlPlaceholder = '[LIEN DYAL L-SITE]',
  niche: NicheType = 'car-rental',
): {
  fullMessage: string;
  shortPostAudio: string;
} {
  if (niche === 'dental') {
    return buildDentalEnglishDarijaPitch(lead, liveUrlPlaceholder);
  }

  const cityLabel = lead.city || 'Casablanca';

  const fullMessage = `Salam ${lead.name} team! Hope business is going great.

Kont kanchouf l-agence dyalkom f ${cityLabel} o la7edt anna ma 3andkomch site web officiel m-rbout b réservation directe f WhatsApp. Bzaf dyal MRE o s-soyyah li kay-jiw l-aéroport kay-9ellbo f Google Maps, o l-site web kay-3ti ti9a ktar bzzaf o kay-jib réservations bla commission.

Already gadit likom wahed l-preview dyal site web khass b ${lead.name} b l-logo o l-alwan dyalkom, fih les voitures + calculateur automatique dyal l-prix b l-iyam li kay-sifet likom l-commande jahza directement f WhatsApp!

Chofo l-exemple dyalkom men hna: ${liveUrlPlaceholder}

No pressure at all — paiement merra wehda (bla frais mensuels) o n-9dro n-bdlo fih tomobilat dyalkom l-7a9i9iyin f 10 minutes. Goulo liya ra2ykom!`;

  const shortPostAudio = `Salam ${lead.name} team! Hada howa l-lien dyal l-site prototype li hdart likom 3lih f l-audio:
${liveUrlPlaceholder}

Fih l-logo o l-alwan dyalkom + calculateur automatique dyal l-iyam li kay-dkhel l-commandes directement l WhatsApp (0% commission, paiement merra wehda). Fthoh o goulo liya chno ban likom!`;

  return { fullMessage, shortPostAudio };
}

export function buildDentalEnglishDarijaPitch(
  lead: LeadRecord,
  liveUrlPlaceholder = '[LIEN DYAL L-SITE]',
): {
  fullMessage: string;
  shortPostAudio: string;
} {
  const cityLabel = lead.city || 'Casablanca';

  const fullMessage = `Salam ${lead.name} team! Hope the clinic is doing great.

Kont kanchouf l-cabinet dyalkom f Google Maps (${cityLabel}) o la7edt anna ma 3andkomch site web officiel fin l-patients y-9dro y-choufo les soins (implants, blanchiment, orthodontie...) o y-akhdo rendez-vous directement f WhatsApp.

Bzaf dyal l-patients (surtout f ${cityLabel} o l-MRE) kay-9ellbo f Google 9bel ma y-taslo, o l-site web kay-3ti wahed ti9a médicale kbira bzzaf.

Already gadit likom wahed l-preview dyal site web khass b ${lead.name}, moderne o m-rigel fih les spécialités + formulaire prise de rendez-vous (type de soin + jour + créneau) li kay-sifet likom l-demande directement f WhatsApp!

Chofo l-exemple dyalkom men hna: ${liveUrlPlaceholder}

No pressure at all — paiement merra wehda (bla frais mensuels) o n-9dro n-bdlo fih les photos o les tarifs dyalkom f 10 minutes. Goulo liya ra2ykom!`;

  const shortPostAudio = `Salam ${lead.name} team! Hada howa l-lien dyal l-site prototype dyal l-cabinet li hdart likom 3lih f l-audio:
${liveUrlPlaceholder}

Fih les soins + prise de rendez-vous directe f WhatsApp (bla frais mensuels, paiement merra wehda). Fthoh o goulo liya chno ban likom!`;

  return { fullMessage, shortPostAudio };
}
