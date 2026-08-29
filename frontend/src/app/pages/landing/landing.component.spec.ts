import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { LandingComponent } from './landing.component';
import { LANDING_CONFIG } from '../../landing/landing.config';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

function render() {
  TestBed.configureTestingModule({
    imports: [LandingComponent, getTranslocoTestingModule()],
    providers: [provideRouter([])]
  });
  const fixture = TestBed.createComponent(LandingComponent);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('LandingComponent', () => {
  it('renders every section heading from Transloco keys', () => {
    const el = render();
    const headings = Array.from(el.querySelectorAll('h1, h2')).map((h) => h.textContent?.trim());
    expect(headings).toEqual(
      expect.arrayContaining(['Terrazza', 'About', 'Gallery', 'Opening hours', 'Find us', 'Contact'])
    );
  });

  it('drives media from config (swappable without code changes)', () => {
    const el = render();
    const hero = el.querySelector('section[aria-labelledby="hero-h"] img') as HTMLImageElement;
    expect(hero.getAttribute('src')).toBe(LANDING_CONFIG.hero.src);
    expect(hero.getAttribute('alt')).toBe('Bern rooftop terrace at dusk (placeholder image)');

    const galleryImgs = el.querySelectorAll('section[aria-labelledby="gallery-h"] img');
    expect(galleryImgs.length).toBe(LANDING_CONFIG.gallery.length);
    expect(Array.from(galleryImgs).map((i) => i.getAttribute('src'))).toEqual(
      LANDING_CONFIG.gallery.map((g) => g.src)
    );
  });

  it('gallery images are lazy and have sized boxes (no CLS)', () => {
    const el = render();
    const img = el.querySelector('section[aria-labelledby="gallery-h"] img') as HTMLImageElement;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('width')).toBe('800');
    expect(img.getAttribute('height')).toBe('600');
  });

  it('hero CTAs route to /reserve and /order', () => {
    const el = render();
    const hrefs = Array.from(el.querySelectorAll('section[aria-labelledby="hero-h"] a')).map((a) =>
      a.getAttribute('href')
    );
    expect(hrefs).toEqual(['/reserve', '/order']);
  });

  it('the map has an accessible title', () => {
    const el = render();
    const iframe = el.querySelector('iframe') as HTMLIFrameElement;
    expect(iframe.getAttribute('title')).toBe('Map showing Terrazza in central Bern');
  });
});
