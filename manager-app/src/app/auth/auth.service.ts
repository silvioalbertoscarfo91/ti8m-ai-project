import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, ManagerRole } from '../models/auth.model';

const TOKEN_KEY = 'manager.token';
const ROLE_KEY = 'manager.role';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly tokenSig = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly roleSig = signal<ManagerRole | null>(
    localStorage.getItem(ROLE_KEY) as ManagerRole | null
  );

  readonly token = this.tokenSig.asReadonly();
  readonly role = this.roleSig.asReadonly();
  readonly isAuthenticated = computed(() => this.tokenSig() !== null);

  login(body: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>('/api/manager/auth/login', body)
      .pipe(tap((res) => this.store(res.token, res.role)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    this.tokenSig.set(null);
    this.roleSig.set(null);
  }

  private store(token: string, role: ManagerRole): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ROLE_KEY, role);
    this.tokenSig.set(token);
    this.roleSig.set(role);
  }
}
