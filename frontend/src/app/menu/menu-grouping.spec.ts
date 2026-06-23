import { describe, expect, it } from 'vitest';
import { groupMenu } from './menu-grouping';
import { Category, MenuItem } from './menu.models';

function item(partial: Partial<MenuItem> & { name: string; category: Category }): MenuItem {
  return {
    id: Math.round(partial.name.length * 7 + partial.category.length),
    description: '',
    priceCents: 1000,
    vatRateBp: 810,
    available: true,
    ...partial
  };
}

describe('groupMenu', () => {
  it('orders sections STARTER, MAIN, DESSERT, DRINK, KIDS regardless of input order', () => {
    const sections = groupMenu([
      item({ name: 'Cola', category: 'DRINK' }),
      item({ name: 'Tiramisu', category: 'DESSERT' }),
      item({ name: 'Bruschetta', category: 'STARTER' }),
      item({ name: 'Nuggets', category: 'KIDS' }),
      item({ name: 'Risotto', category: 'MAIN' })
    ]);
    expect(sections.map((s) => s.category)).toEqual(['STARTER', 'MAIN', 'DESSERT', 'DRINK', 'KIDS']);
  });

  it('sorts items alphabetically by name within a category', () => {
    const sections = groupMenu([
      item({ name: 'Zucchini Fritti', category: 'STARTER' }),
      item({ name: 'Arancini', category: 'STARTER' }),
      item({ name: 'Caprese', category: 'STARTER' })
    ]);
    expect(sections[0].items.map((i) => i.name)).toEqual(['Arancini', 'Caprese', 'Zucchini Fritti']);
  });

  it('drops unavailable items', () => {
    const sections = groupMenu([
      item({ name: 'Branzino', category: 'MAIN', available: false }),
      item({ name: 'Ossobuco', category: 'MAIN', available: true })
    ]);
    expect(sections).toHaveLength(1);
    expect(sections[0].items.map((i) => i.name)).toEqual(['Ossobuco']);
  });

  it('omits empty categories', () => {
    const sections = groupMenu([item({ name: 'Espresso', category: 'DRINK' })]);
    expect(sections.map((s) => s.category)).toEqual(['DRINK']);
  });
});
