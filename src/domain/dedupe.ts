// Pure functions only: this file is bundled into the Temporal workflow sandbox.
import type { HotelOffer, SupplierHotel } from '../types';

export interface SupplierOffers {
  supplier: string;
  hotels: SupplierHotel[];
}

const nameKey = (name: string) => name.trim().toLowerCase();

/**
 * Keeps the cheapest offer per hotel name (case-insensitive).
 * On a price tie the offer listed first wins (Supplier A).
 */
export function selectBestOffers(lists: SupplierOffers[]): HotelOffer[] {
  const best = new Map<string, HotelOffer>();

  for (const { supplier, hotels } of lists) {
    for (const hotel of hotels) {
      const key = nameKey(hotel.name);
      const current = best.get(key);
      if (!current || hotel.price < current.price) {
        best.set(key, {
          name: hotel.name.trim(),
          price: hotel.price,
          supplier,
          commissionPct: hotel.commissionPct,
        });
      }
    }
  }

  return [...best.values()].sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
}
