import { db } from '../firebase.js';
import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  getDocs, query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';

const COLLECTION = 'work_logs';

export async function getTimeEntries(projectId = null) {
  let q;
  if (projectId) {
    q = query(collection(db, COLLECTION), where('projectId', '==', projectId), orderBy('date', 'desc'));
  } else {
    q = query(collection(db, COLLECTION)); // Removed orderBy because date is a string, and doing it without index might cause problems or we can sort in memory.
  }
  const snap = await getDocs(q);
  const entries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  return entries.sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function addTimeEntry(data) {
  const docRef = await addDoc(collection(db, COLLECTION), {
    ...data,
    hours: Number(data.hours),
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateTimeEntry(id, data) {
  await updateDoc(doc(db, COLLECTION, id), { ...data, hours: Number(data.hours) });
}

export async function deleteTimeEntry(id) {
  await deleteDoc(doc(db, COLLECTION, id));
}

export async function getTotalHoursByProject(projectId) {
  const entries = await getTimeEntries(projectId);
  return entries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
}

export async function getHoursByWorker(projectId) {
  const entries = await getTimeEntries(projectId);
  const grouped = {};
  entries.forEach(e => {
    if (!grouped[e.worker]) grouped[e.worker] = 0;
    grouped[e.worker] += Number(e.hours) || 0;
  });
  return Object.entries(grouped).map(([worker, hours]) => ({ worker, hours }));
}

export async function getHoursBySection(projectId) {
  const entries = await getTimeEntries(projectId);
  const grouped = {};
  entries.forEach(e => {
    if (!grouped[e.section]) grouped[e.section] = 0;
    grouped[e.section] += Number(e.hours) || 0;
  });
  return Object.entries(grouped).map(([section, hours]) => ({ section, hours }));
}

export async function getAllTotalHours() {
  const entries = await getTimeEntries();
  return entries.reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
}

export async function getUniqueWorkers() {
  const entries = await getTimeEntries();
  return [...new Set(entries.map(e => e.worker).filter(Boolean))];
}

// Materials are now part of work_logs
export async function getMaterialsByProject(projectId) {
  const entries = await getTimeEntries(projectId);
  const grouped = {};
  entries.forEach(e => {
    if (e.materials && Array.isArray(e.materials)) {
      e.materials.forEach(m => {
        const key = `${m.name}__${m.unit}`;
        if (!grouped[key]) grouped[key] = { nombre: m.name, unidad: m.unit, cantidad: 0 };
        grouped[key].cantidad += Number(m.quantity) || 0;
      });
    }
  });
  return Object.values(grouped);
}

export async function getTotalMaterialsCount() {
  const entries = await getTimeEntries();
  let count = 0;
  entries.forEach(e => {
    if (e.materials && Array.isArray(e.materials)) count += e.materials.length;
  });
  return count;
}
