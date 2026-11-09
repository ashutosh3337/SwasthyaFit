import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import { auth, db } from './config';
import {
  DayLog,
  FoodItem,
  TransformationPhoto,
  UserProfile,
  WeightEntry,
  WorkoutLog,
} from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ----------------- USER PROFILE -----------------

export async function saveUserProfileCloud(uid: string, profile: UserProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    await setDoc(userRef, {
      ...profile,
      uid,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserProfileCloud(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

// ----------------- DAY LOGS -----------------

export async function saveDayLogCloud(uid: string, dayLog: DayLog): Promise<void> {
  const path = `users/${uid}/dayLogs/${dayLog.date}`;
  try {
    const logRef = doc(db, 'users', uid, 'dayLogs', dayLog.date);
    await setDoc(logRef, {
      ...dayLog,
      userId: uid,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadDayLogsCloud(uid: string): Promise<Record<string, DayLog>> {
  const path = `users/${uid}/dayLogs`;
  try {
    const logsCol = collection(db, 'users', uid, 'dayLogs');
    const snap = await getDocs(logsCol);
    const result: Record<string, DayLog> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as DayLog;
      if (data.date) {
        result[data.date] = data;
      }
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return {};
  }
}

// ----------------- WEIGHT HISTORY -----------------

export async function saveWeightEntryCloud(uid: string, entry: WeightEntry): Promise<void> {
  const path = `users/${uid}/weightHistory/${entry.id}`;
  try {
    const entryRef = doc(db, 'users', uid, 'weightHistory', entry.id);
    await setDoc(entryRef, {
      ...entry,
      userId: uid,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWeightEntryCloud(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/weightHistory/${entryId}`;
  try {
    const entryRef = doc(db, 'users', uid, 'weightHistory', entryId);
    await deleteDoc(entryRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadWeightHistoryCloud(uid: string): Promise<WeightEntry[]> {
  const path = `users/${uid}/weightHistory`;
  try {
    const col = collection(db, 'users', uid, 'weightHistory');
    const snap = await getDocs(col);
    const list: WeightEntry[] = [];
    snap.forEach((d) => list.push(d.data() as WeightEntry));
    list.sort((a, b) => a.date.localeCompare(b.date));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

// ----------------- PROGRESS PHOTOS -----------------

export async function saveProgressPhotoCloud(uid: string, photo: TransformationPhoto): Promise<void> {
  const path = `users/${uid}/progressPhotos/${photo.id}`;
  try {
    const photoRef = doc(db, 'users', uid, 'progressPhotos', photo.id);
    await setDoc(photoRef, {
      ...photo,
      userId: uid,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProgressPhotoCloud(uid: string, photoId: string): Promise<void> {
  const path = `users/${uid}/progressPhotos/${photoId}`;
  try {
    const photoRef = doc(db, 'users', uid, 'progressPhotos', photoId);
    await deleteDoc(photoRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadProgressPhotosCloud(uid: string): Promise<TransformationPhoto[]> {
  const path = `users/${uid}/progressPhotos`;
  try {
    const col = collection(db, 'users', uid, 'progressPhotos');
    const snap = await getDocs(col);
    const list: TransformationPhoto[] = [];
    snap.forEach((d) => list.push(d.data() as TransformationPhoto));
    list.sort((a, b) => a.date.localeCompare(b.date));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

// ----------------- WORKOUT LOGS -----------------

export async function saveWorkoutLogCloud(uid: string, log: WorkoutLog): Promise<void> {
  const path = `users/${uid}/workoutLogs/${log.id}`;
  try {
    const logRef = doc(db, 'users', uid, 'workoutLogs', log.id);
    await setDoc(logRef, {
      ...log,
      userId: uid,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadWorkoutLogsCloud(uid: string): Promise<WorkoutLog[]> {
  const path = `users/${uid}/workoutLogs`;
  try {
    const col = collection(db, 'users', uid, 'workoutLogs');
    const snap = await getDocs(col);
    const list: WorkoutLog[] = [];
    snap.forEach((d) => list.push(d.data() as WorkoutLog));
    list.sort((a, b) => b.date.localeCompare(a.date));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

// ----------------- CUSTOM FOODS -----------------

export async function saveCustomFoodCloud(uid: string, food: FoodItem): Promise<void> {
  const path = `users/${uid}/customFoods/${food.id}`;
  try {
    const ref = doc(db, 'users', uid, 'customFoods', food.id);
    await setDoc(ref, {
      ...food,
      userId: uid,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCustomFoodsCloud(uid: string): Promise<FoodItem[]> {
  const path = `users/${uid}/customFoods`;
  try {
    const col = collection(db, 'users', uid, 'customFoods');
    const snap = await getDocs(col);
    const list: FoodItem[] = [];
    snap.forEach((d) => list.push(d.data() as FoodItem));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}
