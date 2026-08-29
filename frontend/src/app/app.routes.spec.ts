import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import { getTranslocoTestingModule } from '../testing/transloco-testing';

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [getTranslocoTestingModule()],
      // /order fetches the menu on init; capture HTTP so navigation doesn't error.
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
  });

  it('renders the landing page at "/"', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.textContent).toContain('Terrazza');
  });

  it('navigates to the reservation page at "/reserve"', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/reserve');
    expect(TestBed.inject(Router).url).toBe('/reserve');
    expect(harness.routeNativeElement?.textContent).toContain('Reserve a table');
  });

  it('navigates to the order page at "/order" and prefills the table from ?table=N', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/order?table=12');
    expect(TestBed.inject(Router).url).toBe('/order?table=12');
    const el = harness.routeNativeElement as HTMLElement;
    // With no session, the order route shows the table+code dialog with the table prefilled.
    expect(el.querySelector('[data-testid="session-dialog"]')).not.toBeNull();
    expect((el.querySelector('[data-testid="session-table"]') as HTMLInputElement).value).toBe('12');
  });
});
