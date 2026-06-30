import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { Location } from '../interfaces/location.interface';
import { LocationException } from 'src/app/core/exceptions/location.exception';

@Injectable({
  providedIn: 'root',
})
export class GeolocationService {
  async requestPermissions(): Promise<void> {
    const permission = await Geolocation.requestPermissions();
    const state = permission.location as PermissionState | 'limited';

    if (state !== 'granted' && state !== 'limited') {
      throw new LocationException(
        'Permiso de ubicación denegado por el usuario',
      );
    }
  }

  async getCurrentLocation(): Promise<Location> {
    try {
      await this.requestPermissions();

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
      });

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      };
    } catch (err: any) {
      if (err instanceof LocationException) throw err;
      throw new LocationException(
        err?.message ?? 'Error al obtener la ubicación GPS',
      );
    }
  }
}
