import { useState, useEffect, useCallback } from "react";
import { collection, query, where, orderBy, getDocs, documentId } from "firebase/firestore";
import { db } from "../firebase/config";
import { COLLECTIONS } from "../lib/constants";
import { useAuth } from "../context/AuthContext";

// Fetch projects by a list of IDs in batches of 30 (Firestore 'in' limit)
const fetchProjectsByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  const batches = [];
  for (let i = 0; i < ids.length; i += 30) {
    batches.push(ids.slice(i, i + 30));
  }
  const results = await Promise.all(
    batches.map((batch) =>
      getDocs(
        query(
          collection(db, COLLECTIONS.PROJECTS),
          where(documentId(), "in", batch),
        ),
      ).then((snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    ),
  );
  return results.flat();
};

const useProjects = () => {
  const { user, userDoc } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProjects = useCallback(async () => {
    if (!user || !userDoc) return;
    setLoading(true);
    try {
      // Owned projects (admin/manager who created them)
      const ownedSnap = await getDocs(
        query(
          collection(db, COLLECTIONS.PROJECTS),
          where("userId", "==", user.uid),
          orderBy("createdAt", "desc"),
        ),
      );
      const owned = ownedSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const ownedIds = new Set(owned.map((p) => p.id));

      // Member projects — read directly from user.projectIds (no extra collection query)
      const memberIds = (userDoc.projectIds || []).filter((id) => !ownedIds.has(id));
      const memberProjects = await fetchProjectsByIds(memberIds);

      // Tag member projects so the list can show role badge
      const orgRole = userDoc.orgRole;
      const tagged = memberProjects.map((p) => ({ ...p, _memberRole: orgRole }));

      setProjects([...owned, ...tagged]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, userDoc]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return { projects, loading, error, refetch: fetchProjects };
};

export default useProjects;
