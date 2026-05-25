/**
 * Bilingual string pair used across SKU / supplier / location fields.
 * Either or both may be populated by the backend.
 */
export type Bilingual = {
  en: string;
  ar: string;
};

/**
 * A bilingual name field as it lands on entity rows.
 * Always present as separate `*En` / `*Ar` columns on the wire.
 */
export type BilingualName = {
  nameEn: string;
  nameAr: string;
};

export type TimestampedEntity = {
  createdAtUtc: string;
  updatedAtUtc: string;
};
