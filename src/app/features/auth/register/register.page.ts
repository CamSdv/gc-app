import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
  IonInput, IonText, IonSpinner, IonBackButton, IonInputPasswordToggle, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { moonOutline, sunnyOutline } from 'ionicons/icons';
import { AuthService } from 'src/app/infrastructure/firebase/services/auth.service';
import { ThemeService } from 'src/app/infrastructure/theme/services/theme.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
    IonInput, IonText, IonSpinner, IonBackButton,
    IonInputPasswordToggle, IonIcon,
  ],
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
})
export class RegisterPage implements OnInit {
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
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  async onRegister(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    try {
      const { email, password, fullName } = this.form.value;
      await this.authService.register(email, password, fullName);
      await this.router.navigateByUrl('/reports', { replaceUrl: true });
    } catch (err: any) {
      this.errorMessage = this.parseFirebaseError(err?.code);
    } finally {
      this.loading = false;
    }
  }

  private parseFirebaseError(code: string): string {
    const messages: Record<string, string> = {
      'auth/email-already-in-use': 'Ya existe una cuenta con ese correo',
      'auth/weak-password': 'La contrasena es muy debil (minimo 6 caracteres)',
      'auth/network-request-failed': 'Sin conexion a internet',
      'auth/invalid-email': 'Correo electronico invalido',
      'auth/operation-not-allowed': 'El registro con email/contrasena no esta habilitado en Firebase Console',
      'auth/too-many-requests': 'Demasiados intentos. Intente mas tarde',
      'auth/internal-error': 'Error interno de Firebase. Revisa la configuracion',
      'auth/configuration-not-found': 'Configuracion de Firebase invalida o incompleta',
    };
    return messages[code] ?? `Error al crear la cuenta (${code ?? 'desconocido'}). Intente de nuevo.`;
  }
}
