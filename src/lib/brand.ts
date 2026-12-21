/**
 * One place for everything that names or links the maker and the product. Changing a link
 * is a one-line change here, and nothing else in the codebase hard-codes a URL.
 */
export const BRAND = {
  productNameAr: 'بنان ستوديو',
  productNameEn: 'Banan Studio',
  productWordAr: 'بنان',
  taglineAr: 'خرز عربي على نول رقمي',
  makerName: 'EYB Tech',
  makerUrl: 'https://eybtech.com',
  productPageUrl: 'https://www.facebook.com/share/1JJSVib4XS/',
  repoUrl: 'https://github.com/lisa-eyb-work/banan-studio',
  logoFull: 'brand/banan-logo.webp',
  logoMark: 'brand/banan-mark.png',
} as const;

/** Asset URLs carry the deploy base path, so the same build works on Pages and Cloudflare. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
