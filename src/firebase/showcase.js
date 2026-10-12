import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./config";
import { COLLECTIONS } from "../lib/constants";

// A public snapshot of a finished project for the website, kept separate from
// the project doc so the landing page never reads costs or client details.
//   showcase/{projectId} -> { projectId, ownerId, published, title, area,
//                             category, summary, photos: [{ url }], updatedAt }

export const getShowcase = async (projectId) => {
  const snap = await getDoc(doc(db, COLLECTIONS.SHOWCASE, projectId));
  return snap.exists() ? snap.data() : null;
};

export const saveShowcase = async (projectId, userId, data) => {
  await setDoc(doc(db, COLLECTIONS.SHOWCASE, projectId), {
    ...data,
    projectId,
    ownerId: userId,
    updatedAt: serverTimestamp(),
  });
};

export const unpublishShowcase = async (projectId) => {
  await updateDoc(doc(db, COLLECTIONS.SHOWCASE, projectId), {
    published: false,
    updatedAt: serverTimestamp(),
  });
};
