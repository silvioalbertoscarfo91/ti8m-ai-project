import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

function runGuard(authenticated: boolean) {
  const urlTree = {} as UrlTree;
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthService, useValue: { isAuthenticated: () => authenticated } },
      { provide: Router, useValue: { createUrlTree: vi.fn().mockReturnValue(urlTree) } }
    ]
  });
  const router = TestBed.inject(Router);
  const result = TestBed.runInInjectionContext(() =>
    authGuard({} as never, {} as never)
  );
  return { result, router, urlTree };
}

describe('authGuard', () => {
  it('allows activation when authenticated', () => {
    const { result } = runGuard(true);
    expect(result).toBe(true);
  });

  it('redirects to /login when unauthenticated', () => {
    const { result, router, urlTree } = runGuard(false);
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
    expect(result).toBe(urlTree);
  });
});
