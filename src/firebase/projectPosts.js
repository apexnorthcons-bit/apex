import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  updateDoc,
  getDocs,
  query,
  where,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "./config";
import { deletePhoto } from "./storage";
import { COLLECTIONS } from "../lib/constants";

// Project activity feed. Any active member of a project (or its owner) can post;
// anyone with access to the project can read. Sorted newest-first client-side so
// no composite index is needed.

export const getProjectPosts = async (projectId) => {
  const q = query(
    collection(db, COLLECTIONS.PROJECT_POSTS),
    where("projectId", "==", projectId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
};

export const createProjectPost = async ({ projectId, orgId, author, text, photos }) => {
  const ref = await addDoc(collection(db, COLLECTIONS.PROJECT_POSTS), {
    projectId,
    orgId: orgId || null,
    authorId: author.uid,
    authorName: author.name || author.displayName || author.email || "Member",
    text: (text || "").trim(),
    photos: photos || [],
    createdAt: serverTimestamp(),
  });
  return ref.id;
};

export const deleteProjectPost = async (post) => {
  await Promise.all(
    (post.photos || []).map((p) => (p.path ? deletePhoto(p.path).catch(() => {}) : null)),
  );
  await deleteDoc(doc(db, COLLECTIONS.PROJECT_POSTS, post.id));
};

// ─── Replies (embedded on the post) ──────────────────────

export const addReply = async (postId, author, text) => {
  const reply = {
    id: uuidv4(),
    authorId: author.uid,
    authorName: author.name || author.displayName || author.email || "Member",
    text: (text || "").trim(),
    createdAt: new Date().toISOString(),
  };
  await updateDoc(doc(db, COLLECTIONS.PROJECT_POSTS, postId), {
    replies: arrayUnion(reply),
  });
  return reply;
};

export const removeReply = async (post, replyId) => {
  const replies = (post.replies || []).filter((r) => r.id !== replyId);
  await updateDoc(doc(db, COLLECTIONS.PROJECT_POSTS, post.id), { replies });
};
