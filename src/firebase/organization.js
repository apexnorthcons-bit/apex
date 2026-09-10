import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  getDocsFromServer,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { ORG_ROLES } from "../lib/constants";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";

// ─── Org Members (keyed by email, created before user signs up) ───

export const addOrgMember = async (orgId, addedByName, { email, orgRole }) => {
  const ref = doc(db, COLLECTIONS.ORG_MEMBERS, email);
  await setDoc(ref, {
    email,
    orgId,
    orgRole,
    addedBy: addedByName,
    status: "pending",
    createdAt: serverTimestamp(),
  });
};

export const getOrgMembers = async (orgId) => {
  const q = query(
    collection(db, COLLECTIONS.ORG_MEMBERS),
    where("orgId", "==", orgId),
  );
  const snap = await getDocsFromServer(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const removeOrgMember = async (email, uid) => {
  await deleteDoc(doc(db, COLLECTIONS.ORG_MEMBERS, email));
  if (uid) {
    await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
      orgRole: ORG_ROLES.INACTIVE,
    });
  }
};

// ─── Active org users (users who have already signed in and joined) ───

export const getOrgUsers = async (orgId) => {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where("orgId", "==", orgId),
  );
  const snap = await getDocsFromServer(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((u) => u.orgRole && u.orgRole !== ORG_ROLES.INACTIVE);
};

export const updateOrgMemberRole = async (userId, orgRole) => {
  const batch = writeBatch(db);

  // Update orgRole on the user doc
  batch.update(doc(db, COLLECTIONS.USERS, userId), { orgRole });

  // Sync role on all project membership docs for this user
  const membershipsSnap = await getDocs(
    query(collection(db, COLLECTIONS.PROJECT_MEMBERS), where("userId", "==", userId))
  );
  membershipsSnap.forEach((d) => batch.update(d.ref, { role: orgRole }));

  await batch.commit();
};
