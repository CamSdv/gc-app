import { Injectable } from '@angular/core';
import { SqliteService } from './sqlite.service';
import { MIGRATION_V1 } from '../migrations/migrations-v1';

@Injectable({
  providedIn: 'root',
})
export class DatabaseService {
  constructor(private readonly sqlite: SqliteService) {}

  async initialize(): Promise<void> {
    await this.sqlite.initializeDatabase();
    await this.sqlite.execute(MIGRATION_V1);
  }
}
