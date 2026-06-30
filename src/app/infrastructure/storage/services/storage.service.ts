import { Injectable } from '@angular/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { STORAGE } from 'src/app/core/constants/storage.constants';

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  async saveImage(sourcePath: string, reportId: string): Promise<string> {
    const fileData = await Filesystem.readFile({ path: sourcePath });
    const fileName = `${reportId}${STORAGE.IMAGE_EXTENSION}`;

    const result = await Filesystem.writeFile({
      path: `${STORAGE.REPORTS_FOLDER}/${fileName}`,
      data: fileData.data,
      directory: Directory.Data,
      recursive: true,
    });

    return result.uri;
  }

  async deleteImage(uri: string): Promise<void> {
    try {
      await Filesystem.deleteFile({ path: uri });
    } catch {
    }
  }
}
