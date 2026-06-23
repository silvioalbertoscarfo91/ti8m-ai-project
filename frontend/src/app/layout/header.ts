import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

interface Locale {
  code: string;
  label: string;
  available: boolean;
}

/**
 * Sticky site header: brand wordmark, language switcher and the two persistent
 * CTAs (Reserve / Order). English ships now; de/fr/it are listed but disabled
 * until their translations land (stories 5 & 38). All text is Transloco-keyed.
 */
@Component({
  selector: 'app-header',
  imports: [RouterLink, TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header
      class="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/75"
      *transloco="let t"
    >
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          routerLink="/"
          class="flex min-w-0 flex-col leading-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
        >
          <span class="font-display text-xl font-semibold tracking-wide text-ink sm:text-2xl">
            {{ t('header.brand') }}
          </span>
          <span class="truncate text-[11px] uppercase tracking-[0.18em] text-ink-soft">
            {{ t('header.tagline') }}
          </span>
        </a>

        <div class="flex items-center gap-2 sm:gap-3">
          <label class="sr-only" for="lang-switcher">{{ t('header.language') }}</label>
          <select
            id="lang-switcher"
            class="h-9 cursor-pointer rounded-md border border-line bg-surface px-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            [value]="activeLang()"
            (change)="onLangChange($event)"
          >
            @for (locale of locales; track locale.code) {
              <option [value]="locale.code" [disabled]="!locale.available">{{ locale.label }}</option>
            }
          </select>

          <a
            routerLink="/reserve"
            class="inline-flex h-9 items-center rounded-md border border-ink px-3 text-sm font-medium text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {{ t('nav.reserve') }}
          </a>
          <a
            routerLink="/order"
            class="inline-flex h-9 items-center rounded-md bg-gold px-3 text-sm font-semibold text-white transition-colors hover:bg-gold-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            {{ t('nav.order') }}
          </a>
        </div>
      </div>
    </header>
  `,
  styles: ``
})
export class Header {
  private readonly transloco = inject(TranslocoService);

  protected readonly activeLang = signal(this.transloco.getActiveLang());

  protected readonly locales: Locale[] = [
    { code: 'en', label: 'English', available: true },
    { code: 'de', label: 'Deutsch', available: false },
    { code: 'fr', label: 'Français', available: false },
    { code: 'it', label: 'Italiano', available: false }
  ];

  protected onLangChange(event: Event): void {
    const lang = (event.target as HTMLSelectElement).value;
    this.transloco.setActiveLang(lang);
    this.activeLang.set(lang);
  }
}
