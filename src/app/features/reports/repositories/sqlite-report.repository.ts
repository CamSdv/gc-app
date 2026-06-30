import { Injectable } from '@angular/core';
import { SqliteService } from 'src/app/infrastructure/database/services/sqlite.service';
import { ReportRepository } from './report.repository';
import { Report } from 'src/app/shared/interfaces/report.interface';
import { SyncStatus } from 'src/app/shared/enunms/sync-status.enum';
import { ReportStatus } from 'src/app/shared/enunms/report-status.enum';
import { TABLES } from 'src/app/core/constants/table.constants';

@Injectable({
  providedIn: 'root',
})
export class SqliteReportRepository extends ReportRepository {
  constructor(private readonly sqlite: SqliteService) {
    super();
  }

  async getAll(): Promise<Report[]> {
    const rows = await this.sqlite.query<any>(
      `SELECT * FROM ${TABLES.REPORTS}
       WHERE status = ?
       ORDER BY createdAt DESC`,
      [ReportStatus.ACTIVE],
    );
    return rows.map((r) => this.mapRow(r));
  }

  async getById(id: string): Promise<Report | null> {
    const rows = await this.sqlite.query<any>(
      `SELECT * FROM ${TABLES.REPORTS} WHERE id = ? LIMIT 1`,
      [id],
    );
    return rows.length > 0 ? this.mapRow(rows[0]) : null;
  }

  async getByUserId(userId: string): Promise<Report[]> {
    const rows = await this.sqlite.query<any>(
      `SELECT * FROM ${TABLES.REPORTS}
       WHERE userId = ? AND status = ?
       ORDER BY createdAt DESC`,
      [userId, ReportStatus.ACTIVE],
    );
    return rows.map((r) => this.mapRow(r));
  }

  async getByStatus(syncStatus: SyncStatus): Promise<Report[]> {
    const rows = await this.sqlite.query<any>(
      `SELECT * FROM ${TABLES.REPORTS}
       WHERE syncStatus = ? AND status = ?`,
      [syncStatus, ReportStatus.ACTIVE],
    );
    return rows.map((r) => this.mapRow(r));
  }

  async create(report: Report): Promise<void> {
    await this.sqlite.run(
      `INSERT INTO ${TABLES.REPORTS}
         (id, userId, title, description, photoLocalPath, photoRemoteUrl,
          latitude, longitude, weather, createdAt, updatedAt, syncStatus, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        report.id,
        report.userId,
        report.title,
        report.description ?? null,
        report.photoLocalPath,
        report.photoRemoteUrl ?? null,
        report.latitude,
        report.longitude,
        report.weather ?? null,
        report.createdAt,
        report.updatedAt,
        report.syncStatus,
        report.status,
      ],
    );
  }

  async update(report: Report): Promise<void> {
    await this.sqlite.run(
      `UPDATE ${TABLES.REPORTS}
       SET title = ?, description = ?, photoLocalPath = ?, photoRemoteUrl = ?,
           latitude = ?, longitude = ?, weather = ?, updatedAt = ?,
           syncStatus = ?, status = ?
       WHERE id = ?`,
      [
        report.title,
        report.description ?? null,
        report.photoLocalPath,
        report.photoRemoteUrl ?? null,
        report.latitude,
        report.longitude,
        report.weather ?? null,
        report.updatedAt,
        report.syncStatus,
        report.status,
        report.id,
      ],
    );
  }

  async delete(id: string): Promise<void> {
    await this.sqlite.run(
      `UPDATE ${TABLES.REPORTS}
       SET status = ?, syncStatus = ?, updatedAt = ?
       WHERE id = ?`,
      [ReportStatus.DELETED, SyncStatus.PENDING, Date.now(), id],
    );
  }

  async updateSyncStatus(id: string, status: SyncStatus): Promise<void> {
    await this.sqlite.run(
      `UPDATE ${TABLES.REPORTS} SET syncStatus = ?, updatedAt = ? WHERE id = ?`,
      [status, Date.now(), id],
    );
  }

  private mapRow(row: any): Report {
    return {
      id: row['id'],
      userId: row['userId'],
      title: row['title'],
      description: row['description'] ?? undefined,
      photoLocalPath: row['photoLocalPath'],
      photoRemoteUrl: row['photoRemoteUrl'] ?? undefined,
      latitude: row['latitude'],
      longitude: row['longitude'],
      weather: row['weather'] ?? undefined,
      createdAt: row['createdAt'],
      updatedAt: row['updatedAt'],
      syncStatus: row['syncStatus'] as SyncStatus,
      status: row['status'] as ReportStatus,
    };
  }
}
