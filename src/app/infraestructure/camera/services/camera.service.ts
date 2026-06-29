import { Injectable } from '@angular/core';
import { CameraPhoto } from '../interfaces/camera-photo.interface';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Injectable({
  providedIn: 'root',
})
export class CameraService {
  constructor() {}

  async takePhoto(): Promise<CameraPhoto> {
    const photo = await Camera.getPhoto({
      quality: 80,

      allowEditing: false,

      resultType: CameraResultType.Uri,

      source: CameraSource.Camera,

      correctOrientation: true,
    });

    return {
      path: photo.path,

      webPath: photo.webPath,

      format: photo.format,

      saved: false,
    };
  }

  // pickFromGallery(): Promise<CameraPhoto> {}
}
