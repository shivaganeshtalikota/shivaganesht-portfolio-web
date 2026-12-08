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
