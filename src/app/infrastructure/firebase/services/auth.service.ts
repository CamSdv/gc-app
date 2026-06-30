import { Injectable } from '@angular/core';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User,
  Auth,
} from 'firebase/auth';
import { BehaviorSubject, Observable } from 'rxjs';
import { firebaseApp } from 'src/app/core/firebase/firebase-app';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly auth: Auth = getAuth(firebaseApp);
  private readonly currentUserSubject = new BehaviorSubject<User | null>(null);

  readonly currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  constructor() {
    onAuthStateChanged(this.auth, (user) => this.currentUserSubject.next(user));
  }

  async register(email: string, password: string, fullName: string): Promise<void> {
    const credential = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(credential.user, { displayName: fullName });
    this.currentUserSubject.next(credential.user);
  }

  async login(email: string, password: string): Promise<void> {
    const credential = await signInWithEmailAndPassword(this.auth, email, password);
    this.currentUserSubject.next(credential.user);
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
    this.currentUserSubject.next(null);
  }

  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  isAuthenticated(): boolean {
    return this.auth.currentUser !== null;
  }
}
