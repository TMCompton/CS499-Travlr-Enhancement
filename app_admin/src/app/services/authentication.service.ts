import { Inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { BROWSER_STORAGE } from '../storage';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';
import { AuthApiService } from './auth-api.service';

interface JwtPayload {
  exp: number;
  email: string;
  name: string;
  role: 'user' | 'admin';
  sub: string;
  _id?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthenticationService {

  // Setup our storage and service access
  constructor(
    @Inject(BROWSER_STORAGE) private storage: Storage,
    private authApiService: AuthApiService
  ) { }

  // Get our token from browser storage.
  public getToken(): string {
    return this.storage.getItem('travlr-token') || '';
  }

  // Save our token to browser storage.
  public saveToken(token: string): void {
    this.storage.setItem('travlr-token', token);
  }

  // Logout of our application and remove the JWT from Storage
  public logout(): void {
    this.storage.removeItem('travlr-token');
  }

  // Boolean to determine if we are logged in and the token is
  // still valid. Even if we have a token we will still have to
  // reauthenticate if the token has expired
  public isLoggedIn(): boolean {
    const payload = this.getPayload();
    if (!payload) {
      return false;
    }
    return payload.exp > (Date.now() / 1000);
  }

  public isAdmin(): boolean {
    return this.isLoggedIn() && this.getPayload()?.role === 'admin';
  }

  // Retrieve the current user after checking logged-in state.
  public getCurrentUser(): User {
    const payload = this.getPayload();
    if (!payload) {
      return new User();
    }
    return {
      email: payload.email,
      name: payload.name,
      role: payload.role
    };
  }

  // Login through the authentication API and store the returned token.
  public login(email: string, password: string): Observable<AuthResponse> {
    return this.authApiService.login(email, password).pipe(
      tap(response => this.saveToken(response.token))
    );
  }

  // Register through the authentication API and store the returned token.
  public register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.authApiService.register(name, email, password).pipe(
      tap(response => this.saveToken(response.token))
    );
  }

  private getPayload(): JwtPayload | null {
    const token = this.getToken();
    if (!token) return null;

    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const encodedPayload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const paddedPayload = encodedPayload.padEnd(
        encodedPayload.length + (4 - encodedPayload.length % 4) % 4,
        '='
      );
      return JSON.parse(atob(paddedPayload)) as JwtPayload;
    } catch {
      this.logout();
      return null;
    }
  }
}