import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MenuGridComponent } from './menu-grid.component';
import { MenuItem } from '../menu.models';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

const STUB: MenuItem[] = [
  { id: 1, name: 'Risotto', description: 'Saffron', category: 'MAIN', priceCents: 2450, vatRateBp: 810, available: true },
  { id: 2, name: 'Branzino', description: 'Sea bass', category: 'MAIN', priceCents: 3800, vatRateBp: 810, available: false },
  { id: 3, name: 'Affogato', description: '', category: 'DESSERT', priceCents: 900, vatRateBp: 810, available: true },
  { id: 4, name: 'Bruschetta', description: 'Tomato', category: 'STARTER', priceCents: 1400, vatRateBp: 810, available: true }
];

function render(items: MenuItem[]) {
  TestBed.configureTestingModule({
    imports: [MenuGridComponent, getTranslocoTestingModule()]
  });
  const fixture = TestBed.createComponent(MenuGridComponent);
  fixture.componentRef.setInput('items', items);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('MenuGridComponent', () => {
  it('renders category headings via Transloco keys in fixed order', () => {
    const el = render(STUB);
    const headings = Array.from(el.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).toEqual(['Starters', 'Mains', 'Desserts']);
  });

  it('does not render an unavailable item (stubbed response)', () => {
    const el = render(STUB);
    expect(el.textContent).toContain('Risotto');
    expect(el.textContent).not.toContain('Branzino');
  });

  it('formats prices as CHF X.YY', () => {
    const el = render(STUB);
    expect(el.textContent).toContain('CHF 24.50');
    expect(el.textContent).toContain('CHF 9.00');
  });
});
