import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./config";
import { COLLECTIONS, PAGE_ACCESS_DEFAULTS } from "../lib/constants";

export const getOrgSettings = async (orgId) => {
  const snap = await getDoc(doc(db, COLLECTIONS.ORG_SETTINGS, orgId));
  if (!snap.exists()) return { pageAccess: PAGE_ACCESS_DEFAULTS };
  return snap.data();
};

export const savePageAccess = async (orgId, pageAccess) => {
  await setDoc(doc(db, COLLECTIONS.ORG_SETTINGS, orgId), { pageAccess }, { merge: true });
};
