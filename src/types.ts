export type SupplierId = 'supplierA' | 'supplierB';

export const SUPPLIERS: Record<SupplierId, string> = {
  supplierA: 'Supplier A',
  supplierB: 'Supplier B',
};

/** Shape returned by the supplier APIs. */
export interface SupplierHotel {
  hotelId: string;
  name: string;
  price: number;
  city: string;
  commissionPct: number;
}

/** Shape returned to API clients. */
export interface HotelOffer {
  name: string;
  price: number;
  supplier: string;
  commissionPct: number;
}

export interface PriceRange {
  minPrice?: number;
  maxPrice?: number;
}

export interface HotelSearchInput extends PriceRange {
  city: string;
}

export interface HotelSearchResult {
  hotels: HotelOffer[];
  /** Suppliers that failed after all retries. Empty when both answered. */
  failedSuppliers: string[];
}
