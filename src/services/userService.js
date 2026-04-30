import { db, auth } from '../firebase.js';
import {
  collection, getDocs, doc, getDoc, setDoc,
  updateDoc, deleteDoc, query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { ROLES } from '../utils/constants.js';

const COLLECTION = 'users';

export async function getUsers() {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getUser(id) {
  const snap = await getDoc(doc(db, COLLECTION, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function createUser(email, password, name, role) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setDoc(doc(db, COLLECTION, cred.user.uid), {
    email,
    name,
    role: role || ROLES.WORKER,
    createdAt: serverTimestamp(),
  });
  return cred.user.uid;
}

export async function updateUser(id, data) {
  await updateDoc(doc(db, COLLECTION, id), data);
}

export async function deleteUser(id) {
  await deleteDoc(doc(db, COLLECTION, id));
}
