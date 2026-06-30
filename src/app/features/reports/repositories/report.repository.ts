import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';
import { IRepository } from 'src/app/shared/interfaces/repository.interface';
import { Report } from 'src/app/shared/interfaces/report.interface';

export abstract class ReportRepository implements IRepository<Report> {
  abstract getAll(): Promise<Report[]>;

  abstract getById(id: string): Promise<Report | null>;

  abstract create(report: Report): Promise<void>;

  abstract update(report: Report): Promise<void>;

  abstract delete(id: string): Promise<void>;

  abstract updateSyncStatus(id: string, status: SyncStatus): Promise<void>;
}
