import { ApplicationFailure, log, proxyActivities } from '@temporalio/workflow';
import { selectBestOffers, type SupplierOffers } from '../domain/dedupe';
import { SUPPLIERS, type HotelSearchInput, type HotelSearchResult, type SupplierId } from '../types';
import type { Activities } from './activities';

const { fetchSupplierHotels } = proxyActivities<Activities>({
  startToCloseTimeout: '3 seconds',
  scheduleToCloseTimeout: '10 seconds',
  retry: { initialInterval: '200ms', backoffCoefficient: 2, maximumAttempts: 3 },
});

const { saveHotels, filterHotelsByPrice } = proxyActivities<Activities>({
  startToCloseTimeout: '3 seconds',
  scheduleToCloseTimeout: '8 seconds',
  retry: { initialInterval: '200ms', maximumAttempts: 3 },
});

export async function hotelSearchWorkflow(input: HotelSearchInput): Promise<HotelSearchResult> {
  const { city, minPrice, maxPrice } = input;
  const ids = Object.keys(SUPPLIERS) as SupplierId[];

  // Both suppliers are called in parallel; one failing must not sink the other.
  const settled = await Promise.allSettled(ids.map((id) => fetchSupplierHotels(id, city)));

  const lists: SupplierOffers[] = [];
  const failedSuppliers: string[] = [];
  settled.forEach((result, i) => {
    const supplier = SUPPLIERS[ids[i]!];
    if (result.status === 'fulfilled') {
      lists.push({ supplier, hotels: result.value });
    } else {
      failedSuppliers.push(supplier);
      log.error('Supplier unavailable after retries', { supplier, city });
    }
  });

  if (lists.length === 0) {
    throw ApplicationFailure.nonRetryable('All suppliers are unavailable', 'AllSuppliersFailed');
  }

  const offers = selectBestOffers(lists);
  const filtering = minPrice !== undefined || maxPrice !== undefined;

  try {
    await saveHotels(city, offers);
  } catch (err) {
    // Without a price filter we can still answer; with one, Redis is required.
    if (filtering) throw ApplicationFailure.nonRetryable('Redis is unavailable', 'StoreUnavailable');
    log.error('Could not save offers to Redis', { city, error: String(err) });
  }

  if (!filtering) return { hotels: offers, failedSuppliers };

  try {
    return { hotels: await filterHotelsByPrice(city, { minPrice, maxPrice }), failedSuppliers };
  } catch {
    throw ApplicationFailure.nonRetryable('Redis is unavailable', 'StoreUnavailable');
  }
}
