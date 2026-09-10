import { createContext, useContext, useEffect, useState } from "react";
import { onAuthChange } from "../firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import { COLLECTIONS } from "../lib/constants";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);       // Firebase auth user
  const [userDoc, setUserDoc] = useState(null); // Firestore user doc (orgId, orgRole, projectIds)
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubDoc = null;

    const unsubAuth = onAuthChange((authUser) => {
      setUser(authUser);

      // Unsubscribe from previous user's doc
      if (unsubDoc) {
        unsubDoc();
        unsubDoc = null;
      }

      if (authUser) {
        // Live-sync the Firestore user doc so projectIds/orgRole changes are instant
        const userRef = doc(db, COLLECTIONS.USERS, authUser.uid);
        unsubDoc = onSnapshot(userRef, (snap) => {
          setUserDoc(snap.exists() ? { id: snap.id, ...snap.data() } : null);
          setLoading(false);
        });
      } else {
        setUserDoc(null);
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubDoc) unsubDoc();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, userDoc, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
