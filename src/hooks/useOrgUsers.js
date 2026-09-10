import { useState, useEffect, useCallback } from "react";
import { getOrgUsers, getOrgMembers } from "../firebase/organization";
import { useAuth } from "../context/AuthContext";

const useOrgUsers = () => {
  const { userDoc } = useAuth();
  const [orgUsers, setOrgUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrgUsers = useCallback(async () => {
    if (!userDoc?.orgId) return;
    setLoading(true);
    try {
      const [users, orgMembers] = await Promise.all([
        getOrgUsers(userDoc.orgId),
        getOrgMembers(userDoc.orgId),
      ]);
      // Pending = added to orgMembers but haven't signed in yet
      const activeEmails = new Set(users.map((u) => u.email));
      const pending = orgMembers
        .filter((m) => m.status === "pending" && !activeEmails.has(m.email))
        .map((m) => ({ ...m, uid: null, _pending: true }));
      setOrgUsers([...users, ...pending]);
    } catch (err) {
      console.error("[useOrgUsers] fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, [userDoc?.orgId]);

  useEffect(() => {
    fetchOrgUsers();
  }, [fetchOrgUsers]);

  return { orgUsers, loading, refetch: fetchOrgUsers };
};

export default useOrgUsers;
