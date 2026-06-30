import { Component, OnInit } from '@angular/core';
import { ViewWillEnter } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem,
  IonLabel, IonFab, IonFabButton, IonIcon, IonThumbnail,
  IonRefresher, IonRefresherContent, IonSpinner, IonNote, IonButton,
  IonButtons, IonSkeletonText, IonChip, IonText,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  addOutline, cloudUploadOutline, checkmarkCircleOutline,
  alertCircleOutline, syncOutline, logOutOutline, cloudOfflineOutline,
  moonOutline, sunnyOutline,
} from 'ionicons/icons';
import { Report } from 'src/app/shared/interfaces/report.interface';
import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';
import { SqliteReportRepository } from '../repositories/sqlite-report.repository';
import { AuthService } from 'src/app/infrastructure/firebase/services/auth.service';
import { SyncService } from 'src/app/infrastructure/sync/services/sync.service';
import { NetworkService } from 'src/app/infrastructure/network/services/network.service';
import { ThemeService } from 'src/app/infrastructure/theme/services/theme.service';

@Component({
  selector: 'app-reports-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem,
    IonLabel, IonFab, IonFabButton, IonIcon, IonThumbnail,
    IonRefresher, IonRefresherContent, IonSpinner, IonNote, IonButton,
    IonButtons, IonSkeletonText, IonChip, IonText,
  ],
  templateUrl: './reports-list.page.html',
  styleUrls: ['./reports-list.page.scss'],
})
export class ReportsListPage implements OnInit, ViewWillEnter {
  reports: Report[] = [];
  loading = true;
  isOnline = true;

  readonly SyncStatus = SyncStatus;

  readonly skeletons = Array(4);

  constructor(
    private readonly reportRepository: SqliteReportRepository,
    private readonly authService: AuthService,
    private readonly syncService: SyncService,
    private readonly networkService: NetworkService,
    private readonly router: Router,
    readonly themeService: ThemeService,
  ) {
    addIcons({
      addOutline, cloudUploadOutline, checkmarkCircleOutline,
      alertCircleOutline, syncOutline, logOutOutline, cloudOfflineOutline,
      moonOutline, sunnyOutline,
    });
  }

  async ngOnInit(): Promise<void> {
    this.networkService.connection$.subscribe((s) => (this.isOnline = s.connected));
  }

  async ionViewWillEnter(): Promise<void> {
    await this.loadReports();
  }

  async loadReports(): Promise<void> {
    this.loading = true;
    try {
      const userId = this.authService.getCurrentUser()?.uid;
      if (!userId) return;
      this.reports = await this.reportRepository.getByUserId(userId);
    } finally {
      this.loading = false;
    }
  }

  async doRefresh(event: RefresherCustomEvent): Promise<void> {
    if (this.isOnline) {
      await this.syncService.sync();
    }
    await this.loadReports();
    event.target.complete();
  }

  async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/auth/login', { replaceUrl: true });
  }

  navigateToDetail(id: string): void {
    this.router.navigate(['/reports', id]);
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

  getSyncColor(status: SyncStatus): string {
    const map: Record<SyncStatus, string> = {
      [SyncStatus.PENDING]: 'warning',
      [SyncStatus.SYNCING]: 'primary',
      [SyncStatus.SYNCED]: 'success',
      [SyncStatus.ERROR]: 'danger',
    };
    return map[status] ?? 'medium';
  }

  formatDate(ts: number): string {
    return new Date(ts).toLocaleString('es-CO', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  getPhotoSrc(localPath: string): string {
    return Capacitor.convertFileSrc(localPath);
  }
}
