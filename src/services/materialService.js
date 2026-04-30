import { db } from '../firebase.js';
import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  getDocs, query, where, orderBy, serverTimestamp,
} from 'firebase/firestore';

const COLLECTION = 'materials';

export async function getMaterials(proyectoId = null) {
  let q;
  if (proyectoId) {
    q = query(collection(db, COLLECTION), where('proyectoId', '==', proyectoId), orderBy('registradoEn', 'desc'));
  } else {
    q = query(collection(db, COLLECTION), orderBy('registradoEn', 'desc'));
  }
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function addMaterial(data) {
  const docRef = await addDoc(collection(db, COLLECTION), {
    ...data,
    cantidad: Number(data.cantidad),
    registradoEn: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateMaterial(id, data) {
  await updateDoc(doc(db, COLLECTION, id), { ...data, cantidad: Number(data.cantidad) });
}

export async function deleteMaterial(id) {
  await deleteDoc(doc(db, COLLECTION, id));
}

export async function getMaterialsByProject(proyectoId) {
  const materials = await getMaterials(proyectoId);
  const grouped = {};
  materials.forEach(m => {
    const key = `${m.nombre}__${m.unidad}`;
    if (!grouped[key]) grouped[key] = { nombre: m.nombre, unidad: m.unidad, cantidad: 0 };
    grouped[key].cantidad += Number(m.cantidad) || 0;
  });
  return Object.values(grouped);
}

export async function getTotalMaterialsCount() {
  const snap = await getDocs(collection(db, COLLECTION));
  return snap.size;
}
