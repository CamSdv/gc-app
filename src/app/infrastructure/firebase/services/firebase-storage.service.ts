import { Injectable } from '@angular/core';
import {
  getStorage,
  FirebaseStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import { Filesystem } from '@capacitor/filesystem';
import { firebaseApp } from 'src/app/core/firebase/firebase-app';

@Injectable({
  providedIn: 'root',
})
export class FirebaseStorageService {
  private readonly storage: FirebaseStorage = getStorage(firebaseApp);

  async uploadPhoto(localUri: string, reportId: string, userId: string): Promise<string> {
    const fileResult = await Filesystem.readFile({ path: localUri });
    const base64 = fileResult.data as string;

    const byteString = atob(base64);
    const bytes = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      bytes[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'image/jpeg' });

    const storageRef = ref(this.storage, `${userId}/reports/${reportId}.jpg`);
    await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });

    return await getDownloadURL(storageRef);
  }
}
