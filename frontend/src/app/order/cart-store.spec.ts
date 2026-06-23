import { describe, expect, it } from 'vitest';
import { CartStore } from './cart-store';
import { MenuItem } from '../menu/menu.models';

function dish(id: number, priceCents: number, name = `Dish ${id}`): MenuItem {
  return { id, name, description: '', category: 'MAIN', priceCents, vatRateBp: 810, available: true };
}

describe('CartStore', () => {
  it('keeps one row per dish and increments quantity when added again', () => {
    const cart = new CartStore();
    const espresso = dish(3, 450);

    cart.add(espresso);
    cart.add(espresso);

    expect(cart.lines()).toHaveLength(1);
    expect(cart.lines()[0].quantity).toBe(2);
    expect(cart.quantityOf(3)).toBe(2);
  });

  it('computes the display total from integer cents', () => {
    const cart = new CartStore();
    cart.add(dish(1, 1000));
    cart.add(dish(1, 1000));
    cart.add(dish(2, 450));

    expect(cart.totalCents()).toBe(2450);
    expect(cart.itemCount()).toBe(3);
  });

  it('decrements and removes the row at zero', () => {
    const cart = new CartStore();
    const item = dish(5, 900);
    cart.add(item);
    cart.add(item);

    cart.decrement(5);
    expect(cart.quantityOf(5)).toBe(1);

    cart.decrement(5);
    expect(cart.quantityOf(5)).toBe(0);
    expect(cart.isEmpty()).toBe(true);
  });

  it('removes a line outright and clears', () => {
    const cart = new CartStore();
    cart.add(dish(1, 1000));
    cart.add(dish(2, 450));

    cart.remove(1);
    expect(cart.lines()).toHaveLength(1);

    cart.clear();
    expect(cart.isEmpty()).toBe(true);
  });
});
