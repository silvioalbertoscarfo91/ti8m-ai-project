import { CATEGORY_ORDER, MenuItem, MenuSection } from './menu.models';

/**
 * Group menu items into sections in the fixed category order, items sorted by
 * name within each section. Unavailable items are dropped defensively (the BE
 * already filters, but the FE must never render `available === false`). Empty
 * sections are omitted.
 */
export function groupMenu(items: readonly MenuItem[]): MenuSection[] {
  const byCategory = new Map<string, MenuItem[]>();

  for (const item of items) {
    if (!item.available) {
      continue;
    }
    const bucket = byCategory.get(item.category) ?? [];
    bucket.push(item);
    byCategory.set(item.category, bucket);
  }

  const sections: MenuSection[] = [];
  for (const category of CATEGORY_ORDER) {
    const bucket = byCategory.get(category);
    if (bucket && bucket.length > 0) {
      bucket.sort((a, b) => a.name.localeCompare(b.name));
      sections.push({ category, items: bucket });
    }
  }
  return sections;
}
