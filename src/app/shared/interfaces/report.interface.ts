import { ReportStatus } from '../enunms/report-status.enum';
import { SyncStatus } from '../enunms/sync-status.enum';

export interface Report {
  id: string;
  userId: string;
  title: string;
  description?: string;
  photoLocalPath: string;
  photoRemoteUrl?: string;
  latitude: number;
  longitude: number;
  weather?: string;
  createdAt: number;
  updatedAt: number;
  syncStatus: SyncStatus;
  status: ReportStatus;
}
