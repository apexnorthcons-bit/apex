import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";
import { updateProject, taskSortKey } from "./firestore";

// A public share is an unguessable token that maps to one project.
//   publicShares/{token}  ->  { projectId, orgId, createdBy, createdAt }
//   projects/{id}         ->  gains { sharePublic: true, shareToken: token }
// The token in the URL is the secret; Firestore rules allow anonymous
// read of the project (+ its tasks and members) only while sharePublic is true.

// ─── Owner side ──────────────────────────────────────────

export const createShare = async (project, userId) => {
  const token = project.shareToken || uuidv4();
  await setDoc(doc(db, COLLECTIONS.PUBLIC_SHARES, token), {
    projectId: project.id,
    orgId: project.orgId || userId,
    createdBy: userId,
    createdAt: serverTimestamp(),
  });
  await updateProject(project.id, { sharePublic: true, shareToken: token });
  return token;
};

export const revokeShare = async (project) => {
  if (project.shareToken) {
    await deleteDoc(doc(db, COLLECTIONS.PUBLIC_SHARES, project.shareToken));
  }
  await updateProject(project.id, { sharePublic: false, shareToken: null });
};

// ─── Public (anonymous) side ─────────────────────────────

export const getPublicProject = async (token) => {
  const shareSnap = await getDoc(doc(db, COLLECTIONS.PUBLIC_SHARES, token));
  if (!shareSnap.exists()) return null;

  const { projectId } = shareSnap.data();
  const projSnap = await getDoc(doc(db, COLLECTIONS.PROJECTS, projectId));
  if (!projSnap.exists() || projSnap.data().sharePublic !== true) return null;

  const project = { id: projSnap.id, ...projSnap.data() };

  const [tasksSnap, membersSnap] = await Promise.all([
    getDocs(query(collection(db, COLLECTIONS.TASKS), where("projectId", "==", projectId))),
    getDocs(query(collection(db, COLLECTIONS.PROJECT_MEMBERS), where("projectId", "==", projectId))),
  ]);

  const tasks = tasksSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => taskSortKey(a) - taskSortKey(b));

  const members = membersSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((m) => m.status === "active");

  return { project, tasks, members };
};
