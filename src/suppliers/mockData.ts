import type { SupplierHotel, SupplierId } from '../types';

const hotel = (hotelId: string, name: string, price: number, city: string, commissionPct: number): SupplierHotel => ({
  hotelId,
  name,
  price,
  city,
  commissionPct,
});

export const MOCK_HOTELS: Record<SupplierId, SupplierHotel[]> = {
  supplierA: [
    hotel('a1', 'Holtin', 6000, 'delhi', 10),
    hotel('a2', 'Radison', 5900, 'delhi', 13),
    hotel('a3', 'Taj Palace', 12500, 'delhi', 15),
    hotel('a4', 'Lemon Tree', 3200, 'delhi', 8),
    hotel('a5', 'Marine Bay', 7800, 'mumbai', 12),
    hotel('a6', 'Sea Crest', 4500, 'mumbai', 9),
  ],
  supplierB: [
    hotel('b1', 'Holtin', 5340, 'delhi', 20),
    hotel('b2', 'Radison', 6200, 'delhi', 11),
    hotel('b3', 'Taj Palace', 11800, 'delhi', 12),
    hotel('b4', 'Ibis', 4100, 'delhi', 10),
    hotel('b5', 'Marine Bay', 8100, 'mumbai', 14),
    hotel('b6', 'Harbour View', 5600, 'mumbai', 11),
  ],
};
