import { Injectable } from '@angular/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection, capSQLiteChanges } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';
import { DATABASE } from 'src/app/core/constants/database.constants';

@Injectable({
  providedIn: 'root',
})
export class SqliteService {
  private readonly sqlite: SQLiteConnection = new SQLiteConnection(CapacitorSQLite);
  private db: SQLiteDBConnection | null = null;

  async initializeDatabase(): Promise<void> {
    if (Capacitor.getPlatform() === 'web') {
      await customElements.whenDefined('jeep-sqlite');
      await this.sqlite.initWebStore();
    }

    this.db = await this.sqlite.createConnection(
      DATABASE.NAME,
      false,
      'no-encryption',
      DATABASE.VERSION,
      false,
    );

    await this.db.open();
  }

  async execute(sql: string): Promise<capSQLiteChanges> {
    this.assertOpen();
    return this.db!.execute(sql, false);
  }

  async run(sql: string, values: any[] = []): Promise<capSQLiteChanges> {
    this.assertOpen();
    return this.db!.run(sql, values, false);
  }

  async query<T = any>(sql: string, values: any[] = []): Promise<T[]> {
    this.assertOpen();
    const result = await this.db!.query(sql, values);
    return (result.values ?? []) as T[];
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.sqlite.closeConnection(DATABASE.NAME, false);
      this.db = null;
    }
  }

  private assertOpen(): void {
    if (!this.db) {
      throw new Error('SQLite: Base de datos no inicializada. Llama a initializeDatabase() primero.');
    }
  }
}
