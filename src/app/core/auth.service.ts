import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthResponse, UserProfile } from './models';

const TOKEN_KEY = 'gkt_token';
const REFRESH_KEY = 'gkt_refresh';
const USER_KEY = 'gkt_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  readonly user = signal<UserProfile | null>(this.readCachedUser());
  readonly isSignedIn = computed(() => this.user() !== null);
  readonly isStaff = computed(() => {
    const user = this.user();
    return !!user && user.role !== 'Customer' && user.permissions.length > 0;
  });

  constructor() {
    if (this.token) {
      this.api.me().subscribe({
        next: (profile) => this.user.set(profile),
        error: () => this.clearSession(),
      });
    }
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get cartKey(): string | null {
    return localStorage.getItem('gkt_cart_key');
  }

  has(permission: string): boolean {
    const user = this.user();
    if (!user) return false;
    return user.role === 'Admin' || user.permissions.includes(permission);
  }

  login(payload: { mobileOrEmail: string; password: string }) {
    return this.api
      .login({ ...payload, cartKey: this.cartKey })
      .pipe(tap((response) => this.applySession(response)));
  }

  register(payload: { fullName: string; mobile: string; email?: string | null; password: string }) {
    return this.api
      .register({ ...payload, cartKey: this.cartKey })
      .pipe(tap((response) => this.applySession(response)));
  }

  updateProfile(payload: { fullName: string; email?: string | null }) {
    return this.api.updateProfile(payload).pipe(tap((profile) => this.user.set(profile)));
  }

  signOut(redirect = true) {
    this.api.logout().subscribe({ next: () => undefined, error: () => undefined });
    this.clearSession();
    if (redirect) void this.router.navigate(['/']);
  }

  private applySession(response: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, response.accessToken);
    localStorage.setItem(REFRESH_KEY, response.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    this.user.set(response.user);
  }

  private clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
  }

  private readCachedUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  }
}
