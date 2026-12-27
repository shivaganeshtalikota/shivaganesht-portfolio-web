/* Shared by the admin API and the admin UI. */

export type Lead = {
  id: string;
  when: string;
  topic: string;
  name: string;
  email: string;
  phone: string;
  organisation: string;
  need: string;
  budget: string;
  message: string;
  source: string;
  page: string;
  status: string;
  notes: string;
  value: string | number;
  updated: string;
};

export const STATUSES = ["new", "contacted", "call booked", "quoted", "won", "lost"] as const;

export type Status = (typeof STATUSES)[number];

/* A word safe to put in a tracked link: "Diwali offer" → "diwali-offer". */
export const utm = (v: unknown) =>
  (typeof v === "string" ? v : "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

/* What the "stats" action of the backend returns. */

export type Totals = {
  views: number;
  visitors: number;
  opens: number;
  whatsapp: number;
  call: number;
  quote: number;
  form: number;
};

export type LinkStat = {
  landed: string;
  source: string;
  medium: string;
  campaign: string;
  content: string;
  opens: number;
  visitors: number;
  taps: number;
  allOpens: number;
  last: string;
};

type Pair = { now: number[] | null; before: number[] | null } | null;
type Rows = (string | number)[][] | null;

/* scripts/google-stats.gs, once connected. Orders match the metrics there. */
export type GoogleRange = {
  totals: Pair; // users, sessions, views, engaged seconds
  campaigns: Rows; // source / medium, campaign, sessions, users
  pages: Rows; // path, views, users
  search: Pair; // clicks, impressions, average position
  searchPages: Rows; // page, clicks, impressions, average position
};

export type Stats = {
  days: number;
  since: string;
  now: Totals;
  before: Totals;
  daily: { day: string; views: number; visitors: number }[];
  links: LinkStat[];
  pages: [string, number][];
  sources: [string, number][];
  cities: [string, number][];
  devices: [string, number][];
  work: [string, number][];
  google: { at: string; ranges: Record<string, GoogleRange>; errors: string[] } | null;
  sheet: string;
};
