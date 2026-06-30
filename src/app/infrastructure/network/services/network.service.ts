import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ConnectionStatus, Network } from '@capacitor/network';
import { NetworkStatus } from '../interfaces/network-status.interface';

@Injectable({
  providedIn: 'root',
})
export class NetworkService {
  
  private readonly connectionSubject = new BehaviorSubject<NetworkStatus>({
    connected: true,
    connectionType: 'unknown',
  });

  readonly connection$ = this.connectionSubject.asObservable();

  async initialize(): Promise<void> {
    const status = await Network.getStatus();

    this.updateStatus(status);

    Network.addListener('networkStatusChange', (status) =>
      this.updateStatus(status),
    );
  }

  private updateStatus(status: ConnectionStatus): void {
    this.connectionSubject.next({
      connected: status.connected,
      connectionType: status.connectionType,
    });
  }

  getConnectionStatus(): Observable<NetworkStatus> {
    return this.connection$;
  }

  isConnected(): boolean {
    return this.connectionSubject.value.connected;
  }
}
