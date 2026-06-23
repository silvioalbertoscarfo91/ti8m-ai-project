/** Menu domain types — fields mirror `GET /api/menu` (task 03 interface contract). */

export type Category = 'STARTER' | 'MAIN' | 'DESSERT' | 'DRINK' | 'KIDS';

/** Fixed render order of category sections (task 03/04 contract). */
export const CATEGORY_ORDER: readonly Category[] = [
  'STARTER',
  'MAIN',
  'DESSERT',
  'DRINK',
  'KIDS'
] as const;

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  category: Category;
  priceCents: number;
  vatRateBp: number;
  available: boolean;
}

export interface MenuSection {
  category: Category;
  items: MenuItem[];
}
