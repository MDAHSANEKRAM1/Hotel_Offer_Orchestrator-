import type Redis from 'ioredis';
import type { HotelOffer, PriceRange } from './types';

// 
// Per city:
// hotels:{city}:prices  sorted set  member = hotel name, score = price
// hotels:{city}:offers  hash        field  = hotel name, value = offer JSON
// The price filter is a ZRANGE ... BYSCORE query, so Redis does the filtering.
// 
const keys = (city: string) => ({
  prices: `hotels:${city}:prices`,
  offers: `hotels:${city}:offers`,
});

export async function saveOffers(redis: Redis, city: string, offers: HotelOffer[], ttlSeconds: number): Promise<void> {
  const { prices, offers: hash } = keys(city);
  // MULTI makes the replacement atomic: readers never see a half-written list.
  const tx = redis.multi().del(prices, hash);

  if (offers.length > 0) {
    tx.zadd(prices, ...offers.flatMap((o) => [o.price, o.name]));
    tx.hset(hash, Object.fromEntries(offers.map((o) => [o.name, JSON.stringify(o)])));
    tx.expire(prices, ttlSeconds);
    tx.expire(hash, ttlSeconds);
  }

  const results = await tx.exec();
  const failed = results?.find(([err]) => err);
  if (!results || failed) throw failed?.[0] ?? new Error('Redis transaction was aborted');
}

// One script so the range query and the lookup see the same snapshot.
const QUERY_SCRIPT = `
local names = redis.call('ZRANGE', KEYS[1], ARGV[1], ARGV[2], 'BYSCORE')
local out = {}
for i, name in ipairs(names) do
  out[i] = redis.call('HGET', KEYS[2], name)
end
return out
`;

export async function queryOffers(redis: Redis, city: string, range: PriceRange): Promise<HotelOffer[]> {
  const { prices, offers } = keys(city);
  const rows = (await redis.eval(
    QUERY_SCRIPT,
    2,
    prices,
    offers,
    range.minPrice ?? '-inf',
    range.maxPrice ?? '+inf',
  )) as string[];
  return rows.map((row) => JSON.parse(row) as HotelOffer);
}
