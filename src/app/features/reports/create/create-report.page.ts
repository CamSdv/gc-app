import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons, IonInput, IonText, IonSpinner, IonNote, IonTextarea, IonIcon, IonCard, IonCardContent, IonBackButton, IonSkeletonText } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cameraOutline, locationOutline, cloudyOutline, saveOutline } from 'ionicons/icons';
import { CameraService } from 'src/app/infrastructure/camera/services/camera.service';
import { GeolocationService } from 'src/app/infrastructure/geolocation/services/geolocation.service';
import { WeatherService } from 'src/app/infrastructure/weather/services/weather.service';
import { StorageService } from 'src/app/infrastructure/storage/services/storage.service';
import { NetworkService } from 'src/app/infrastructure/network/services/network.service';
import { AuthService } from 'src/app/infrastructure/firebase/services/auth.service';
import { SqliteReportRepository } from '../repositories/sqlite-report.repository';
import { Report } from 'src/app/shared/interfaces/report.interface';
import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';
import { ReportStatus } from 'src/app/shared/enunms/report-status.enum';
import { Weather } from 'src/app/shared/interfaces/weather.interface';
import { Location } from 'src/app/infrastructure/geolocation/interfaces/location.interface';

@Component({
  selector: 'app-create-report',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
    IonInput, IonText, IonSpinner, IonNote,
    IonTextarea, IonIcon, IonCard, IonCardContent, IonBackButton,
    IonSkeletonText,
  ],
  templateUrl: './create-report.page.html',
  styleUrls: ['./create-report.page.scss'],
})
export class CreateReportPage implements OnInit {
  form!: FormGroup;

  photoWebPath: string | null = null;
  photoNativePath: string | null = null;
  takingPhoto = false;

  location: Location | null = null;
  gettingLocation = false;
  locationError: string | null = null;

  weather: Weather | null = null;
  loadingWeather = false;
  weatherError: string | null = null;

  saving = false;
  saveError: string | null = null;

  constructor(
    private readonly fb: FormBuilder,
    private readonly cameraService: CameraService,
    private readonly geolocationService: GeolocationService,
    private readonly weatherService: WeatherService,
    private readonly storageService: StorageService,
    private readonly networkService: NetworkService,
    private readonly authService: AuthService,
    private readonly reportRepository: SqliteReportRepository,
    private readonly router: Router,
  ) {
    addIcons({ cameraOutline, locationOutline, cloudyOutline, saveOutline });
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(100)]],
      description: [''],
    });
  }

  async takePhoto(): Promise<void> {
    this.takingPhoto = true;
    try {
      const photo = await this.cameraService.takePhoto();
      this.photoWebPath = photo.webPath ?? null;
      this.photoNativePath = photo.path ?? null;
    } catch {
    } finally {
      this.takingPhoto = false;
    }
  }

  async getLocation(): Promise<void> {
    this.gettingLocation = true;
    this.locationError = null;
    this.location = null;
    this.weather = null;
    this.weatherError = null;

    try {
      this.location = await this.geolocationService.getCurrentLocation();
      await this.fetchWeather(this.location.latitude, this.location.longitude);
    } catch (err: any) {
      this.locationError = err?.message ?? 'No se pudo obtener la ubicacion';
    } finally {
      this.gettingLocation = false;
    }
  }

  private async fetchWeather(lat: number, lng: number): Promise<void> {
    if (!this.networkService.isConnected()) {
      this.weatherError = 'Sin conexion, no se pudo obtener clima';
      return;
    }

    this.loadingWeather = true;
    this.weatherError = null;

    try {
      this.weather = await this.weatherService.getWeather(lat, lng);
      if (!this.weather) {
        this.weatherError = 'No se pudo obtener el clima. Puedes continuar sin el.';
      }
    } catch {
      this.weatherError = 'Error al consultar el clima. Puedes continuar sin el.';
    } finally {
      this.loadingWeather = false;
    }
  }

  get canSave(): boolean {
    return this.form.valid && !!this.location && !!this.photoNativePath && !this.saving;
  }

  async saveReport(): Promise<void> {
    if (!this.canSave) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.saveError = null;

    try {
      const user = this.authService.getCurrentUser();
      if (!user) throw new Error('Usuario no autenticado');

      const id = crypto.randomUUID();
      const permanentUri = await this.storageService.saveImage(this.photoNativePath!, id);

      const weatherStr = this.weather
        ? `${this.weather.temperature}°C · ${this.weather.description}`
        : undefined;

      const now = Date.now();
      const report: Report = {
        id,
        userId: user.uid,
        title: this.form.value.title.trim(),
        description: this.form.value.description?.trim() || undefined,
        photoLocalPath: permanentUri,
        latitude: this.location!.latitude,
        longitude: this.location!.longitude,
        weather: weatherStr,
        createdAt: now,
        updatedAt: now,
        syncStatus: SyncStatus.PENDING,
        status: ReportStatus.ACTIVE,
      };

      await this.reportRepository.create(report);
      await this.router.navigateByUrl('/reports', { replaceUrl: true });
    } catch {
      this.saveError = 'Error al guardar el reporte. Intente de nuevo.';
    } finally {
      this.saving = false;
    }
  }
}
