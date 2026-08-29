import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { EMPTY, fromEvent, interval, Observable, of, startWith, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';

export const DEFAULT_POLL_INTERVAL_MS = 12_000;

/**
 * Polls `fn` every `intervalMs`, but pauses while the document is hidden
 * (driven by the visibilitychange event). Resumes — and fires immediately —
 * when the tab becomes visible again. A failed poll is skipped (the optional
 * `onError` callback is invoked) and polling continues on the next tick; the
 * stream never terminates on a transient error.
 */
@Injectable({ providedIn: 'root' })
export class PollingService {
  private readonly doc = inject(DOCUMENT);

  pollWhileActive<T>(
    intervalMs: number,
    fn: () => Observable<T>,
    onError?: (err: unknown) => void
  ): Observable<T> {
    const visibility$ = fromEvent(this.doc, 'visibilitychange').pipe(
      startWith(null),
      switchMap(() => of(!this.doc.hidden))
    );

    return visibility$.pipe(
      switchMap((visible) =>
        visible
          ? interval(intervalMs).pipe(
              startWith(0),
              switchMap(() =>
                fn().pipe(catchError((err) => {
                  onError?.(err);
                  return EMPTY;
                }))
              )
            )
          : EMPTY
      )
    );
  }
}
