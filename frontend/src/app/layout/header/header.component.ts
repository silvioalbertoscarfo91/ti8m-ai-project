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
  templateUrl: './header.component.html'
})
export class HeaderComponent {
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
