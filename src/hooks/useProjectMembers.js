import { useState, useEffect, useCallback } from "react";
import { getProjectMembers } from "../firebase/members";

const useProjectMembers = (projectId) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMembers = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const m = await getProjectMembers(projectId);
      setMembers(m);
    } catch (err) {
      console.error("[useProjectMembers] fetch failed:", err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  return { members, loading, refetch: fetchMembers };
};

export default useProjectMembers;
