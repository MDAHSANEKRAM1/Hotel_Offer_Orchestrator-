import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSearchQuery } from '../src/api/validate';
import { selectBestOffers } from '../src/domain/dedupe';
import { MOCK_HOTELS } from '../src/suppliers/mockData';

const delhi = (id: 'supplierA' | 'supplierB') => MOCK_HOTELS[id].filter((h) => h.city === 'delhi');

test('keeps the cheapest offer per hotel and includes single-supplier hotels', () => {
  const offers = selectBestOffers([
    { supplier: 'Supplier A', hotels: delhi('supplierA') },
    { supplier: 'Supplier B', hotels: delhi('supplierB') },
  ]);
  assert.deepEqual(
    offers.map((o) => [o.name, o.price, o.supplier]),
    [
      ['Lemon Tree', 3200, 'Supplier A'],
      ['Ibis', 4100, 'Supplier B'],
      ['Holtin', 5340, 'Supplier B'],
      ['Radison', 5900, 'Supplier A'],
      ['Taj Palace', 11800, 'Supplier B'],
    ],
  );
});

test('matches names ignoring case and spaces; Supplier A wins ties', () => {
  const base = { hotelId: 'x', city: 'delhi', commissionPct: 1, price: 100 };
  const offers = selectBestOffers([
    { supplier: 'Supplier A', hotels: [{ ...base, name: 'Holtin' }] },
    { supplier: 'Supplier B', hotels: [{ ...base, name: ' HOLTIN ' }] },
  ]);
  assert.equal(offers.length, 1);
  assert.equal(offers[0]!.supplier, 'Supplier A');
});

test('validates query parameters', () => {
  assert.deepEqual(parseSearchQuery({ city: ' Delhi ', minPrice: '10' }), {
    ok: true,
    value: { city: 'delhi', minPrice: 10 },
  });
  for (const bad of [
    {},
    { city: '' },
    { city: ['a', 'b'] },
    { city: 'delhi', minPrice: 'abc' },
    { city: 'delhi', maxPrice: '-1' },
    { city: 'delhi', minPrice: '10', maxPrice: '5' },
  ]) {
    assert.equal(parseSearchQuery(bad).ok, false, JSON.stringify(bad));
  }
});
