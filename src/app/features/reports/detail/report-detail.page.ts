import { Component, OnInit } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Capacitor } from '@capacitor/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
  IonLabel, IonIcon, IonChip, IonText, IonSpinner, IonBackButton,
  IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  AlertController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  cloudUploadOutline, checkmarkCircleOutline, alertCircleOutline,
  syncOutline, trashOutline, locationOutline, createOutline, refreshOutline,
} from 'ionicons/icons';
import { Report } from 'src/app/shared/interfaces/report.interface';
import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';
import { SqliteReportRepository } from '../repositories/sqlite-report.repository';
import { StorageService } from 'src/app/infrastructure/storage/services/storage.service';
import { NetworkService } from 'src/app/infrastructure/network/services/network.service';
import { SyncService } from 'src/app/infrastructure/sync/services/sync.service';

@Component({
  selector: 'app-report-detail',
  standalone: true,
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons,
    IonLabel, IonIcon, IonChip, IonText, IonSpinner, IonBackButton,
    IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  ],
  templateUrl: './report-detail.page.html',
  styleUrls: ['./report-detail.page.scss'],
})
export class ReportDetailPage implements OnInit, ViewWillEnter {
  report: Report | null = null;
  mapUrl: SafeResourceUrl | null = null;
  loading = true;
  isOnline = true;

  readonly SyncStatus = SyncStatus;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly reportRepository: SqliteReportRepository,
    private readonly storageService: StorageService,
    private readonly networkService: NetworkService,
    private readonly syncService: SyncService,
    private readonly sanitizer: DomSanitizer,
    private readonly alertCtrl: AlertController,
  ) {
    addIcons({
      cloudUploadOutline, checkmarkCircleOutline, alertCircleOutline,
      syncOutline, trashOutline, locationOutline, createOutline, refreshOutline,
    });
  }

  async ngOnInit(): Promise<void> {
    this.networkService.connection$.subscribe((s) => (this.isOnline = s.connected));
  }

  async ionViewWillEnter(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      await this.loadReport(id);
    }
  }

  async loadReport(id: string): Promise<void> {
    this.loading = true;
    try {
      this.report = await this.reportRepository.getById(id);
      if (this.report) {
        this.buildMapUrl(this.report.latitude, this.report.longitude);
      }
    } finally {
      this.loading = false;
    }
  }

  private buildMapUrl(lat: number, lng: number): void {
    const delta = 0.008;
    const url =
      `https://www.openstreetmap.org/export/embed.html` +
      `?bbox=${lng - delta},${lat - delta},${lng + delta},${lat + delta}` +
      `&layer=mapnik&marker=${lat},${lng}`;
    this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  getSyncLabel(status: SyncStatus): string {
    const map: Record<SyncStatus, string> = {
      [SyncStatus.PENDING]: 'Pendiente de sync',
      [SyncStatus.SYNCING]: 'Sincronizando...',
      [SyncStatus.SYNCED]: 'Sincronizado',
      [SyncStatus.ERROR]: 'Error al sincronizar',
    };
    return map[status] ?? 'Desconocido';
  }

  getSyncColor(status: SyncStatus): string {
    const map: Record<SyncStatus, string> = {
      [SyncStatus.PENDING]: 'warning',
      [SyncStatus.SYNCING]: 'primary',
      [SyncStatus.SYNCED]: 'success',
      [SyncStatus.ERROR]: 'danger',
    };
    return map[status] ?? 'medium';
  }

  getSyncIcon(status: SyncStatus): string {
    const map: Record<SyncStatus, string> = {
      [SyncStatus.PENDING]: 'cloud-upload-outline',
      [SyncStatus.SYNCING]: 'sync-outline',
      [SyncStatus.SYNCED]: 'checkmark-circle-outline',
      [SyncStatus.ERROR]: 'alert-circle-outline',
    };
    return map[status] ?? 'help-outline';
  }

  formatDate(ts: number): string {
    return new Date(ts).toLocaleString('es-CO', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  async confirmDelete(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Eliminar reporte',
      message: '¿Estas seguro de que deseas eliminar este reporte?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            await this.deleteReport();
          },
        },
      ],
    });
    await alert.present();
  }

  navigateToEdit(): void {
    if (!this.report) return;
    this.router.navigate(['/reports', this.report.id, 'edit']);
  }

  async retrySync(): Promise<void> {
    if (!this.report) return;
    await this.reportRepository.updateSyncStatus(this.report.id, SyncStatus.PENDING);
    this.report = { ...this.report, syncStatus: SyncStatus.PENDING };
    await this.syncService.sync();
    if (this.report) {
      await this.loadReport(this.report.id);
    }
  }

  getPhotoSrc(localPath: string): string {
    return Capacitor.convertFileSrc(localPath);
  }

  private async deleteReport(): Promise<void> {
    if (!this.report) return;
    await this.reportRepository.delete(this.report.id);
    if (this.report.photoLocalPath) {
      await this.storageService.deleteImage(this.report.photoLocalPath);
    }
    await this.router.navigateByUrl('/reports', { replaceUrl: true });
  }
}
