import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { LoginComponent } from './login.component';
import { AuthService } from '../auth.service';
import { LoginRequest, LoginResponse } from '../../models/auth.model';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

function stubAuth(login: (body: LoginRequest) => Observable<LoginResponse>): AuthService {
  return { login, logout: () => undefined } as unknown as AuthService;
}

function render(auth: AuthService) {
  TestBed.configureTestingModule({
    imports: [LoginComponent, getTranslocoTestingModule()],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: auth },
      { provide: Router, useValue: { navigate: () => Promise.resolve(true) } }
    ]
  });
  const fixture = TestBed.createComponent(LoginComponent);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

function patchEmailPassword(form: { patchValue: (v: unknown) => void }, email: string, password: string): void {
  form.patchValue({ email, password });
}

function submitButton(el: HTMLElement): HTMLButtonElement {
  const btn = Array.from(el.querySelectorAll('button[type="submit"]'))[0];
  expect(btn, 'submit button not found').toBeDefined();
  return btn as HTMLButtonElement;
}

describe('LoginComponent', () => {
  it('disables submit while email or password is empty', () => {
    const ok: LoginResponse = { token: 't', role: 'MANAGER' };
    const { fixture, el } = render(stubAuth(() => of(ok)));
    const form = (fixture.componentInstance as unknown as { form: { patchValue: (v: unknown) => void } }).form;

    expect(submitButton(el).disabled).toBe(true);

    patchEmailPassword(form, 'x@y.ch', '');
    fixture.detectChanges();
    expect(submitButton(el).disabled).toBe(true);

    patchEmailPassword(form, '', 'secret');
    fixture.detectChanges();
    expect(submitButton(el).disabled).toBe(true);

    patchEmailPassword(form, 'x@y.ch', 'secret');
    fixture.detectChanges();
    expect(submitButton(el).disabled).toBe(false);
  });

  it('renders the INVALID_CREDENTIALS message on a failed login', () => {
    const failing = stubAuth(() =>
      throwError(() => ({ status: 401, error: { code: 'INVALID_CREDENTIALS' } }))
    );
    const { fixture, el } = render(failing);
    const form = (fixture.componentInstance as unknown as { form: { patchValue: (v: unknown) => void } }).form;
    patchEmailPassword(form, 'manager@restaurant.local', 'nope');
    fixture.detectChanges();

    submitButton(el).click();
    fixture.detectChanges();

    const alert = el.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Wrong email or password.');
  });
});
