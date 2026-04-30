import { auth, db } from '../firebase.js';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ROLES } from '../utils/constants.js';

let currentUser = null;
let currentProfile = null;
let authReadyResolve;
const authReady = new Promise(resolve => { authReadyResolve = resolve; });
const listeners = [];

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    const profileDoc = await getDoc(doc(db, 'users', user.uid));
    if (profileDoc.exists()) {
      currentProfile = { id: user.uid, ...profileDoc.data() };
    } else {
      // Create default profile if it doesn't exist
      currentProfile = {
        id: user.uid,
        email: user.email,
        name: user.email.split('@')[0],
        role: ROLES.WORKER,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        name: currentProfile.name,
        role: ROLES.WORKER,
        createdAt: serverTimestamp(),
      });
    }
  } else {
    currentUser = null;
    currentProfile = null;
  }
  authReadyResolve();
  listeners.forEach(fn => fn(currentUser, currentProfile));
});

export function onAuthChange(callback) {
  listeners.push(callback);
  return () => {
    const idx = listeners.indexOf(callback);
    if (idx > -1) listeners.splice(idx, 1);
  };
}

export async function waitForAuth() {
  return authReady;
}

export async function login(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profileDoc = await getDoc(doc(db, 'users', cred.user.uid));
  if (profileDoc.exists()) {
    currentProfile = { id: cred.user.uid, ...profileDoc.data() };
  }
  return cred.user;
}

export async function logout() {
  await signOut(auth);
}

export async function registerUser(email, password, name, role) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, 'users', cred.user.uid), {
    email,
    name,
    role: role || ROLES.WORKER,
    createdAt: serverTimestamp(),
  });
  return cred.user;
}

export function getCurrentUser() {
  return currentUser;
}

export function getCurrentProfile() {
  return currentProfile;
}

export function isAdmin() {
  return currentProfile?.role === ROLES.ADMIN;
}

export function isLoggedIn() {
  return !!currentUser;
}
