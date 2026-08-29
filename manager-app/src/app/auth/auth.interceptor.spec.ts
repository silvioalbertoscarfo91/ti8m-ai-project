import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

function routerStub(): Router {
  return {
    navigate: vi.fn().mockReturnValue(Promise.resolve(true))
  } as unknown as Router;
}

function authStub(token: string): AuthService {
  return { token: () => token, logout: vi.fn() } as unknown as AuthService;
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let mock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub('jwt-abc') },
        { provide: Router, useValue: routerStub() }
      ]
    });

    http = TestBed.inject(HttpClient);
    mock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    mock.verify();
  });

  it('attaches the Authorization header to /api/ requests', () => {
    http.get('/api/manager/orders').subscribe({ error: () => undefined });
    const req = mock.expectOne('/api/manager/orders');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-abc');
    req.flush({});
  });

  it('does not attach the Authorization header to non-/api/ requests', () => {
    http.get('/i18n/en.json').subscribe({ error: () => undefined });
    const req = mock.expectOne('/i18n/en.json');
    expect(req.request.headers.get('Authorization')).toBeNull();
    req.flush({});
  });
});
