import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { ProgressSnapshot } from '../utils/testRunner';
import type { DuelRoomState } from '../utils/duelEngine';
import type { PeerLeaderboardRow } from '../data/challenges';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signUpWithEmail(displayName: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim().slice(0, 48) });
  }
  let verificationSent = false;
  try {
    await sendEmailVerification(credential.user);
    verificationSent = true;
  } catch (err) {
    console.warn('Could not send verification email:', err);
  }
  return { credential, verificationSent };
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function signOutUser() {
  return signOut(auth);
}

function getSafeDisplayName(name: string | null | undefined): string {
  const trimmed = (name ?? 'Coder').trim();
  return trimmed.slice(0, 48) || 'Coder';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'SC';
}

export async function loadUserProgress(uid: string): Promise<Partial<ProgressSnapshot> | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      completedIds: Array.isArray(data.completedIds) ? data.completedIds : [],
      earnedBadgeIds: Array.isArray(data.earnedBadgeIds) ? data.earnedBadgeIds : [],
      xp: typeof data.xp === 'number' ? data.xp : 0,
      streak: typeof data.streak === 'number' ? data.streak : 0,
      hintsUsed: typeof data.hintsUsed === 'number' ? data.hintsUsed : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProgressAndLeaderboard(
  uid: string,
  displayNameRaw: string | null | undefined,
  progress: ProgressSnapshot,
): Promise<void> {
  const displayName = getSafeDisplayName(displayNameRaw);
  const avatarInitial = getInitials(displayName);
  const completedIds = progress.completedIds.slice(0, 64);
  const earnedBadgeIds = progress.earnedBadgeIds.slice(0, 64);
  const xp = Math.max(0, Math.min(1000000, Math.floor(progress.xp)));
  const streak = Math.max(0, Math.min(10000, Math.floor(progress.streak)));
  const hintsUsed = Math.max(0, Math.min(100000, Math.floor(progress.hintsUsed)));

  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      displayName,
      xp,
      streak,
      hintsUsed,
      completedIds,
      earnedBadgeIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  try {
    await setDoc(doc(db, 'leaderboard', uid), {
      uid,
      displayName,
      avatarInitial,
      xp,
      solvedCount: Math.min(500, completedIds.length),
      streak,
      badgesCount: Math.min(100, earnedBadgeIds.length),
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `leaderboard/${uid}`);
  }
}

export async function fetchLeaderboard(): Promise<PeerLeaderboardRow[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid ?? d.id),
          displayName: String(data.displayName ?? 'Coder'),
          avatarInitial: String(data.avatarInitial ?? 'SC'),
          xp: typeof data.xp === 'number' ? data.xp : 0,
          solvedCount: typeof data.solvedCount === 'number' ? data.solvedCount : 0,
          streak: typeof data.streak === 'number' ? data.streak : 0,
          badgesCount: typeof data.badgesCount === 'number' ? data.badgesCount : 0,
        };
      })
      .sort((a, b) => b.xp - a.xp || b.solvedCount - a.solvedCount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrUpdateDuelRoom(
  roomId: string,
  state: DuelRoomState,
): Promise<void> {
  const safeId = roomId.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
  await setDoc(doc(db, 'duels', safeId), {
    roomId: safeId,
    hostUid: state.hostUid,
    chapterId: state.chapterId.slice(0, 64),
    languageId: state.languageId.slice(0, 16),
    status: state.status,
    players: state.players,
    updatedAtMs: Date.now(),
  });
}

export function subscribeDuelRoom(
  roomId: string,
  onChange: (room: DuelRoomState | null) => void,
): () => void {
  const safeId = roomId.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
  return onSnapshot(
    doc(db, 'duels', safeId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(snap.data() as DuelRoomState);
    },
    () => {
      onChange(null);
    },
  );
}
