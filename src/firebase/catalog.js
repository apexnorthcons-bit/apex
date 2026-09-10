import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";

// Org-wide materials price list. Every query filters by orgId.

export const getCatalog = async (orgId) => {
  const q = query(collection(db, COLLECTIONS.MATERIALS), where("orgId", "==", orgId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
};

export const createCatalogItem = async (orgId, userId, data) => {
  const ref = await addDoc(collection(db, COLLECTIONS.MATERIALS), {
    ...data,
    orgId,
    createdBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    costUpdatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateCatalogItem = async (id, data, prevCost) => {
  const patch = { ...data, updatedAt: serverTimestamp() };
  if (typeof data.unitCost === "number" && data.unitCost !== prevCost) {
    patch.costUpdatedAt = serverTimestamp();
  }
  await updateDoc(doc(db, COLLECTIONS.MATERIALS, id), patch);
};

export const deleteCatalogItem = async (id) => {
  await deleteDoc(doc(db, COLLECTIONS.MATERIALS, id));
};
