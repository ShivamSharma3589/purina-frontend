import type { FacetKey, FilterState } from '../context/FilterContext';

// Signal shape — fields consumed by the filter predicates. Extend as new
// fields are surfaced from /api/signals.
export interface Signal {
  platform?: string;
  brand?: string;
  keyword?: string;
  intentStage?: string;
  category?: string;
  subCategory?: string;
  country?: string;
  momentum?: string;
  tags?: Record<string, unknown>;
  [k: string]: unknown;
}

export type BrandType = 'brand' | 'non-brand' | 'competitor';


const NESTLE_BRANDS: ReadonlySet<string> = new Set([
  'Nestlé', 'Nescafé', 'KitKat', 'Felix', 'Purina', 'Lion',
  'NAN', 'Nesquik', 'San Pellegrino', 'Perrier', 'Maggi',
  'Nestlé Health Science', 'Milkybar',
]);

function normalize(str: string | undefined): string {
  return (str || '')
    .toLowerCase()
    .replace(/[éèêë]/g, 'e')
    .replace(/[àâ]/g, 'a')
    .replace(/[ü]/g, 'u')
    .replace(/[î]/g, 'i')
    .replace(/[ô]/g, 'o')
    .replace(/[^a-z0-9]/g, '');
}

export function signalBrandType(s: Signal): BrandType {
  if (!s.brand) return 'non-brand';
  if (!NESTLE_BRANDS.has(s.brand)) return 'competitor';
  return normalize(s.keyword).includes(normalize(s.brand)) ? 'brand' : 'non-brand';
}

export function applyFilters(
  signals: Signal[],
  filters: FilterState['filters'],
): Signal[] {
  const f = filters;
  const hasAny =
    f.platform.length || f.brand.length || f.brandType.length ||
    f.intent.length || f.category.length || f.subCategory.length ||
    f.market.length || f.momentum.length || f.tags.length;

  if (!hasAny) return signals;

  return signals.filter((s) => {
    if (f.platform.length    && !f.platform.includes(s.platform as string))                  return false;
    if (f.brand.length       && !f.brand.includes(s.brand as string))                        return false;
    if (f.brandType.length   && !f.brandType.includes(signalBrandType(s)))                   return false;
    if (f.intent.length      && !f.intent.includes(s.intentStage as string))                 return false;
    if (f.category.length    && !f.category.includes(s.category as string))                  return false;
    if (f.subCategory.length && !f.subCategory.includes(s.subCategory as string))            return false;
    if (f.market.length      && !f.market.includes(s.country as string))                     return false;
    if (f.momentum.length    && !f.momentum.includes(s.momentum as string))                  return false;
    if (f.tags.length        && !f.tags.every((t) => s.tags && s.tags[t]))                   return false;
    return true;
  });
}

export type { FacetKey };

