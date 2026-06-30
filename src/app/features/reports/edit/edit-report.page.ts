import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
  IonInput, IonText, IonSpinner, IonTextarea, IonIcon, IonCard, 
  IonCardContent, IonBackButton,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cameraOutline, saveOutline } from 'ionicons/icons';
import { CameraService } from 'src/app/infrastructure/camera/services/camera.service';
import { StorageService } from 'src/app/infrastructure/storage/services/storage.service';
import { WeatherService } from 'src/app/infrastructure/weather/services/weather.service';
import { NetworkService } from 'src/app/infrastructure/network/services/network.service';
import { SqliteReportRepository } from '../repositories/sqlite-report.repository';
import { Report } from 'src/app/shared/interfaces/report.interface';
import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';

@Component({
  selector: 'app-edit-report',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
    IonInput, IonText, IonSpinner,
    IonTextarea, IonIcon, IonCard, IonCardContent, IonBackButton,
  ],
  templateUrl: './edit-report.page.html',
  styleUrls: ['./edit-report.page.scss'],
})
export class EditReportPage implements OnInit {
  form!: FormGroup;
  report: Report | null = null;

  photoWebPath: string | null = null;
  photoNativePath: string | null = null;
  takingPhoto = false;

  loading = true;
  saving = false;
  saveError: string | null = null;

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly reportRepository: SqliteReportRepository,
    private readonly cameraService: CameraService,
    private readonly storageService: StorageService,
    private readonly weatherService: WeatherService,
    private readonly networkService: NetworkService,
  ) {
    addIcons({ cameraOutline, saveOutline });
  }

  async ngOnInit(): Promise<void> {
    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(100)]],
      description: [''],
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      await this.loadReport(id);
    }
  }

  private async loadReport(id: string): Promise<void> {
    this.loading = true;
    try {
      this.report = await this.reportRepository.getById(id);
      if (this.report) {
        this.form.patchValue({
          title: this.report.title,
          description: this.report.description ?? '',
        });
        this.photoWebPath = Capacitor.convertFileSrc(this.report.photoLocalPath);
        this.photoNativePath = this.report.photoLocalPath;
      }
    } finally {
      this.loading = false;
    }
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

  get canSave(): boolean {
    return this.form.valid && !this.saving;
  }

  async saveReport(): Promise<void> {
    if (!this.canSave || !this.report) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.saveError = null;

    try {
      let finalPhotoPath = this.report.photoLocalPath;

      if (this.photoNativePath && this.photoNativePath !== this.report.photoLocalPath) {
        const oldPath = this.report.photoLocalPath;
        finalPhotoPath = await this.storageService.saveImage(this.photoNativePath, this.report.id);
        if (oldPath !== finalPhotoPath) {
          await this.storageService.deleteImage(oldPath);
        }
      }

      let weather = this.report.weather;
      if (!weather && this.networkService.isConnected()) {
        try {
          const w = await this.weatherService.getWeather(this.report.latitude, this.report.longitude);
          if (w) {
            weather = `${w.temperature}°C · ${w.description}`;
          }
        } catch {
        }
      }

      const updated: Report = {
        ...this.report,
        title: this.form.value.title.trim(),
        description: this.form.value.description?.trim() || undefined,
        photoLocalPath: finalPhotoPath,
        weather,
        updatedAt: Date.now(),
        syncStatus: SyncStatus.PENDING,
      };

      await this.reportRepository.update(updated);
      await this.router.navigate(['/reports', this.report.id], { replaceUrl: true });
    } catch (err: any) {
      this.saveError = 'Error al guardar los cambios. Intente de nuevo.';
    } finally {
      this.saving = false;
    }
  }
}
