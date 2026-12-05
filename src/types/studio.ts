export type StylePreset =
  | "carnival"
  | "artisan"
  | "wellness"
  | "athletic"
  | "bauhaus"
  | "mobility";

export type AnimationStyle =
  | "confetti-bounce"
  | "silk-curtain"
  | "breathing-orb"
  | "neon-halo"
  | "audio-piano"
  | "kinetic-road";

export interface StudioColors {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentDeep: string;
  accentInk: string;
}

export interface StudioOffering {
  id: string;
  cat: string;
  priceMad: number;
  duration: string;
  level: number;
  titleFr: string;
  titleEn: string;
  titleAr: string;
  descFr: string;
  descEn: string;
  descAr: string;
}

export interface ScheduleRow {
  day: string;
  time: string;
  session: string;
  detail: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface StudioProfile {
  brand: string;
  slug: string;
  categoryLabel: string;
  igHandle: string;
  igUrl: string;
  mapsUrl: string;
  city: string;
  address: string;
  waDigits: string;
  waDisplay: string;
  waVerified: boolean;
  stylePreset: StylePreset;
  animationStyle: AnimationStyle;
  colors: StudioColors;
  heroKicker: string;
  heroTitleFr: string;
  heroTitleEn: string;
  heroTitleAr: string;
  heroDescFr: string;
  heroDescEn: string;
  heroDescAr: string;
  highlights: string[];
  offerings: StudioOffering[];
  scheduleRows: ScheduleRow[];
  notes: string;
  groundingSources?: GroundingSource[];
}

export interface DraftQueueItem {
  id: string;
  label: string;
  mapsUrl: string;
  igUrl: string;
  rawText: string;
  note: string;
  imagePreview?: string;
  imageBase64?: string;
  mimeType?: string;
  status: "ready" | "analyzing" | "done" | "error";
  error?: string;
  profile?: StudioProfile;
}

export interface ExistingSiteInfo {
  slug: string;
  brand: string;
  category: string;
  city: string;
  igHandle: string;
  igUrl: string;
  mapsUrl: string;
  animationTag: string;
  waStatus: string;
  waVerified: boolean;
  thumb: string;
  swatches: string[];
  files: string[];
  summary: string;
}
