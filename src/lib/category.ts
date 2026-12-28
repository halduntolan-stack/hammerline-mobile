import type { useI18n } from './i18n';

type Translate = ReturnType<typeof useI18n>['t'];

// Catalogue keys of the API and the English words houses use for them (same list as the site).
const CATALOGUE: Record<string, string[]> = {
  'resim-heykel': ['painting', 'paintings', 'sculpture', 'sculptures', 'fine-art', 'art', 'paintings-sculpture'],
  numismatik: ['numismatic', 'numismatics', 'coins', 'coin', 'banknotes'],
  mucevher: ['jewellery', 'jewelry', 'jewel', 'jewels'],
  efemera: ['ephemera'],
  'kitap-dergi': ['book', 'books', 'magazine', 'magazines', 'books-magazines'],
  obje: ['object', 'objects', 'decorative-arts'],
  filateli: ['philately', 'stamp', 'stamps'],
  hat: ['calligraphy', 'manuscript', 'manuscripts'],
  antika: ['antique', 'antiques', 'antiquities'],
  fotograf: ['photography', 'photograph', 'photographs'],
  'plak-kaset-cd': ['vinyl', 'record', 'records', 'cd', 'cds', 'cassette', 'cassettes', 'vinyl-cds'],
};

/** Name of a category in the member's language; an unknown raw key is left out instead of being shown. */
export function categoryName(category: string | null | undefined, t: Translate): string {
  const value = String(category || '').trim();
  if (!value) return '';
  const slug = value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0131/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const known = Object.keys(CATALOGUE).find((key) => key === slug || CATALOGUE[key].includes(slug));
  if (known) return t(`category.${known}` as never);
  return /^[a-z0-9._-]+$/.test(value) ? '' : value;
}
