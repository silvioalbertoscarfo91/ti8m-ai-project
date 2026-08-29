import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { TranslocoDirective } from '@jsverse/transloco';
import { LANDING_CONFIG } from '../../landing/landing.config';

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
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly media = LANDING_CONFIG;
  // The OSM embed URL is a trusted in-code constant (not user input).
  protected readonly mapSrc = this.sanitizer.bypassSecurityTrustResourceUrl(
    LANDING_CONFIG.mapEmbedSrc
  );
}
