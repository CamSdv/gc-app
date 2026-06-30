import { Injectable } from '@angular/core';

const THEME_KEY = 'gc_app_dark_mode';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private isDark = false;

  init(): void {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored !== null) {
      this.applyTheme(stored === 'true');
    } else {
      this.applyTheme(window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
  }

  toggle(): void {
    this.applyTheme(!this.isDark);
  }

  get darkMode(): boolean {
    return this.isDark;
  }

  private applyTheme(dark: boolean): void {
    this.isDark = dark;
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    localStorage.setItem(THEME_KEY, String(dark));
  }
}
