import { Injectable } from '@angular/core';
import { getFirestore, Firestore, collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where} from 'firebase/firestore';
import { firebaseApp } from 'src/app/core/firebase/firebase-app';
import { COLLECTIONS } from 'src/app/core/constants/firebase.constants';
import { Report } from 'src/app/shared/interfaces/report.interface';

@Injectable({
  providedIn: 'root',
})
export class FirestoreService {
  private readonly db: Firestore = getFirestore(firebaseApp);

  async saveReport(report: Report): Promise<void> {
    const docRef = doc(this.db, COLLECTIONS.REPORTS, report.id);
    await setDoc(docRef, this.stripUndefined(report));
  }

  async updateReport(report: Partial<Report> & { id: string }): Promise<void> {
    const docRef = doc(this.db, COLLECTIONS.REPORTS, report.id);
    await updateDoc(docRef, this.stripUndefined(report));
  }

  private stripUndefined(obj: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    Object.keys(obj).forEach((key) => {
      result[key] = obj[key] === undefined ? null : obj[key];
    });
    return result;
  }

  async deleteReport(id: string): Promise<void> {
    const docRef = doc(this.db, COLLECTIONS.REPORTS, id);
    await deleteDoc(docRef);
  }

  async getReports(userId: string): Promise<Report[]> {
    const q = query(
      collection(this.db, COLLECTIONS.REPORTS),
      where('userId', '==', userId),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data() as Report);
  }
}
