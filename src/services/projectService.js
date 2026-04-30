import { db } from '../firebase.js';
import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  getDocs, getDoc, query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import { calculateProgress } from '../utils/formatters.js';
import { PROJECT_STATUS } from '../utils/constants.js';

const COLLECTION = 'projects';

export async function getProjects() {
  const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => {
    const data = d.data();
    const progress = calculateProgress(data.startDate, data.endDate);
    return {
      id: d.id,
      ...data,
      progress,
      status: progress >= 100 ? PROJECT_STATUS.COMPLETED : data.status,
    };
  });
}

export async function getProject(id) {
  const snap = await getDoc(doc(db, COLLECTION, id));
  if (!snap.exists()) return null;
  const data = snap.data();
  return { id: snap.id, ...data, progress: calculateProgress(data.startDate, data.endDate) };
}

export async function addProject(data) {
  const docRef = await addDoc(collection(db, COLLECTION), {
    ...data,
    status: PROJECT_STATUS.ACTIVE,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateProject(id, data) {
  await updateDoc(doc(db, COLLECTION, id), data);
}

export async function deleteProject(id) {
  await deleteDoc(doc(db, COLLECTION, id));
}

export async function getActiveProjects() {
  const projects = await getProjects();
  return projects.filter(p => p.status === PROJECT_STATUS.ACTIVE);
}

export async function getProjectStats() {
  const projects = await getProjects();
  return {
    total: projects.length,
    activos: projects.filter(p => p.status === PROJECT_STATUS.ACTIVE).length,
    finalizados: projects.filter(p => p.status === PROJECT_STATUS.COMPLETED).length,
  };
}
