import {
  collection,
  doc,
  getDoc,
  setDoc,
  getDocs,
  getDocsFromServer,
  updateDoc,
  deleteDoc,
  arrayUnion,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";

export const createProjectInviteNotification = async ({
  userId,
  orgId,
  projectId,
  projectTitle,
  addedByName,
}) => {
  // Deterministic ID prevents duplicate notifications for the same project+user
  const notifRef = doc(db, COLLECTIONS.NOTIFICATIONS, `${projectId}_${userId}`);
  await setDoc(notifRef, {
    userId,
    orgId,
    type: "project_invite",
    projectId,
    projectTitle,
    addedByName,
    status: "pending",
    read: false,
    createdAt: serverTimestamp(),
  });
};

export const getNotifications = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.NOTIFICATIONS),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
  );
  const snap = await getDocsFromServer(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Accepts a project invite: activates membership + adds projectId to user doc + marks notification
export const acceptProjectInvite = async (notificationId, userId) => {
  // Re-fetch from server — never trust client-supplied field values
  const notifRef = doc(db, COLLECTIONS.NOTIFICATIONS, notificationId);
  const notifSnap = await getDoc(notifRef);

  if (!notifSnap.exists()) throw new Error("Notification not found.");
  const notifData = notifSnap.data();
  if (notifData.userId !== userId) throw new Error("Not authorized.");
  if (notifData.status !== "pending") throw new Error("Invitation is no longer valid.");

  const { projectId } = notifData;

  const memberRef = doc(db, COLLECTIONS.PROJECT_MEMBERS, `${projectId}_${userId}`);
  await updateDoc(memberRef, { status: "active", joinedAt: serverTimestamp() });

  const userRef = doc(db, COLLECTIONS.USERS, userId);
  await updateDoc(userRef, { projectIds: arrayUnion(projectId) });

  await updateDoc(notifRef, { status: "accepted", read: true });
};

// Declines: removes member doc + marks notification
export const declineProjectInvite = async (notificationId, userId) => {
  // Re-fetch from server — never trust client-supplied field values
  const notifRef = doc(db, COLLECTIONS.NOTIFICATIONS, notificationId);
  const notifSnap = await getDoc(notifRef);

  if (!notifSnap.exists()) throw new Error("Notification not found.");
  const notifData = notifSnap.data();
  if (notifData.userId !== userId) throw new Error("Not authorized.");

  const { projectId } = notifData;

  const memberRef = doc(db, COLLECTIONS.PROJECT_MEMBERS, `${projectId}_${userId}`);
  await deleteDoc(memberRef);

  await updateDoc(notifRef, { status: "declined", read: true });
};

export const clearNotifications = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.NOTIFICATIONS),
    where("userId", "==", userId),
  );
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
};
