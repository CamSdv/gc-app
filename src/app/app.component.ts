import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { NetworkService } from './infrastructure/network/services/network.service';
import { DatabaseService } from './infrastructure/database/services/database.service';
import { SyncService } from './infrastructure/sync/services/sync.service';
import { ThemeService } from './infrastructure/theme/services/theme.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly networkService: NetworkService,
    private readonly syncService: SyncService,
    private readonly themeService: ThemeService,
  ) {}

  async ngOnInit(): Promise<void> {
    this.themeService.init();
    await this.databaseService.initialize();
    await this.networkService.initialize();
    this.syncService.startListening();
  }
}
