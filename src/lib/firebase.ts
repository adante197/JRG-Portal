import { initializeApp } from 'firebase/app';
import { getAuth, signOut, onAuthStateChanged, User, signInAnonymously } from 'firebase/auth';
import { 
  getFirestore, 
  enableIndexedDbPersistence,
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  where, 
  onSnapshot, 
  updateDoc, 
  deleteDoc,
  doc, 
  serverTimestamp,
  Timestamp,
  getDocFromServer,
  setDoc
} from 'firebase/firestore';

// Import the Firebase configuration
// This file will be created by the set_up_firebase tool
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase SDK
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Enable Offline Persistence
if (typeof window !== 'undefined') {
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code == 'failed-precondition') {
      console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
    } else if (err.code == 'unimplemented') {
      console.warn('The current browser does not support all of the features required to enable persistence.');
    }
  });
}

export const auth = getAuth(app);

// Validate Connection to Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. ");
    }
  }
}
testConnection();

// Error Handling Spec for Firestore Operations
export enum OperationType {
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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Auth Helpers
export const loginAnonymously = () => signInAnonymously(auth);
export const logout = () => signOut(auth);

// Offline Queue Logic
const OFFLINE_QUEUE_KEY = 'jrgvc_offline_notifications';

const getQueue = () => {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem(OFFLINE_QUEUE_KEY);
  return saved ? JSON.parse(saved) : [];
};

const addToQueue = (data: any) => {
  const queue = getQueue();
  queue.push({
    id: Math.random().toString(36).substring(7),
    data,
    timestamp: new Date().toISOString()
  });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
};

export const syncOfflineNotifications = async () => {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  const queue = getQueue();
  if (queue.length === 0) return;

  console.log(`[Offline] Syncing ${queue.length} notifications...`);
  const remaining = [];
  
  for (const item of queue) {
    try {
      const response = await fetch('/api/absences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: item.data })
      });
      if (!response.ok) throw new Error('Refresh sync failed');
    } catch (error) {
      remaining.push(item);
    }
  }
  
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
};

// Firestore Helpers
export const submitNotification = async (data: any) => {
  try {
    // If offline, queue it
    if (!navigator.onLine) {
      addToQueue(data);
      return { success: true, queued: true };
    }

    const response = await fetch('/api/absences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to submit absence');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Submission Error:', error);
    // If it's a network error, queue it
    if (error instanceof TypeError || !navigator.onLine) {
      addToQueue(data);
      return { success: true, queued: true };
    }
    throw error;
  }
};

export const submitSpeakUp = async (data: any) => {
  const path = 'speak_up_submissions';
  try {
    return await addDoc(collection(db, path), {
      ...data,
      submittedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const updateNotificationStatus = async (id: string, status: 'Approved' | 'Rejected', adminRemarks?: string) => {
  try {
    const response = await fetch(`/api/absences/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminRemarks })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update status');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Update Error:', error);
    throw error;
  }
};

export const deleteNotification = async (id: string) => {
  const path = `notifications/${id}`;
  try {
    const docRef = doc(db, 'notifications', id);
    return await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const bulkUpdateNotificationStatus = async (ids: string[], status: 'Approved' | 'Rejected', adminRemarks?: string) => {
  try {
    const response = await fetch('/api/absences/bulk/status', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, status, adminRemarks })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update status');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Bulk Update Error:', error);
    throw error;
  }
};

export const bulkDeleteNotifications = async (ids: string[]) => {
  try {
    const response = await fetch('/api/absences/bulk', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to delete notifications');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Bulk Delete Error:', error);
    throw error;
  }
};

export const bulkUpdateMemberCredits = async (ids: string[], adjustment: number, mode: 'add' | 'set') => {
  try {
    const response = await fetch('/api/members/bulk/credits', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids, adjustment, mode })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update member credits');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Bulk Credit Update Error:', error);
    throw error;
  }
};

export const deleteSpeakUp = async (id: string) => {
  const path = `speak_up_submissions/${id}`;
  try {
    const docRef = doc(db, 'speak_up_submissions', id);
    return await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const submitLogistics = async (data: any) => {
  const path = 'logistics_entries';
  try {
    return await addDoc(collection(db, path), {
      ...data,
      submittedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const submitCostumeRequest = async (data: any) => {
  try {
    const response = await fetch('/api/costume-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to submit costume request');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Costume Request Error:', error);
    throw error;
  }
};

export const deleteCostumeRequest = async (id: string) => {
  const path = `costume_requests/${id}`;
  try {
    const docRef = doc(db, 'costume_requests', id);
    return await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const updateCostumeRequestStatus = async (id: string, status: 'Approved' | 'Rejected') => {
  const path = `costume_requests/${id}`;
  try {
    const docRef = doc(db, 'costume_requests', id);
    return await updateDoc(docRef, { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const deleteLogistics = async (id: string) => {
  const path = `logistics_entries/${id}`;
  try {
    const docRef = doc(db, 'logistics_entries', id);
    return await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const logAuditAction = async (data: {
  adminEmail: string;
  adminUid: string;
  action: string;
  targetId?: string;
  targetCollection?: string;
  details?: any;
}) => {
  const path = 'audit_logs';
  try {
    return await addDoc(collection(db, path), {
      ...data,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const updateAssignmentPanel = async (data: any) => {
  const path = 'assignments/current';
  try {
    const docRef = doc(db, 'assignments', 'current');
    return await setDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const updateAnnouncement = async (data: any) => {
  const path = 'announcements/current';
  try {
    const docRef = doc(db, 'announcements', 'current');
    return await setDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const updateOOTD = async (data: any) => {
  const path = 'settings/ootd';
  try {
    const docRef = doc(db, 'settings', 'ootd');
    return await setDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};
