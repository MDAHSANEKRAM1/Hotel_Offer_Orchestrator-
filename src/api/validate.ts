import type { HotelSearchInput } from '../types';

export type Validation = { ok: true; value: HotelSearchInput } | { ok: false; error: string };

const CITY = /^[a-z][a-z .'-]{0,63}$/;

export function parseSearchQuery(query: Record<string, unknown>): Validation {
  const city = typeof query.city === 'string' ? query.city.trim().toLowerCase() : '';
  if (!CITY.test(city)) return { ok: false, error: 'Query parameter "city" is required and must be a city name' };

  const value: HotelSearchInput = { city };
  for (const field of ['minPrice', 'maxPrice'] as const) {
    const raw = query[field];
    if (raw === undefined) continue;
    const price = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    if (!Number.isFinite(price) || price < 0) return { ok: false, error: `"${field}" must be a non-negative number` };
    value[field] = price;
  }

  if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
    return { ok: false, error: '"minPrice" cannot be greater than "maxPrice"' };
  }
  return { ok: true, value };
}
