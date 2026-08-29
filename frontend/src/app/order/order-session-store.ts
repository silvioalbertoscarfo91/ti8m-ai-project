import { computed, Injectable, signal } from '@angular/core';
import { OrderSession } from './order.models';

const STORAGE_KEY = 'order-session';

/**
 * Persists the active ordering session in localStorage so the guest can re-enter mid-meal without
 * re-validating. A stored session is only considered active while `validUntil` is in the future.
 */
@Injectable({ providedIn: 'root' })
export class OrderSessionStore {
  private readonly _session = signal<OrderSession | null>(this.load());

  readonly session = this._session.asReadonly();
  readonly isActive = computed(() => isFuture(this._session()?.validUntil));

  set(session: OrderSession): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage failures (private mode, quota); session still lives in memory.
    }
    this._session.set(session);
  }

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore.
    }
    this._session.set(null);
  }

  private load(): OrderSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as OrderSession;
      return isFuture(session.validUntil) ? session : null;
    } catch {
      return null;
    }
  }
}

function isFuture(validUntil: string | undefined): boolean {
  if (!validUntil) {
    return false;
  }
  const ts = Date.parse(validUntil);
  return !Number.isNaN(ts) && ts > Date.now();
}
