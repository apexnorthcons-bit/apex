import { useState, useEffect, useCallback } from "react";
import { getProjects } from "../firebase/firestore";
import { useAuth } from "../context/AuthContext";

const useProjects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await getProjects(user.uid);
      setProjects(data);
    } catch (err) {
      console.error("fetch projects error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return { projects, loading, error, refetch: fetchProjects };
};

export default useProjects;
