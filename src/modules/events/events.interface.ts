export interface EventOptionalFields {
  title?: string;
  description?: string;
  category?: string;
  date?: string; // ISO format, e.g. "2026-12-25T18:00:00Z"
  location?: string;
  total_seats?: number;
  price?: number;
}