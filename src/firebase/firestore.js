import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";

// ─── Customers ───────────────────────────────────────────

export const createCustomer = async (userId, data) => {
  const ref = await addDoc(collection(db, COLLECTIONS.CUSTOMERS), {
    ...data,
    userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const getCustomers = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.CUSTOMERS),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getCustomer = async (customerId) => {
  const ref = doc(db, COLLECTIONS.CUSTOMERS, customerId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
};

export const updateCustomer = async (customerId, data) => {
  const ref = doc(db, COLLECTIONS.CUSTOMERS, customerId);
  await updateDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteCustomer = async (customerId) => {
  const ref = doc(db, COLLECTIONS.CUSTOMERS, customerId);
  await deleteDoc(ref);
};

// ─── Projects ────────────────────────────────────────────

export const createProject = async (userId, data) => {
  const ref = await addDoc(collection(db, COLLECTIONS.PROJECTS), {
    ...data,
    userId,
    totalCost: 0,
    photos: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const getProjects = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.PROJECTS),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const getProject = async (projectId) => {
  const ref = doc(db, COLLECTIONS.PROJECTS, projectId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
};

export const updateProject = async (projectId, data) => {
  const ref = doc(db, COLLECTIONS.PROJECTS, projectId);
  await updateDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteProject = async (projectId) => {
  const ref = doc(db, COLLECTIONS.PROJECTS, projectId);
  await deleteDoc(ref);
};

// ─── Tasks ───────────────────────────────────────────────

// Manual sequence key: explicit `order` wins; otherwise fall back to creation
// time (in ms) so un-ordered tasks still sort chronologically and always after
// tasks that have been placed by hand.
export const taskSortKey = (t) =>
  typeof t.order === "number" ? t.order : (t.createdAt?.seconds ?? 0) * 1000;

export const createTask = async (userId, data) => {
  const ref = await addDoc(collection(db, COLLECTIONS.TASKS), {
    ...data,
    userId,
    materials: [],
    assignees: [],
    totalCost: 0,
    photos: [],
    order: Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

// Persist a hand-ordered task list — writes 0..n-1 onto each task's `order`.
export const reorderTasks = async (orderedIds) => {
  const batch = writeBatch(db);
  orderedIds.forEach((id, i) => {
    batch.update(doc(db, COLLECTIONS.TASKS, id), { order: i, updatedAt: serverTimestamp() });
  });
  await batch.commit();
};

export const getAllTasks = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.TASKS),
    where("userId", "==", userId),
  );
  const snapshot = await getDocs(q);
  const docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return docs.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
};

export const getTasks = async (projectId) => {
  const q = query(
    collection(db, COLLECTIONS.TASKS),
    where("projectId", "==", projectId),
  );
  const snapshot = await getDocs(q);
  const docs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return docs.sort((a, b) => taskSortKey(a) - taskSortKey(b));
};

export const getTask = async (taskId) => {
  const ref = doc(db, COLLECTIONS.TASKS, taskId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...snapshot.data() };
};

export const updateTask = async (taskId, data) => {
  const ref = doc(db, COLLECTIONS.TASKS, taskId);
  await updateDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteTask = async (taskId) => {
  const ref = doc(db, COLLECTIONS.TASKS, taskId);
  await deleteDoc(ref);
};

export const recalculateProjectCost = async (projectId) => {
  const tasks = await getTasks(projectId);
  const totalCost = tasks.reduce((sum, task) => sum + (task.totalCost || 0), 0);
  await updateProject(projectId, { totalCost });
};

// ─── User Profile ─────────────────────────────────────────

export const getProfile = async (userId) => {
  const ref = doc(db, COLLECTIONS.PROFILES, userId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return null;
  return snapshot.data();
};

export const saveProfile = async (userId, data) => {
  const ref = doc(db, COLLECTIONS.PROFILES, userId);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
};
