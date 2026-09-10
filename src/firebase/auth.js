import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./config";
import { COLLECTIONS, ORG_ROLES } from "../lib/constants";

export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  const userCredential = await signInWithPopup(auth, provider);
  const user = userCredential.user;

  const userRef = doc(db, COLLECTIONS.USERS, user.uid);
  const userSnap = await getDoc(userRef);

  const orgMemberRef = doc(db, COLLECTIONS.ORG_MEMBERS, user.email);
  const orgMemberSnap = await getDoc(orgMemberRef);
  const hasPendingInvite =
    orgMemberSnap.exists() && orgMemberSnap.data().status === "pending";

  if (!userSnap.exists() && !hasPendingInvite) {
    // New user with no org invite — must enter an admin invite code
    return { user, needsInviteCode: true };
  }

  if (!userSnap.exists()) {
    // New user with a pending org invite
    const { orgId, orgRole } = orgMemberSnap.data();
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email,
      name: user.displayName,
      orgId,
      orgRole,
      projectIds: [],
      createdAt: serverTimestamp(),
    });
  } else if (hasPendingInvite) {
    // Existing user who was later invited to an org — update their org details
    const { orgId, orgRole } = orgMemberSnap.data();
    await updateDoc(userRef, { orgId, orgRole });
  } else if (userSnap.data().orgRole === undefined) {
    // Existing user created before org feature — backfill as admin of their own org
    await updateDoc(userRef, {
      orgId: user.uid,
      orgRole: ORG_ROLES.ADMIN,
      projectIds: userSnap.data().projectIds || [],
    });
  }

  if (hasPendingInvite) {
    await updateDoc(orgMemberRef, { status: "joined", userId: user.uid });
  }

  return { user, needsInviteCode: false };
};

// Called from SetupPage after Google sign-in when a code is required
export const completeAdminSignup = async (firebaseUser, code) => {
  const normalizedCode = code.trim();
  const codeRef = doc(db, COLLECTIONS.ADMIN_INVITES, normalizedCode);
  const codeSnap = await getDoc(codeRef);

  if (!codeSnap.exists() || !codeSnap.data().active) {
    throw new Error("Invalid or expired invite code.");
  }

  const userRef = doc(db, COLLECTIONS.USERS, firebaseUser.uid);
  await setDoc(userRef, {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    name: firebaseUser.displayName,
    orgId: firebaseUser.uid,
    orgRole: ORG_ROLES.ADMIN,
    projectIds: [],
    createdAt: serverTimestamp(),
  });

  await updateDoc(codeRef, {
    active: false,
    usedBy: firebaseUser.uid,
    usedAt: serverTimestamp(),
  });
};

export const logOut = async () => {
  await signOut(auth);
};

export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};
