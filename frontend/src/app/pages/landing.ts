import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslocoDirective } from '@jsverse/transloco';
import { LANDING_CONFIG } from '../landing/landing.config';

/**
 * Landing page: hero, about, gallery, opening hours, location/map, contact.
 * Media is config-driven (swappable without code changes); all copy resolves
 * through Transloco keys. Sections are semantic landmarks with sequential
 * headings; images are lazy with sized boxes (no CLS); reveal animation
 * respects prefers-reduced-motion (handled globally).
 */
@Component({
  selector: 'app-landing',
  imports: [RouterLink, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t">
      <!-- Hero -->
      <section class="relative isolate flex min-h-[70dvh] items-center overflow-hidden" aria-labelledby="hero-h">
        <img
          [src]="media.hero.src"
          [alt]="t(media.hero.altKey)"
          width="1600"
          height="900"
          class="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div class="absolute inset-0 -z-10 bg-ink/40"></div>
        <div class="reveal mx-auto w-full max-w-6xl px-4 py-20 text-white sm:px-6">
          <h1 id="hero-h" class="font-display text-4xl font-semibold sm:text-6xl">{{ t('pages.landing.title') }}</h1>
          <p class="mt-4 max-w-prose text-lg text-white/90">{{ t('pages.landing.subtitle') }}</p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a
              routerLink="/reserve"
              class="inline-flex h-11 items-center rounded-md bg-gold px-5 text-sm font-semibold text-white transition-colors hover:bg-gold-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {{ t('pages.landing.hero.reserve') }}
            </a>
            <a
              routerLink="/order"
              class="inline-flex h-11 items-center rounded-md border border-white px-5 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {{ t('pages.landing.hero.order') }}
            </a>
          </div>
        </div>
      </section>

      <!-- About -->
      <section class="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="about-h">
        <h2 id="about-h" class="text-3xl font-semibold text-ink">{{ t('pages.landing.about.heading') }}</h2>
        <p class="mt-4 text-lg leading-relaxed text-ink-soft">{{ t('pages.landing.about.body') }}</p>
      </section>

      <!-- Gallery -->
      <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="gallery-h">
        <h2 id="gallery-h" class="text-3xl font-semibold text-ink">{{ t('pages.landing.gallery.heading') }}</h2>
        <ul role="list" class="mt-6 grid gap-4 sm:grid-cols-3">
          @for (img of media.gallery; track img.src) {
            <li class="overflow-hidden rounded-lg border border-line">
              <img
                [src]="img.src"
                [alt]="t(img.altKey)"
                width="800"
                height="600"
                loading="lazy"
                class="aspect-[4/3] h-auto w-full object-cover"
              />
            </li>
          }
        </ul>
      </section>

      <!-- Opening hours -->
      <section class="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="hours-h">
        <h2 id="hours-h" class="text-3xl font-semibold text-ink">{{ t('pages.landing.hours.heading') }}</h2>
        <dl class="mt-6 divide-y divide-line">
          <div class="flex items-baseline justify-between py-3">
            <dt class="font-medium text-ink">{{ t('pages.landing.hours.lunchLabel') }}</dt>
            <dd class="text-right text-ink-soft tabular-nums">
              {{ t('pages.landing.hours.lunchDays') }} · {{ t('pages.landing.hours.lunchTime') }}
            </dd>
          </div>
          <div class="flex items-baseline justify-between py-3">
            <dt class="font-medium text-ink">{{ t('pages.landing.hours.dinnerLabel') }}</dt>
            <dd class="text-right text-ink-soft tabular-nums">
              {{ t('pages.landing.hours.dinnerDays') }} · {{ t('pages.landing.hours.dinnerTime') }}
            </dd>
          </div>
        </dl>
        <p class="mt-3 text-sm uppercase tracking-[0.18em] text-ink-soft">{{ t('pages.landing.hours.closed') }}</p>
      </section>

      <!-- Location / map -->
      <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="location-h">
        <h2 id="location-h" class="text-3xl font-semibold text-ink">{{ t('pages.landing.location.heading') }}</h2>
        <p class="mt-4 text-lg text-ink-soft">{{ t('pages.landing.location.address') }}</p>
        <div class="mt-6 overflow-hidden rounded-lg border border-line">
          <iframe
            [src]="mapSrc"
            [title]="t('pages.landing.location.mapTitle')"
            loading="lazy"
            class="h-80 w-full"
            referrerpolicy="no-referrer-when-downgrade"
          ></iframe>
        </div>
      </section>

      <!-- Contact -->
      <section class="mx-auto max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="contact-h">
        <h2 id="contact-h" class="text-3xl font-semibold text-ink">{{ t('pages.landing.contact.heading') }}</h2>
        <dl class="mt-6 space-y-3 text-lg">
          <div class="flex gap-3">
            <dt class="w-20 text-ink-soft">{{ t('pages.landing.contact.phoneLabel') }}</dt>
            <dd>
              <a class="text-gold hover:underline" [href]="'tel:' + t('pages.landing.contact.phone')">
                {{ t('pages.landing.contact.phone') }}
              </a>
            </dd>
          </div>
          <div class="flex gap-3">
            <dt class="w-20 text-ink-soft">{{ t('pages.landing.contact.emailLabel') }}</dt>
            <dd>
              <a class="text-gold hover:underline" [href]="'mailto:' + t('pages.landing.contact.email')">
                {{ t('pages.landing.contact.email') }}
              </a>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  `,
  styles: `
    .reveal {
      animation: reveal-up 600ms ease-out both;
    }
    @keyframes reveal-up {
      from {
        opacity: 0;
        transform: translateY(16px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `
})
export class Landing {
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly media = LANDING_CONFIG;
  // The OSM embed URL is a trusted in-code constant (not user input).
  protected readonly mapSrc = this.sanitizer.bypassSecurityTrustResourceUrl(
    LANDING_CONFIG.mapEmbedSrc
  );
}
