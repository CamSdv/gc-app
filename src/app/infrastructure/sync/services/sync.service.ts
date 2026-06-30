import { Injectable } from '@angular/core';
import { NetworkService } from '../../network/services/network.service';
import { AuthService } from '../../firebase/services/auth.service';
import { FirestoreService } from '../../firebase/services/firestore.service';
import { SqliteReportRepository } from 'src/app/features/reports/repositories/sqlite-report.repository';
import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';
import { Report } from 'src/app/shared/interfaces/report.interface';
import { Subscription } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SyncService {
  private networkSubscription: Subscription | null = null;
  private syncing = false;

  constructor(
    private readonly networkService: NetworkService,
    private readonly authService: AuthService,
    private readonly firestoreService: FirestoreService,
    private readonly reportRepository: SqliteReportRepository,
  ) {}

  startListening(): void {
    this.networkSubscription = this.networkService.connection$.subscribe(
      (status) => {
        if (status.connected) {
          this.sync();
        }
      },
    );
  }

  async sync(): Promise<void> {
    if (this.syncing) return;
    const user = this.authService.getCurrentUser();
    if (!user) return;

    this.syncing = true;
    try {
      await this.uploadPendingReports(user.uid);
      await this.downloadReports(user.uid);
    } catch {
    } finally {
      this.syncing = false;
    }
  }

  async uploadPendingReports(userId?: string): Promise<void> {
    const uid = userId ?? this.authService.getCurrentUser()?.uid;
    if (!uid) return;

    const pendingReports = await this.reportRepository.getByStatus(SyncStatus.PENDING);
    const errorReports = await this.reportRepository.getByStatus(SyncStatus.ERROR);
    const pending = [...pendingReports, ...errorReports];

    for (const report of pending) {
      try {
        await this.reportRepository.updateSyncStatus(report.id, SyncStatus.SYNCING);

        const reportToSync: Report = {
          ...report,
          syncStatus: SyncStatus.SYNCED,
        };

        await this.firestoreService.saveReport(reportToSync);
        await this.reportRepository.update(reportToSync);
      } catch {
        await this.reportRepository.updateSyncStatus(report.id, SyncStatus.ERROR);
      }
    }
  }

  async downloadReports(userId?: string): Promise<void> {
    const uid = userId ?? this.authService.getCurrentUser()?.uid;
    if (!uid) return;

    const remoteReports = await this.firestoreService.getReports(uid);

    for (const remote of remoteReports) {
      const local = await this.reportRepository.getById(remote.id);

      if (!local) {
        await this.reportRepository.create({ ...remote, syncStatus: SyncStatus.SYNCED });
      } else {
        await this.resolveConflicts(local, remote);
      }
    }
  }

  async resolveConflicts(local: Report, remote: Report): Promise<void> {
    if (local.syncStatus === SyncStatus.PENDING || local.syncStatus === SyncStatus.SYNCING) {
      return;
    }

    if (remote.updatedAt > local.updatedAt) {
      await this.reportRepository.update({ ...remote, syncStatus: SyncStatus.SYNCED });
    }
  }
}
