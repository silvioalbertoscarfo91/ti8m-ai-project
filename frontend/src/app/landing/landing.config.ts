/**
 * Landing media configuration. All media is placeholder for the MVP and is
 * swappable for real assets WITHOUT code changes — edit the paths/alt keys
 * here only. Copy lives in Transloco keys (`landing.*`), not here.
 */

export interface LandingImage {
  /** Image source path (served from `public/`). */
  src: string;
  /** Transloco key for the alt text. */
  altKey: string;
}

export interface LandingConfig {
  hero: LandingImage;
  gallery: LandingImage[];
  /** OpenStreetMap embed for the location section (no API key, no tracking). */
  mapEmbedSrc: string;
}

export const LANDING_CONFIG: LandingConfig = {
  hero: { src: 'landing/hero.svg', altKey: 'pages.landing.hero.alt' },
  gallery: [
    { src: 'landing/gallery-1.svg', altKey: 'pages.landing.gallery.alt1' },
    { src: 'landing/gallery-2.svg', altKey: 'pages.landing.gallery.alt2' },
    { src: 'landing/gallery-3.svg', altKey: 'pages.landing.gallery.alt3' }
  ],
  // Bern city centre; swap the bbox/marker for the real address later.
  mapEmbedSrc:
    'https://www.openstreetmap.org/export/embed.html?bbox=7.4446%2C46.9466%2C7.4516%2C46.9496&layer=mapnik&marker=46.9481%2C7.4481'
};
