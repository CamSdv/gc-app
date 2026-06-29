import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SqliteService {
  constructor() {}

  initializeDatabase() {}

  execute(sql: any) {}

  query(sql: any) {}

  close() {}
}
