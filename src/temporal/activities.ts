import { ApplicationFailure, Context, log } from '@temporalio/activity';
import type Redis from 'ioredis';
import { config } from '../config';
import { queryOffers, saveOffers } from '../hotelStore';
import { errorMessage } from '../logger';
import { SUPPLIERS, type HotelOffer, type PriceRange, type SupplierHotel, type SupplierId } from '../types';

function isSupplierHotel(value: unknown): value is SupplierHotel {
  const h = value as Partial<SupplierHotel> | null;
  return (
    typeof h?.name === 'string' &&
    h.name.trim() !== '' &&
    Number.isFinite(h.price) &&
    Number.isFinite(h.commissionPct)
  );
}

export function createActivities(redis: Redis) {
  return {
    async fetchSupplierHotels(supplier: SupplierId, city: string): Promise<SupplierHotel[]> {
      const name = SUPPLIERS[supplier];
      const { attempt } = Context.current().info;
      const url = new URL(`/${supplier}/hotels`, config.supplierBaseUrl);
      url.searchParams.set('city', city);

      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(config.supplierTimeoutMs) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const body: unknown = await res.json();
        if (!Array.isArray(body)) throw ApplicationFailure.nonRetryable('Response is not an array', 'BadSupplierData');

        const hotels = body.filter(isSupplierHotel);
        if (hotels.length < body.length) {
          log.warn('Skipped malformed hotel records', { supplier: name, skipped: body.length - hotels.length });
        }
        log.info('Supplier responded', { supplier: name, city, count: hotels.length, attempt });
        return hotels;
      } catch (err) {
        log.warn('Supplier call failed', { supplier: name, city, attempt, error: errorMessage(err) });
        throw err;
      }
    },

    async saveHotels(city: string, offers: HotelOffer[]): Promise<void> {
      await saveOffers(redis, city, offers, config.redisTtlSeconds);
      log.info('Saved offers to Redis', { city, count: offers.length });
    },

    async filterHotelsByPrice(city: string, range: PriceRange): Promise<HotelOffer[]> {
      return queryOffers(redis, city, range);
    },
  };
}

export type Activities = ReturnType<typeof createActivities>;
