import type { ID, PrivateSale, SelectArtistCard, SelectCategory } from './types';

const plain = (value?: string) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

/** Works of a category: by the ids the server lists, or by artist name on an older server. */
export function salesInCategory(sales: PrivateSale[], category?: SelectCategory | null): PrivateSale[] {
  if (!category) return sales;
  if (category.saleIds) {
    const ids = new Set(category.saleIds.map((id: ID) => String(id)));
    return sales.filter((sale) => ids.has(String(sale.id)));
  }
  const names = new Set((category.artists ?? []).map((artist) => plain(artist.name)));
  return sales.filter((sale) => names.has(plain(sale.artistName)));
}

export function artistSlugOf(sale: PrivateSale, artists: SelectArtistCard[]): string | null {
  return artists.find((artist) => plain(artist.name) === plain(sale.artistName))?.slug ?? null;
}

/** Same rule as the site and the server: whole amounts from 85% of the asking price. */
export function selectOfferMin(askingPrice: number): number {
  return Math.ceil(Math.round(Number(askingPrice) * 0.85 * 100) / 100);
}
