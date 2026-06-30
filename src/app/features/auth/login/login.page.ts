import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonButton, IonInput, IonText, IonSpinner, IonInputPasswordToggle, IonIcon, IonButtons, IonHeader, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { moonOutline, sunnyOutline } from 'ionicons/icons';
import { AuthService } from 'src/app/infrastructure/firebase/services/auth.service';
import { ThemeService } from 'src/app/infrastructure/theme/services/theme.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    IonContent, IonButton, IonInput, IonText, IonSpinner,
    IonInputPasswordToggle, IonIcon, IonButtons, IonHeader, IonToolbar
  ],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage implements OnInit {
  form!: FormGroup;
  loading = false;
  errorMessage = '';

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    readonly themeService: ThemeService,
  ) {
    addIcons({ moonOutline, sunnyOutline });
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });

    if (this.authService.isAuthenticated()) {
      this.router.navigateByUrl('/reports', { replaceUrl: true });
    }
  }

  async onLogin(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    try {
      const { email, password } = this.form.value;
      await this.authService.login(email, password);
      await this.router.navigateByUrl('/reports', { replaceUrl: true });
    } catch (err: any) {
      this.errorMessage = this.parseFirebaseError(err?.code);
    } finally {
      this.loading = false;
    }
  }

  private parseFirebaseError(code: string): string {
    const messages: Record<string, string> = {
      'auth/user-not-found': 'No existe una cuenta con ese correo',
      'auth/wrong-password': 'Contrasena incorrecta',
      'auth/invalid-credential': 'Credenciales invalidas',
      'auth/too-many-requests': 'Demasiados intentos. Intente mas tarde',
      'auth/network-request-failed': 'Sin conexion a internet',
      'auth/operation-not-allowed': 'Login con email/contrasena no habilitado en Firebase',
      'auth/internal-error': 'Error interno de Firebase. Revisa la configuracion',
    };
    return messages[code] ?? `Error al iniciar sesion (${code ?? 'desconocido'}). Intente de nuevo.`;
  }
}
