import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  getDocsFromServer,
  updateDoc,
  deleteDoc,
  arrayRemove,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";
import { createProjectInviteNotification } from "./notifications";

const memberDocId = (projectId, userId) => `${projectId}_${userId}`;

// ─── Project Members ──────────────────────────────────────

export const getMember = async (projectId, userId) => {
  const ref = doc(db, COLLECTIONS.PROJECT_MEMBERS, memberDocId(projectId, userId));
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
};

export const getProjectMembers = async (projectId) => {
  const q = query(
    collection(db, COLLECTIONS.PROJECT_MEMBERS),
    where("projectId", "==", projectId),
  );
  const snap = await getDocsFromServer(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Add a user (already in the org) to a project — creates a pending member + notification
export const addUserToProject = async (projectId, projectTitle, orgId, targetUser, role, permissions, addedByName) => {
  const memberRef = doc(
    db,
    COLLECTIONS.PROJECT_MEMBERS,
    memberDocId(projectId, targetUser.uid),
  );
  await setDoc(memberRef, {
    projectId,
    userId: targetUser.uid,
    name: targetUser.name || targetUser.displayName || "",
    email: targetUser.email || "",
    orgId,
    addedBy: addedByName,
    role,
    permissions: permissions || [],
    status: "pending",
    joinedAt: null,
    addedAt: serverTimestamp(),
  });

  await createProjectInviteNotification({
    userId: targetUser.uid,
    orgId,
    projectId,
    projectTitle,
    addedByName,
  });
};

export const updateMemberPermissions = async (projectId, userId, permissions) => {
  const ref = doc(db, COLLECTIONS.PROJECT_MEMBERS, memberDocId(projectId, userId));
  await updateDoc(ref, { permissions });
};

export const updateMemberRole = async (projectId, userId, role) => {
  const ref = doc(db, COLLECTIONS.PROJECT_MEMBERS, memberDocId(projectId, userId));
  await updateDoc(ref, { role });
};

export const removeMember = async (projectId, userId) => {
  await deleteDoc(doc(db, COLLECTIONS.PROJECT_MEMBERS, memberDocId(projectId, userId)));

  // Also remove projectId from user's projectIds array
  const userRef = doc(db, COLLECTIONS.USERS, userId);
  await updateDoc(userRef, { projectIds: arrayRemove(projectId) });
};

// Returns all membership docs for a user (used as fallback if user doc has no projectIds)
export const getUserMemberships = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.PROJECT_MEMBERS),
    where("userId", "==", userId),
    where("status", "==", "active"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
