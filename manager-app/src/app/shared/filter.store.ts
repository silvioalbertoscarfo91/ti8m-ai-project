import { Injectable, signal } from '@angular/core';
import { FilterScope } from '../models/filter.model';

/** Today's date as YYYY-MM-DD in local time. */
export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Holds the FilterScope shared by the reservations and orders pages. */
@Injectable({ providedIn: 'root' })
export class FilterStore {
  private readonly scopeSig = signal<FilterScope>({ date: todayIso() });
  readonly scope = this.scopeSig.asReadonly();

  setScope(scope: FilterScope): void {
    this.scopeSig.set(scope);
  }
}
