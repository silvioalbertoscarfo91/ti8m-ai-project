import { TestBed } from '@angular/core/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Observable, of, throwError } from 'rxjs';
import { PollingService } from './polling.service';

describe('PollingService', () => {
  beforeAll(() => {
    vi.useFakeTimers();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it('survives a failed poll and keeps delivering the next value', () => {
    const service = TestBed.inject(PollingService);

    let calls = 0;
    const fn = (): Observable<number> => {
      calls++;
      return calls === 1 ? throwError(() => new Error('boom')) : of(42);
    };

    const received: number[] = [];
    let errors = 0;
    const sub = service
      .pollWhileActive(1000, fn, () => undefined)
      .subscribe({ next: (v) => received.push(v), error: () => errors++ });

    // On subscribe the startWith(0) tick fires immediately: first poll fails
    // (swallowed, onError runs, stream stays alive).
    vi.advanceTimersByTime(1000);
    // t=1000: second poll succeeds.

    expect(received).toEqual([42]);
    expect(errors).toBe(0);
    sub.unsubscribe();
  });
});
